/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageContainer } from '../components/layout/PageContainer';
import { Button } from '../components/ui/Button';
import { useStore } from '../context/StoreContext';
import {
  ShieldCheck,
  Scissors,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowLeft,
  MessageCircle,
  Phone,
  HelpCircle,
  Truck,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';

export const WhyAdvancePage: React.FC = () => {
  const { language } = useStore();
  const navigate = useNavigate();

  const businessWhatsApp = '01338329263';
  const personalBkashNagad = '01905014201';

  return (
    <PageContainer maxWidth="md">
      <div className="py-6 sm:py-10 text-left space-y-8">
        {/* Back Link */}
        <div>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#64748B] hover:text-[#FF8A32] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{language === 'bn' ? 'আগের পেজে ফিরে যান' : 'Back to previous page'}</span>
          </button>
        </div>

        {/* Hero Header */}
        <div className="bg-gradient-to-br from-[#172033] to-[#0F172A] rounded-[24px] p-6 sm:p-10 text-white relative overflow-hidden shadow-xl border border-white/10">
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#FF8A32]/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF8A32] text-white text-xs font-black uppercase tracking-wider shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Made-to-Order Custom Craft</span>
            </span>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
              {language === 'bn' ? 'কেন নির্বাচিত প্রোডাক্টে Advance প্রয়োজন?' : 'Why Advance is Required on Selected Items?'}
            </h1>

            <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed max-w-2xl">
              {language === 'bn' ? (
                <>
                  <strong className="text-white">ROCK'S</strong> এর প্রতিটি প্রোডাক্ট <span className="text-[#FF8A32] font-bold">Made-to-Order</span>। মানে আপনার অর্ডার কনফার্ম হওয়ার পর আমরা আপনার সাইজ, ডিজাইন আর প্রিন্ট/এমব্রয়ডারি অনুযায়ী আলাদাভাবে প্রোডাক্টটা তৈরি করি। এটা কোনো সাধারণ দোকানের তাকে ফেলে রাখা রেডিমেড পণ্য নয়।
                </>
              ) : (
                <>
                  Every <strong className="text-white">ROCK'S</strong> streetwear piece is handcrafted <span className="text-[#FF8A32] font-bold">Made-to-Order</span> specifically tailored to your selected size, custom cut, and premium graphics.
                </>
              )}
            </p>
          </div>
        </div>

        {/* Section 1: Why Advance is Needed */}
        <div className="bg-white rounded-[22px] p-6 sm:p-8 border border-[#E2E8F0] shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF0E3] text-[#FF8A32] flex items-center justify-center shrink-0">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#172033]">
                {language === 'bn' ? 'তাই Advance কেন লাগে:' : 'Why We Need an Advance:'}
              </h2>
              <p className="text-xs text-[#64748B]">
                {language === 'bn' ? 'স্বচ্ছতা এবং প্রিমিয়াম কোয়ালিটি নিশ্চিত করার জন্য' : 'Ensuring custom quality and transparency'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-[16px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <div className="w-7 h-7 rounded-lg bg-[#FF8A32]/10 text-[#FF8A32] font-black text-xs flex items-center justify-center">
                1
              </div>
              <h3 className="font-extrabold text-sm text-[#172033]">
                {language === 'bn' ? 'কাস্টম প্রডাকশন খরচ' : 'Custom Production Costs'}
              </h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                {language === 'bn'
                  ? 'অর্ডার কনফার্ম হলেই আমরা আপনার জন্য কাজ শুরু করি, এতে ফেব্রিক কাটিং ও প্রিন্টিংয়ে আমাদের আগেই খরচ হয়ে যায়।'
                  : 'We begin custom fabric cutting and high-density printing immediately, incurring manufacturing costs upfront.'}
              </p>
            </div>

            <div className="p-4 rounded-[16px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <div className="w-7 h-7 rounded-lg bg-[#FF8A32]/10 text-[#FF8A32] font-black text-xs flex items-center justify-center">
                2
              </div>
              <h3 className="font-extrabold text-sm text-[#172033]">
                {language === 'bn' ? 'একক কাস্টমার নির্দিষ্ট' : 'Made Specifically for You'}
              </h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                {language === 'bn'
                  ? 'আপনার জন্য বিশেষভাবে বানানো প্রোডাক্ট অন্য কাস্টমারকে দেওয়া যায় না। তাই অর্ডার ফেরত গেলে আমাদের সম্পূর্ণ ক্ষতি হয়।'
                  : 'Your custom-ordered garment cannot be resold to another customer, leading to total loss if returned.'}
              </p>
            </div>

            <div className="p-4 rounded-[16px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <div className="w-7 h-7 rounded-lg bg-[#FF8A32]/10 text-[#FF8A32] font-black text-xs flex items-center justify-center">
                3
              </div>
              <h3 className="font-extrabold text-sm text-[#172033]">
                {language === 'bn' ? 'নিশ্চিত ডেলিভারি প্রতিশ্রুতি' : 'Assured Production Queue'}
              </h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                {language === 'bn'
                  ? 'Advance পেলে আমাদের কারিগররা নিশ্চিন্তে সর্বোচ্চ যত্ন নিয়ে সময়মতো আপনার স্বপ্নের পোশাকটি নিখুঁতভাবে তৈরি করতে পারে।'
                  : 'An advance deposit guarantees your item is tailored with top priority and delivered on schedule.'}
              </p>
            </div>
          </div>
        </div>

        {/* Section 2: Customer Benefits */}
        <div className="bg-gradient-to-br from-[#F0FDF4] to-[#DCFCE7]/40 rounded-[22px] p-6 sm:p-8 border border-[#BBF7D0] shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#172033]">
                {language === 'bn' ? 'আপনার জন্য যে সকল সুবিধা ও নিরাপত্তা:' : 'Your Benefits & Guarantees:'}
              </h2>
              <p className="text-xs text-[#16A34A] font-semibold">
                {language === 'bn' ? 'আপনার সম্পূর্ণ টাকা শতভাগ নিরাপদ ও সুরক্ষিত' : '100% Secure & Risk-Free Guarantee'}
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-white border border-[#BBF7D0]">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-sm text-[#172033] block font-extrabold">
                  {language === 'bn'
                    ? 'শুধুমাত্র নির্ধারিত অগ্রিম এখন দিন, বাকি টাকা হাতে পেয়ে দেবেন'
                    : 'Pay only the custom item advance now, remainder on delivery'}
                </strong>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {language === 'bn'
                    ? 'বাকি টাকা পণ্য ডেলিভারি ম্যানের হাত থেকে বুঝে পেয়ে ডেলিভারির সময় ক্যাশে পরিশোধ করবেন। যেসব পণ্যে অগ্রিম নির্ধারিত নেই সেগুলো ১০০% ক্যাশ অন ডেলিভারিতে অর্ডার করতে পারবেন।'
                    : 'Inspect your order upon doorstep arrival and pay the remaining balance in cash. Items without required advance qualify for 100% Cash on Delivery.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-white border border-[#BBF7D0]">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-sm text-[#172033] block font-extrabold">
                  {language === 'bn'
                    ? 'bKash বা Nagad এ দিলে পেমেন্টের প্রমাণ আপনার কাছে থাকবে'
                    : 'Digital payment proof stored on your phone'}
                </strong>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {language === 'bn'
                    ? 'সেন্ড মানি করার পর ট্রানজেকশন আইডি (TrxID) এবং এসএমএস স্টেটমেন্ট প্রমাণ হিসেবে সংরক্ষিত থাকে।'
                    : 'Official TrxID transaction statement in your mobile wallet app serves as your verifiable invoice.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-white border border-[#BBF7D0]">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-sm text-[#172033] block font-extrabold">
                  {language === 'bn'
                    ? 'পেমেন্ট যাচাইয়ের পর মেসেজ ও হোয়াটসঅ্যাপে কনফার্মেশন'
                    : 'Instant confirmation via SMS & WhatsApp'}
                </strong>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {language === 'bn'
                    ? 'আমরা আপনার TrxID ভেরিফাই করার সাথে সাথেই মেসেজ এবং হোয়াটসঅ্যাপে অফিসিয়াল অর্ডার ইনভয়েস কনফার্ম করি।'
                    : 'As soon as your TrxID is verified, we dispatch official order confirmation with live tracking link.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-white border border-[#BBF7D0]">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-sm text-[#172033] block font-extrabold">
                  {language === 'bn'
                    ? 'সাইজ বা প্রিন্টে আমাদের ভুল হলে ১০০% ফ্রি রিপ্লেস'
                    : 'Free replacement if any manufacturing or sizing error'}
                </strong>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {language === 'bn'
                    ? 'প্রোডাক্টে কোনো ম্যানুফ্যাকচারিং ত্রুটি বা সাইজ সমস্যা হলে কোনো অতিরিক্ত চার্জ ছাড়াই দ্রুত রিপ্লেসমেন্ট প্রদান করা হয়।'
                    : 'If there is any craftsmanship or sizing mismatch from our end, we exchange it free of charge.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Cancellation & Refund Policy */}
        <div className="bg-[#FFFBEB] rounded-[22px] p-6 sm:p-7 border border-[#FDE68A] flex items-start gap-4">
          <RotateCcw className="w-6 h-6 text-[#D97706] shrink-0 mt-1" />
          <div className="space-y-1">
            <h3 className="font-extrabold text-base text-[#92400E]">
              {language === 'bn' ? 'অর্ডার ক্যান্সেল করতে চাইলে:' : 'Cancellation & Refund Guarantee:'}
            </h3>
            <p className="text-xs sm:text-sm text-[#B45309] leading-relaxed">
              {language === 'bn'
                ? 'প্রোডাক্টের ফেব্রিক কাটিং বা তৈরি শুরু হওয়ার আগে আমাদের হোয়াটসঅ্যাপে জানালে আপনার অগ্রিম প্রদানকৃত সম্পূর্ণ Advance টাকা সাথে সাথে বিকাশ বা নগদে ফেরত পাবেন।'
                : 'If you notify us via WhatsApp before fabric cutting begins, your full advance deposit will be immediately refunded without questions.'}
            </p>
          </div>
        </div>

        {/* Payment Account Credentials Card */}
        <div className="bg-white rounded-[22px] p-6 sm:p-8 border border-[#E2E8F0] shadow-sm space-y-4">
          <h2 className="text-lg font-black text-[#172033] flex items-center gap-2">
            <Phone className="w-5 h-5 text-[#FF8A32]" />
            <span>{language === 'bn' ? 'অফিসিয়াল পেমেন্ট ও সাপোর্ট নম্বর' : 'Official Accounts & Support'}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="p-4 rounded-[16px] bg-[#FFF0E3]/50 border border-[#FED7AA] space-y-1">
              <span className="text-[11px] font-bold text-[#C2410C] uppercase tracking-wider block">
                bKash & Nagad (Personal Send Money)
              </span>
              <div className="flex items-center justify-between">
                <span className="text-lg sm:text-xl font-black text-[#172033] tracking-wider">
                  {personalBkashNagad}
                </span>
                <span className="text-xs font-bold text-[#FF8A32] bg-white px-2.5 py-1 rounded-full border border-[#FED7AA]">
                  {language === 'bn' ? 'পার্সোনাল' : 'Personal'}
                </span>
              </div>
              <p className="text-[11px] text-[#64748B]">
                {language === 'bn' ? 'প্রযোজ্য প্রোডাক্টের অগ্রিম পেমেন্টের জন্য সেন্ড মানি করুন' : 'Send Money here for custom advance confirmation'}
              </p>
            </div>

            <div className="p-4 rounded-[16px] bg-[#DCFCE7]/50 border border-[#BBF7D0] space-y-1">
              <span className="text-[11px] font-bold text-[#15803D] uppercase tracking-wider block">
                Official Business WhatsApp
              </span>
              <div className="flex items-center justify-between">
                <span className="text-lg sm:text-xl font-black text-[#172033] tracking-wider">
                  {businessWhatsApp}
                </span>
                <a
                  href={`https://wa.me/88${businessWhatsApp}?text=${encodeURIComponent('Hello ROCK\'S, I have a question about custom advance / my order.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-white bg-[#16A34A] hover:bg-[#15803D] px-3 py-1.5 rounded-full transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'চ্যাট করুন' : 'Chat'}</span>
                </a>
              </div>
              <p className="text-[11px] text-[#64748B]">
                {language === 'bn' ? 'যেকোনো জিজ্ঞাসা বা কনফার্মেশনের জন্য সরাসরি যোগাযোগ' : 'Direct contact for any inquiries or verification'}
              </p>
            </div>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Button
            variant="primary"
            size="lg"
            className="w-full sm:w-auto font-black px-8 shadow-lg shadow-[#FF8A32]/25"
            onClick={() => navigate('/checkout')}
          >
            {language === 'bn' ? 'চেকআউটে ফিরে যান' : 'Return to Checkout'}
          </Button>

          <a
            href={`https://wa.me/88${businessWhatsApp}?text=${encodeURIComponent('Hello ROCK\'S, I want to talk about my order.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-[14px] bg-[#16A34A] hover:bg-[#15803D] text-white text-base font-bold transition-all shadow-md"
          >
            <MessageCircle className="w-5 h-5" />
            <span>{language === 'bn' ? 'হোয়াটসঅ্যাপে কথা বলুন' : 'Chat on WhatsApp'}</span>
          </a>
        </div>
      </div>
    </PageContainer>
  );
};
