/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { ChevronDown, HelpCircle } from 'lucide-react';

export const FAQPage: React.FC = () => {
  const { language } = useStore();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = [
    {
      q: "ROCK'S-এর ড্রপ শোল্ডার ও ওভারসাইজড ফিট কেমন?",
      qEn: "How do ROCK'S drop shoulder and oversized fits run?",
      a: 'আমাদের পোশাকগুলো আন্তর্জাতিক স্ট্রিটওয়্যার মানদণ্ডে তৈরি। সাধারণ টি-শার্টের চেয়ে এগুলো কিছুটা ঢিলেঢালা (boxy drape) এবং কাধ নামানো (drop shoulder)। আপনি যে সাইজ সাধারণত পরেন, সেই সাইজটি নিলেই আপনি নিখুঁত ওভারসাইজড লুক পাবেন। খুব বেশি ফিটেড চাইলে ১ সাইজ ছোট বেছে নিতে পারেন।',
      aEn: 'Our fits are engineered with an intentional street drape. Extended shoulders and relaxed chest width mean your normal standard size will give you the true oversized look.',
    },
    {
      q: 'ডেলিভারি সংক্রান্ত সময়সীমা কত?',
      qEn: 'What are the delivery timelines?',
      a: 'ঢাকা সিটির ভেতরে ডেলিভারি সম্পন্ন হতে সময় লাগে ২৪ থেকে ৪৮ ঘণ্টা এবং ঢাকার বাইরে সারা বাংলাদেশে ২ থেকে ৩ কার্যদিবস। পার্সেল পাঠানোর পর ট্র্যাকিং আপডেট এসএমএস ও হোয়াটসঅ্যাপে প্রদান করা হয়।',
      aEn: 'Delivery takes 24–48 hours inside Dhaka and 2–3 working days across all other districts in Bangladesh.',
    },
    {
      q: 'সাইজ ঠিক না হলে কি পরিবর্তন (Exchange) করা যাবে?',
      qEn: 'Can I exchange my item if the size does not fit?',
      a: 'হ্যাঁ, পণ্য গ্রহণের ৭ দিনের মধ্যে আপনি সাইজ এক্সচেঞ্জ করতে পারবেন। কাপড় অব্যবহৃত, ওয়াশ না করা এবং অরিজিনাল ট্যাগযুক্ত থাকতে হবে। আমাদের হটলাইনে কল করে বা হোয়াটসঅ্যাপে জানালেই এক্সচেঞ্জ ডেলিভারি পাঠিয়ে দেওয়া হবে।',
      aEn: 'Yes! We offer a 7-day size exchange guarantee. Ensure garments are unwashed with tags attached and notify our support hotline.',
    },
    {
      q: 'পেমেন্ট মেথড কী কী রয়েছে?',
      qEn: 'What payment methods do you accept?',
      a: 'আমরা ক্যাশ অন ডেলিভারি (Cash on Delivery), বিকাশ (bKash), নগদ (Nagad) এবং ভিসা/মাস্টারকার্ড গ্রহণ করে থাকি। ডেলিভারিম্যান আসার পর পণ্য দেখে বুঝে পেমেন্ট করতে পারেন।',
      aEn: 'We accept Cash on Delivery (COD), bKash, Nagad, and major credit/debit cards via SSLCommerz.',
    },
    {
      q: 'গ্রাফিক টি-শার্ট ও হুডি ধোয়ার সঠিক নিয়ম কী?',
      qEn: 'How should I wash and care for graphic streetwear?',
      a: 'টি-শার্ট ও হুডি সবসময় উল্টো করে (inside-out) ঠান্ডা পানিতে হালকা ডিটারজেন্ট দিয়ে ধোবেন। সরাসরি স্ক্রিন প্রিন্ট বা গ্রাফিক্সের ওপর কখনো ইস্ত্রি করবেন না। রোদে উল্টো করে ঝুলিয়ে শুকাতে দিন।',
      aEn: 'Always wash garments inside-out in cold water. Never iron directly on silkscreen graphics. Hang dry in shade to maintain rich cotton fabric life.',
    },
  ];

  return (
    <PageContainer maxWidth="md">
      <div className="text-left mb-8 pb-6 border-b border-[#E2E8F0]">
        <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-1">
          HELP CENTER
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#172033] uppercase">
          {language === 'bn' ? 'সাধারণ জিজ্ঞাসা (FAQ)' : 'FREQUENTLY ASKED QUESTIONS'}
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-1">
          {language === 'bn'
            ? 'সাইজিং, ডেলিভারি, এক্সচেঞ্জ এবং পেমেন্ট সংক্রান্ত জরুরি প্রশ্নগুলোর উত্তর।'
            : 'Answers regarding streetwear sizing, Dhaka courier timelines, and exchanges.'}
        </p>
      </div>

      <div className="space-y-3 text-left">
        {faqs.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden transition-all shadow-xs"
            >
              <button
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-sm text-[#172033] hover:text-[#FF8A32] transition-colors"
              >
                <span>{language === 'bn' ? faq.q : faq.qEn}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#94A3B8] transform transition-transform shrink-0 ${
                    isOpen ? 'rotate-180 text-[#FF8A32]' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-5 pb-5 text-xs sm:text-sm text-[#64748B] leading-relaxed border-t border-[#F1F5F9] pt-3">
                  {language === 'bn' ? faq.a : faq.aEn}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </PageContainer>
  );
};
