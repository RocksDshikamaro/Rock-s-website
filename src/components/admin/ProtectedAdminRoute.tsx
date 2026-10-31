/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { AdminRole } from '../../server/db/types';
import { Loader2, ShieldAlert } from 'lucide-react';

interface ProtectedAdminRouteProps {
  children: React.ReactElement;
  requiredRoles?: AdminRole[];
}

export const ProtectedAdminRoute: React.FC<ProtectedAdminRouteProps> = ({
  children,
  requiredRoles,
}) => {
  const { isAuthenticated, isLoading, hasRole, adminUser } = useAdminAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-[#FF8A32] animate-spin" />
          <p className="text-xs font-bold text-[#64748B]">Verifying admin credentials...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (requiredRoles && !hasRole(requiredRoles)) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-center p-6 bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm m-6">
        <ShieldAlert className="w-12 h-12 text-[#DC2626] mb-3" />
        <h3 className="text-lg font-black text-[#172033] uppercase">Access Restricted</h3>
        <p className="text-xs text-[#64748B] mt-1 max-w-md">
          Your current administrative role (<strong>{adminUser?.role}</strong>) does not have sufficient clearance to access this module.
        </p>
      </div>
    );
  }

  return children;
};
