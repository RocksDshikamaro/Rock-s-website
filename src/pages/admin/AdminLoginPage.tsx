/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Lock, Mail, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';

export const AdminLoginPage: React.FC = () => {
  const { login } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide admin email and password.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await login(email, password);
      const from = (location.state as any)?.from?.pathname || '/admin';
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err.message || 'Invalid administrator credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center p-4 antialiased text-left">
      <div className="w-full max-w-md bg-white rounded-[22px] border border-[#E2E8F0] p-6 sm:p-8 shadow-xl">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <BrandLogo
              imageClassName="h-14 sm:h-16 w-auto"
              textClassName="text-2xl font-black"
              subtext="ADMIN OPERATIONS"
            />
          </div>
          <p className="text-xs text-[#64748B] mt-1 font-medium">
            Authorized Personnel & Store Operations Portal
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-[14px] bg-[#FEE2E2] border border-[#DC2626]/20 text-xs text-[#DC2626] font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Admin Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@rocksshop.com"
            leftIcon={<Mail className="w-4 h-4" />}
            required
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            leftIcon={<Lock className="w-4 h-4" />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-[#94A3B8] hover:text-[#172033]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full font-bold shadow-md mt-2"
            isLoading={loading}
          >
            Authenticate & Enter
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E2E8F0] text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#64748B] hover:text-[#FF8A32]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Storefront</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
