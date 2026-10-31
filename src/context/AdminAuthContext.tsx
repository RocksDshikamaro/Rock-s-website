/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { AdminService } from '../services/adminService';
import { AdminRole } from '../server/db/types';

interface AdminUserProfile {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
}

interface AdminAuthContextType {
  adminUser: AdminUserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => void;
  hasRole: (allowedRoles: AdminRole[]) => boolean;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [adminUser, setAdminUser] = useState<AdminUserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const token = localStorage.getItem('rocks_admin_token');
    if (!token) {
      setIsLoading(false);
      return;
    }

    AdminService.getMe()
      .then((user) => {
        setAdminUser(user);
      })
      .catch(() => {
        AdminService.logout();
        setAdminUser(null);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const login = async (email: string, pass: string) => {
    const result = await AdminService.login(email, pass);
    setAdminUser(result.user);
  };

  const logout = () => {
    AdminService.logout();
    setAdminUser(null);
  };

  const hasRole = (allowedRoles: AdminRole[]) => {
    if (!adminUser) return false;
    if (adminUser.role === 'super_admin') return true;
    return allowedRoles.includes(adminUser.role);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        adminUser,
        isAuthenticated: !!adminUser,
        isLoading,
        login,
        logout,
        hasRole,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  return ctx;
};
