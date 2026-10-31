/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/database';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';

export const customerRouter = Router();

/**
 * POST /api/customers/register (Public storefront registration)
 */
customerRouter.post('/register', async (req: Request, res: Response) => {
  try {
    const { fullName, phone, email, password } = req.body;
    if (!fullName || !phone || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Full name, phone number, email, and password are required.',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters long.',
      });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const customer = db.registerCustomer({
      displayName: String(fullName).trim(),
      phone: String(phone).trim(),
      email: String(email).trim(),
      passwordHash,
    });

    const { passwordHash: _omitted, ...safeCustomer } = customer;
    return res.status(201).json({
      success: true,
      customer: safeCustomer,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err.message || 'Registration failed.',
    });
  }
});

/**
 * POST /api/customers/login (Public storefront login)
 */
customerRouter.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email/phone and password are required.',
      });
    }

    const customer = db.findCustomerByEmailOrPhone(String(email));
    if (!customer) {
      return res.status(401).json({
        success: false,
        error: 'No account found with this email or phone. Please create an account first.',
      });
    }

    if (customer.passwordHash) {
      const isMatch = await bcrypt.compare(String(password), customer.passwordHash);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          error: 'Invalid email or password.',
        });
      }
    }

    const { passwordHash: _omitted, ...safeCustomer } = customer;
    return res.json({
      success: true,
      customer: safeCustomer,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err.message || 'Sign in failed.',
    });
  }
});

/**
 * POST /api/customers/contact (Public contact inquiry submission)
 */
customerRouter.post('/contact', (req: Request, res: Response) => {
  try {
    const { name, phone, email, subject, message } = req.body;
    if (!name || !phone || !message) {
      return res.status(400).json({
        success: false,
        error: 'Name, phone, and message are required.',
      });
    }

    db.addAuditLog({
      id: `audit-contact-${Date.now()}`,
      actorId: 'customer',
      actorName: String(name).trim(),
      actorRole: 'viewer',
      action: 'customer_contact_inquiry',
      targetType: 'settings',
      targetId: String(phone).trim(),
      details: {
        name: String(name).trim(),
        phone: String(phone).trim(),
        email: email ? String(email).trim() : undefined,
        subject: subject ? String(subject).trim() : 'Storefront Inquiry',
        message: String(message).trim(),
      },
      timestamp: new Date().toISOString(),
    });

    return res.json({
      success: true,
      message: 'Inquiry recorded successfully.',
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to record contact message.',
    });
  }
});

/**
 * GET /api/customers (Admin)
 */
customerRouter.get(
  '/',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'order_manager', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    const { search } = req.query;
    const customers = db.getCustomers({ search: search as string });
    return res.json({ success: true, customers });
  }
);

/**
 * GET /api/admin/customers/:id
 */
customerRouter.get(
  '/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'order_manager', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    const customer = db.getCustomerById(req.params.id);
    if (!customer) return res.status(404).json({ success: false, error: 'Customer not found.' });

    // Find customer orders
    const { orders } = db.getOrders({ search: customer.phone });
    return res.json({ success: true, customer, orders });
  }
);

/**
 * PATCH /api/admin/customers/:id/notes
 */
customerRouter.patch(
  '/:id/notes',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'order_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { adminNotes } = req.body;
    const updated = db.updateCustomerNotes(id, adminNotes || '');
    if (!updated) return res.status(404).json({ success: false, error: 'Customer not found.' });
    return res.json({ success: true, customer: updated });
  }
);
