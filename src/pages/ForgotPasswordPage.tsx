/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const { language, addToast } = useStore();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <PageContainer maxWidth="sm">
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 sm:p-8 shadow-sm text-left">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-black text-[#172033] uppercase">
            {language === 'bn' ? 'পাসওয়ার্ড পুনরুদ্ধার' : 'RECOVER PASSWORD'}
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            {language === 'bn'
              ? 'আপনার নিবন্ধিত ইমেইল বা মোবাইল নম্বর প্রদান করুন।'
              : 'Enter your registered email address or phone number.'}
          </p>
        </div>

        {submitted ? (
          <div className="text-center space-y-4 py-4">
            <div className="w-12 h-12 rounded-full bg-[#DCFCE7] text-[#16A34A] mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-xs text-[#64748B]">
              {language === 'bn'
                ? `আপনার অ্যাকাউন্ট (${email}) পাসওয়ার্ড রিসেট করতে নিচের বাটনে ক্লিক করে সরাসরি আমাদের অফিসিয়াল হোয়াটসঅ্যাপে মেসেজ দিন:`
                : `To reset the password for ${email}, message our support team directly on WhatsApp:`}
            </p>
            <a
              href={`https://wa.me/8801338329263?text=${encodeURIComponent(`Hello ROCK'S, I need to reset my account password for: ${email}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-[12px] bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold transition-colors"
            >
              {language === 'bn' ? 'হোয়াটসঅ্যাপে পাসওয়ার্ড রিসেট করুন' : 'Reset via Official WhatsApp'}
            </a>
            <Link to="/login" className="block pt-1">
              <Button variant="outline" size="md" className="w-full">
                Back to Login
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label={language === 'bn' ? 'ইমেইল এড্রেস' : 'Email Address'}
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="w-4 h-4" />}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full font-bold shadow-md"
              isLoading={loading}
            >
              {language === 'bn' ? 'রিসেট লিংক পাঠান' : 'SEND RESET LINK'}
            </Button>

            <div className="text-center pt-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#FF8A32]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'লগইন পেজে ফিরুন' : 'Back to Sign In'}</span>
              </Link>
            </div>
          </form>
        )}
      </div>
    </PageContainer>
  );
};
