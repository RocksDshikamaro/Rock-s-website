/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PageContainer } from '../components/layout/PageContainer';
import { useStore } from '../context/StoreContext';
import { Truck, RotateCcw, ShieldCheck, FileText, Lock } from 'lucide-react';

export const ShippingPolicyPage: React.FC = () => {
  const { language } = useStore();
  return (
    <PageContainer maxWidth="md">
      <div className="text-left mb-8 pb-4 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2 text-[#FF8A32] mb-1">
          <Truck className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wider">LOGISTICS & DISPATCH</span>
        </div>
        <h1 className="text-3xl font-black text-[#172033] uppercase">
          {language === 'bn' ? 'শিপিং ও ডেলিভারি পলিসি' : 'SHIPPING POLICY'}
        </h1>
      </div>
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 sm:p-8 text-left text-xs sm:text-sm text-[#64748B] space-y-5 leading-relaxed">
        <section className="space-y-2">
          <h3 className="font-extrabold text-[#172033] text-base">১. ডেলিভারি এলাকা ও সময়সীমা</h3>
          <p>
            ROCK'S সমগ্র বাংলাদেশে কুরিয়ার সার্ভিসের মাধ্যমে ডেলিভারি প্রদান করে।
            ঢাকা মেট্রোপলিটন সিটির ভেতরে সাধারণত ২৪ থেকে ৪৮ ঘণ্টার মধ্যে ডেলিভারি সম্পন্ন হয়। ঢাকার বাইরে চট্টগ্রাম, সিলেট, রাজশাহী, খুলনা, বরিশাল, রংপুর এবং অন্যান্য জেলা সদরে ২ থেকে ৩ কার্যদিবস সময় লাগে।
          </p>
        </section>
        <section className="space-y-2">
          <h3 className="font-extrabold text-[#172033] text-base">২. ডেলিভারি পর্যবেক্ষণ ও হ্যান্ডওভার</h3>
          <p>
            ডেলিভারিম্যান পৌঁছানোর পূর্বে গ্রাহকের দেওয়া বাংলাদেশ মোবাইল নম্বরে কল করে সময় নিশ্চিত করবেন। গ্রাহক ক্যাশ অন ডেলিভারিতে প্যাকেট গ্রহণ করে মূল্য পরিশোধ করতে পারবেন।
          </p>
        </section>
      </div>
    </PageContainer>
  );
};

export const ReturnPolicyPage: React.FC = () => {
  const { language } = useStore();
  return (
    <PageContainer maxWidth="md">
      <div className="text-left mb-8 pb-4 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2 text-[#38BDF8] mb-1">
          <RotateCcw className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wider">EXCHANGE GUARANTEE</span>
        </div>
        <h1 className="text-3xl font-black text-[#172033] uppercase">
          {language === 'bn' ? 'রিটার্ন ও এক্সচেঞ্জ পলিসি' : 'RETURN & EXCHANGE POLICY'}
        </h1>
      </div>
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 sm:p-8 text-left text-xs sm:text-sm text-[#64748B] space-y-5 leading-relaxed">
        <section className="space-y-2">
          <h3 className="font-extrabold text-[#172033] text-base">৭ দিনের সহজ সাইজ পরিবর্তন সুবিধা</h3>
          <p>
            স্ট্রিটওয়্যার ক্রয়ের পর যদি সাইজ অপ্রত্যাশিতভাবে ছোট বা বড় মনে হয়, তবে পণ্য গ্রহণের ৭ (সাত) দিনের মধ্যে সাইজ পরিবর্তনের আবেদন করা যাবে।
          </p>
        </section>
        <section className="space-y-2">
          <h3 className="font-extrabold text-[#172033] text-base">শর্তাবলী:</h3>
          <ul className="list-disc list-inside space-y-1">
            <li>পোশাকটি অব্যবহৃত এবং অবিকল নতুন অবস্থায় থাকতে হবে।</li>
            <li>পোশাকের ভেতরের এবং বাইরের ট্যাগ অক্ষত থাকতে হবে।</li>
            <li>কোনোরূপ ওয়াশ করা যাবে না বা সুগন্ধি/পারফিউম প্রয়োগ করা যাবে না।</li>
          </ul>
        </section>
        <section className="space-y-2">
          <h3 className="font-extrabold text-[#172033] text-base">কীভাবে আবেদন করবেন:</h3>
          <p>
            আমাদের হটলাইন +880 1338-329263 অথবা WhatsApp-এ আপনার অর্ডার আইডি এবং কাঙ্ক্ষিত নতুন সাইজ লিখে বার্তা দিন। আমাদের লজিস্টিকস টিম এক্সচেঞ্জ সম্পন্ন করে দিবে।
          </p>
        </section>
      </div>
    </PageContainer>
  );
};

export const RefundPolicyPage: React.FC = () => {
  const { language } = useStore();
  return (
    <PageContainer maxWidth="md">
      <div className="text-left mb-8 pb-4 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2 text-[#FF8A32] mb-1">
          <ShieldCheck className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wider">REFUND POLICY</span>
        </div>
        <h1 className="text-3xl font-black text-[#172033] uppercase">
          {language === 'bn' ? 'রিফান্ড পলিসি' : 'REFUND POLICY'}
        </h1>
      </div>
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 sm:p-8 text-left text-xs sm:text-sm text-[#64748B] space-y-4 leading-relaxed">
        <p>
          যদি কোনো পণ্য উৎপাদনগত ত্রুটিযুক্ত (manufacturing defect) থাকে অথবা সম্পূর্ণ ভুল আইটেম পাঠানো হয় এবং সমমানের বিকল্প স্টক অনুপলব্ধ থাকে, তবে গ্রাহককে ৩ থেকে ৫ কার্যদিবসের মধ্যে তার বিকাশ, নগদ বা ব্যাংক অ্যাকাউন্টে সম্পূর্ণ টাকা রিফান্ড করা হবে।
        </p>
      </div>
    </PageContainer>
  );
};

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <PageContainer maxWidth="md">
      <div className="text-left mb-8 pb-4 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2 text-[#38BDF8] mb-1">
          <Lock className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wider">DATA PROTECTION</span>
        </div>
        <h1 className="text-3xl font-black text-[#172033] uppercase">PRIVACY POLICY</h1>
      </div>
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 sm:p-8 text-left text-xs sm:text-sm text-[#64748B] space-y-4 leading-relaxed">
        <p>
          ROCK'S respects customer privacy. We collect customer shipping names, delivery addresses, and phone numbers strictly for processing order deliveries and notifying you regarding drop releases. We never sell or distribute customer data to third-party marketing brokers.
        </p>
      </div>
    </PageContainer>
  );
};

export const TermsPage: React.FC = () => {
  return (
    <PageContainer maxWidth="md">
      <div className="text-left mb-8 pb-4 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2 text-[#FF8A32] mb-1">
          <FileText className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wider">TERMS & CONDITIONS</span>
        </div>
        <h1 className="text-3xl font-black text-[#172033] uppercase">TERMS OF SERVICE</h1>
      </div>
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 sm:p-8 text-left text-xs sm:text-sm text-[#64748B] space-y-4 leading-relaxed">
        <p>
          All product artworks, graphic prints, typography drops, and photographs on this website are original intellectual assets of ROCK'S Bangladesh. By ordering from our storefront, customers agree to our standard retail policies and delivery terms.
        </p>
      </div>
    </PageContainer>
  );
};
