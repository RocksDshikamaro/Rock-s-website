/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { Button } from '../components/ui/Button';
import { Package, Truck, ArrowLeft } from 'lucide-react';

export const AccountOrdersPage: React.FC = () => {
  const { language } = useStore();

  return (
    <PageContainer maxWidth="lg">
      <div className="text-left mb-8 pb-4 border-b border-[#E2E8F0] flex items-center justify-between">
        <div>
          <Link
            to="/account"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#FF8A32] mb-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-[#172033] uppercase">
            {language === 'bn' ? 'অর্ডার ইতিহাস' : 'MY ORDERS'}
          </h1>
        </div>
      </div>

      <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-8 sm:p-12 text-center max-w-lg mx-auto space-y-4 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-[#FFF0E3] text-[#FF8A32] flex items-center justify-center mx-auto">
          <Package className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-extrabold text-[#172033]">
          {language === 'bn' ? 'কোনো সংরক্ষিত অর্ডার তালিকা নেই' : 'No Saved Orders Yet'}
        </h2>
        <p className="text-xs text-[#64748B] leading-relaxed">
          {language === 'bn'
            ? 'নিরাপত্তার স্বার্থে আপনার অর্ডার আইডি এবং চেকআউটে ব্যবহৃত মোবাইল নম্বর দিয়ে সরাসরি লাইভ অর্ডার ট্র্যাক করুন।'
            : 'For your privacy and security, track your active orders directly using your Order ID and checkout phone number.'}
        </p>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/track-order">
            <Button variant="primary" size="md" leftIcon={<Truck className="w-4 h-4" />}>
              {language === 'bn' ? 'অর্ডার ট্র্যাক করুন' : 'Track Your Order'}
            </Button>
          </Link>
          <Link to="/shop">
            <Button variant="outline" size="md">
              {language === 'bn' ? 'শপে যান' : 'Browse Shop'}
            </Button>
          </Link>
        </div>
      </div>
    </PageContainer>
  );
};
