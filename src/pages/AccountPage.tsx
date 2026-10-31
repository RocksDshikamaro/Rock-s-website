/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { Package, MapPin, Heart, Shield, LogOut, ChevronRight, LogIn } from 'lucide-react';

export const AccountPage: React.FC = () => {
  const { language, wishlist, addToast } = useStore();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<{
    displayName: string;
    phone: string;
    email?: string;
    district?: string;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('rocks_customer_user');
      if (saved) {
        setCustomer(JSON.parse(saved));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('rocks_customer_user');
    setCustomer(null);
    addToast(
      language === 'bn' ? 'লগআউট সম্পন্ন' : 'Signed out',
      language === 'bn' ? 'আপনার অ্যাকাউন্ট থেকে সফলভাবে লগআউট করা হয়েছে।' : 'You have signed out of your account.',
      'info'
    );
    navigate('/login');
  };

  const initials = customer?.displayName
    ? customer.displayName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'RS';

  const menuItems = [
    {
      title: 'Track Live Delivery',
      titleBn: 'সরাসরি অর্ডার ট্র্যাক করুন',
      desc: 'Track any order using Order ID and phone number',
      descBn: 'অর্ডার আইডি ও মোবাইল নম্বর দিয়ে ডেলিভারি অবস্থান জানুন',
      icon: <Shield className="w-5 h-5 text-[#16A34A]" />,
      path: '/track-order',
    },
    {
      title: 'Saved Wishlist',
      titleBn: 'পছন্দের উইশলিস্ট',
      desc: `${wishlist.length} saved streetwear pieces ready to bag`,
      descBn: `${wishlist.length}টি সেভ করা স্ট্রিটওয়্যার আইটেম`,
      icon: <Heart className="w-5 h-5 text-[#FF8A32]" />,
      path: '/wishlist',
    },
  ];

  return (
    <PageContainer maxWidth="lg">
      <div className="text-left mb-8 pb-6 border-b border-[#E2E8F0]">
        <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-1">
          CUSTOMER HUB
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#172033] uppercase">
          {language === 'bn' ? 'আমার ড্যাশবোর্ড' : 'CUSTOMER DASHBOARD'}
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-1">
          {language === 'bn'
            ? 'আপনার প্রোফাইল, সংরক্ষিত ঠিকানা এবং ডেলিভারি ট্র্যাকিং পরিচালনা করুন।'
            : 'Manage orders, view saved addresses, and inspect active deliveries.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
        {/* Profile Card */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#FFF0E3] text-[#FF8A32] flex items-center justify-center font-black text-xl border-2 border-[#FF8A32]/30">
                {initials}
              </div>
              <div>
                <h3 className="font-extrabold text-base text-[#172033]">
                  {customer?.displayName || (language === 'bn' ? 'গেস্ট কাস্টমার' : 'Guest Member')}
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  {customer?.phone || customer?.email || (language === 'bn' ? 'লগইন করা নেই' : 'Not signed in')}
                </p>
                <span className="inline-block mt-1 text-[10px] font-extrabold bg-[#E0F2FE] text-[#0284C7] px-2 py-0.5 rounded-full uppercase">
                  VIP Streetwear Member
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] space-y-2 text-xs text-[#64748B]">
              <div className="flex justify-between">
                <span>Location:</span>
                <strong className="text-[#172033]">{customer?.district || 'Dhaka'}, Bangladesh</strong>
              </div>
              <div className="flex justify-between">
                <span>Account Status:</span>
                <span className="text-[#16A34A] font-bold">Active</span>
              </div>
            </div>

            <div className="pt-2">
              {customer ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 px-4 rounded-[12px] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{language === 'bn' ? 'লগআউট করুন' : 'Sign Out'}</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="w-full py-2.5 px-4 rounded-[12px] bg-[#FFF0E3] hover:bg-[#FF8A32] text-[#FF8A32] hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{language === 'bn' ? 'লগইন / রেজিস্টার করুন' : 'Sign In / Create Account'}</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Dashboard Navigation Grid */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="bg-white rounded-[18px] border border-[#E2E8F0] p-5 shadow-xs hover:border-[#FF8A32]/50 hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-[12px] bg-[#F8FAFC] flex items-center justify-center group-hover:scale-105 transition-transform">
                    {item.icon}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-[#172033] group-hover:text-[#FF8A32] transition-colors">
                      {language === 'bn' ? item.titleBn : item.title}
                    </h4>
                    <p className="text-xs text-[#64748B] mt-1 line-clamp-2">
                      {language === 'bn' ? item.descBn : item.desc}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs font-bold text-[#FF8A32]">
                  <span>{language === 'bn' ? 'প্রবেশ করুন' : 'Open'}</span>
                  <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </PageContainer>
  );
};
