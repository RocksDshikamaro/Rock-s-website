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
import { Lock, Mail, User, Phone, Eye, EyeOff } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const { language, addToast } = useStore();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.phone.trim() || !formData.email.trim() || !formData.password) {
      addToast(
        language === 'bn' ? 'সকল ফিল্ড পূরণ করুন' : 'Please fill all fields',
        undefined,
        'warning'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/customers/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Registration failed');
      }
      localStorage.setItem('rocks_customer_user', JSON.stringify(data.customer));
      addToast(
        language === 'bn' ? 'অ্যাকাউন্ট তৈরি সম্পন্ন!' : 'Registration complete!',
        language === 'bn' ? "স্বাগতম ROCK'S স্ট্রিটওয়্যার ক্লাবে।" : "Welcome to ROCK'S streetwear club.",
        'success'
      );
      navigate('/account');
    } catch (err: any) {
      addToast(
        err.message || (language === 'bn' ? 'নিবন্ধন ব্যর্থ হয়েছে' : 'Registration failed'),
        undefined,
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer maxWidth="sm">
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 sm:p-8 shadow-sm text-left">
        <div className="text-center mb-6">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-2">
            JOIN THE MOVEMENT
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#172033] uppercase">
            {language === 'bn' ? 'নতুন অ্যাকাউন্ট' : 'CREATE ACCOUNT'}
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            {language === 'bn' ? 'ভিআইপি ড্রপের অগ্রাধিকার ও এক্সপ্রেস চেকআউট সুবিধা পান।' : 'Get early access to exclusive drops and streamlined tracking.'}
          </p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <Input
            label={language === 'bn' ? 'পূর্ণ নাম' : 'Full Name'}
            placeholder={language === 'bn' ? 'যেমন: সৌরভ ইসলাম' : 'e.g. Showrav Islam'}
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            leftIcon={<User className="w-4 h-4" />}
          />

          <Input
            label={language === 'bn' ? 'বাংলাদেশ মোবাইল নম্বর' : 'Phone Number'}
            placeholder="01712345678"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            leftIcon={<Phone className="w-4 h-4" />}
          />

          <Input
            label={language === 'bn' ? 'ইমেইল এড্রেস' : 'Email Address'}
            type="email"
            placeholder="your@email.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            leftIcon={<Mail className="w-4 h-4" />}
          />

          <Input
            label={language === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
            type={showPassword ? 'text' : 'password'}
            placeholder="At least 6 characters"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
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

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full font-bold shadow-md mt-2"
            isLoading={loading}
          >
            {language === 'bn' ? 'নিবন্ধন করুন' : 'REGISTER'}
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E2E8F0] text-center text-xs text-[#64748B]">
          <span>{language === 'bn' ? 'ইতিমধ্যে অ্যাকাউন্ট আছে?' : 'Already have an account?'} </span>
          <Link to="/login" className="font-extrabold text-[#FF8A32] hover:underline">
            {language === 'bn' ? 'লগইন করুন' : 'Sign In'}
          </Link>
        </div>
      </div>
    </PageContainer>
  );
};
