/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db/database';
import { JWT_SECRET, AuthenticatedRequest, requireAdminAuth } from '../middleware/auth';

export const authRouter = Router();

// Brute-force protection: max 5 failed login attempts per 15 minutes per IP
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

/**
 * POST /api/admin/login
 * Validates admin credentials using bcrypt and issues a signed JWT token
 */
authRouter.post('/login', async (req, res: Response) => {
  try {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const record = loginAttempts.get(clientIp);

    if (record && now < record.resetAt && record.count >= 5) {
      return res.status(429).json({
        success: false,
        error: 'Too many failed login attempts. Please wait 15 minutes and try again.',
      });
    }

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required.',
      });
    }

    const admin = db.findAdminByEmail(email);
    if (!admin || !admin.active) {
      const prev = record && now < record.resetAt ? record.count : 0;
      loginAttempts.set(clientIp, { count: prev + 1, resetAt: now + 15 * 60 * 1000 });
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, admin.passwordHash);
    if (!isMatch) {
      const prev = record && now < record.resetAt ? record.count : 0;
      loginAttempts.set(clientIp, { count: prev + 1, resetAt: now + 15 * 60 * 1000 });
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.',
      });
    }

    loginAttempts.delete(clientIp);

    // Generate JWT token (expires in 24 hours)
    const token = jwt.sign(
      {
        id: admin.id,
        email: admin.email,
        role: admin.role,
        name: admin.name,
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    db.updateAdminLastLogin(admin.id);

    // Audit log
    db.addAuditLog({
      id: `audit-${Date.now()}`,
      actorId: admin.id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'admin_login',
      targetType: 'auth',
      targetId: admin.id,
      details: { email: admin.email },
      timestamp: new Date().toISOString(),
    });

    return res.json({
      success: true,
      token,
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'Login error' });
  }
});

/**
 * GET /api/admin/me
 * Returns current authenticated admin profile
 */
authRouter.get('/me', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
  return res.json({
    success: true,
    user: req.admin,
  });
});

/**
 * PUT /api/admin/change-password
 * Allows authenticated admin to securely update their password
 */
authRouter.put('/change-password', requireAdminAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    const adminId = req.admin?.id;

    if (!adminId) {
      return res.status(401).json({ success: false, error: 'Unauthorized session.' });
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        error: 'Current password, new password, and confirmation are all required.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'New password must be at least 6 characters long.',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        error: 'New password and confirmation do not match.',
      });
    }

    const admin = db.findAdminById(adminId);
    if (!admin) {
      return res.status(404).json({ success: false, error: 'Admin account not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        error: 'Current password is incorrect. Please verify your credentials.',
      });
    }

    // Hash new password with bcrypt salt rounds = 10
    const newHash = await bcrypt.hash(newPassword, 10);
    const updated = await db.updateAdminPassword(adminId, newHash);

    if (!updated) {
      return res.status(500).json({ success: false, error: 'Failed to update password in database.' });
    }

    // Record audit log
    db.addAuditLog({
      id: `audit-${Date.now()}`,
      actorId: admin.id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'admin_password_change',
      targetType: 'auth',
      targetId: admin.id,
      details: { email: admin.email, message: 'Password changed successfully' },
      timestamp: new Date().toISOString(),
    });

    return res.json({
      success: true,
      message: 'Admin password changed successfully! Your next login will require the new password.',
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to update password.',
    });
  }
});
