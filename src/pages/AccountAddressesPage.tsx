/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { Button } from '../components/ui/Button';
import { MapPin, ArrowLeft } from 'lucide-react';

export const AccountAddressesPage: React.FC = () => {
  const { language } = useStore();

  return (
    <PageContainer maxWidth="lg">
      <div className="text-left mb-8 pb-4 border-b border-[#E2E8F0]">
        <Link
          to="/account"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#FF8A32] mb-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-black text-[#172033] uppercase">
          {language === 'bn' ? 'সংরক্ষিত ঠিকানা' : 'SAVED ADDRESSES'}
        </h1>
      </div>

      <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-8 sm:p-12 text-center max-w-lg mx-auto space-y-4 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center mx-auto">
          <MapPin className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-extrabold text-[#172033]">
          {language === 'bn' ? 'কোনো ঠিকানা সংরক্ষিত নেই' : 'No Saved Addresses'}
        </h2>
        <p className="text-xs text-[#64748B] leading-relaxed">
          {language === 'bn'
            ? 'অর্ডার করার সময় চেকআউট পেজে আপনার ডেলিভারি ঠিকানা সরাসরি প্রদান করতে পারবেন।'
            : 'You can enter your preferred delivery address directly during checkout when placing an order.'}
        </p>
        <div className="pt-2">
          <Link to="/shop">
            <Button variant="primary" size="md">
              {language === 'bn' ? 'শপিং শুরু করুন' : 'Continue Shopping'}
            </Button>
          </Link>
        </div>
      </div>
    </PageContainer>
  );
};
