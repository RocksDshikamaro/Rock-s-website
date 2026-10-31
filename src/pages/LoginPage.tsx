/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { language, addToast } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError(language === 'bn' ? 'ইমেইল এবং পাসওয়ার্ড দুটিই প্রয়োজন।' : 'Email and password are required.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/customers/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Invalid credentials');
      }
      localStorage.setItem('rocks_customer_user', JSON.stringify(data.customer));
      addToast(
        language === 'bn' ? 'লগইন সফল হয়েছে!' : 'Signed in successfully!',
        language === 'bn'
          ? `স্বাগতম, ${data.customer.displayName}`
          : `Welcome back, ${data.customer.displayName}`,
        'success'
      );
      navigate('/account');
    } catch (err: any) {
      setError(err.message || (language === 'bn' ? 'সঠিক ইমেইল ও পাসওয়ার্ড দিন।' : 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer maxWidth="sm">
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 sm:p-8 shadow-sm text-left">
        <div className="text-center mb-6">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-2">
            ROCK'S VIP CLUB
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#172033] uppercase">
            {language === 'bn' ? 'লগইন করুন' : 'SIGN IN'}
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            {language === 'bn' ? 'আপনার সংরক্ষিত অর্ডার ও পছন্দের কালেকশন দেখতে লগইন করুন।' : 'Access your saved streetwear wishlist and track orders.'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-[12px] bg-[#FEE2E2] text-[#DC2626] text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <Input
            label={language === 'bn' ? 'ইমেইল বা মোবাইল নম্বর' : 'Email or Phone Number'}
            type="text"
            placeholder="your@email.com or 017XXXXXXXX"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError('');
            }}
            leftIcon={<Mail className="w-4 h-4" />}
          />

          <div>
            <Input
              label={language === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              leftIcon={<Lock className="w-4 h-4" />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#94A3B8] hover:text-[#172033] focus:outline-none"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />
            <div className="flex justify-end mt-1.5">
              <Link
                to="/forgot-password"
                className="text-xs font-bold text-[#38BDF8] hover:underline"
              >
                {language === 'bn' ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot Password?'}
              </Link>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full font-bold shadow-md"
            isLoading={loading}
          >
            {language === 'bn' ? 'প্রবেশ করুন' : 'SIGN IN'}
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E2E8F0] text-center text-xs text-[#64748B]">
          <span>{language === 'bn' ? 'নতুন কাস্টমার?' : "Don't have an account?"} </span>
          <Link to="/register" className="font-extrabold text-[#FF8A32] hover:underline">
            {language === 'bn' ? 'অ্যাকাউন্ট তৈরি করুন' : 'Create an Account'}
          </Link>
        </div>
      </div>
    </PageContainer>
  );
};
