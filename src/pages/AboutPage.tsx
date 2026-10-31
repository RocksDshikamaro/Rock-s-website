/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { Button } from '../components/ui/Button';
import { ArrowRight, Sparkles, Layers, ShieldCheck, Heart } from 'lucide-react';

export const AboutPage: React.FC = () => {
  const { language } = useStore();

  return (
    <PageContainer maxWidth="lg">
      <div className="text-left mb-12 pb-6 border-b border-[#E2E8F0]">
        <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-2">
          THE ROCK'S PHILOSOPHY
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-[#172033] uppercase tracking-tight">
          {language === 'bn' ? 'আমাদের গল্প ও সংস্কৃতি' : 'OUR STORY & STREET CULTURE'}
        </h1>
        <p className="text-sm sm:text-base text-[#64748B] mt-2 max-w-2xl">
          {language === 'bn'
            ? 'বাংলাদেশি তরুণদের জন্য তৈরি খাঁটি ওভারসাইজড স্ট্রিটওয়্যার ও আর্বান ড্রপ কালেকশন।'
            : 'Independent streetwear engineered for the creative pulse of Bangladesh.'}
        </p>
      </div>

      <div className="space-y-12 text-left">
        {/* Hero image and mission */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 rounded-[22px] overflow-hidden aspect-[4/3] bg-[#172033] shadow-lg border border-[#E2E8F0]">
            <img
              src="https://images.unsplash.com/photo-1509631179647-0177331693ae?w=900&auto=format&fit=crop&q=80"
              alt="ROCK'S Studio"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-black text-[#172033] uppercase">
              {language === 'bn' ? 'স্ট্রিট স্টাইলে নতুন পরিচয়' : 'REDEFINING BANGLADESH STREETWEAR'}
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
              {language === 'bn'
                ? "ROCK'S যাত্রা শুরু করেছিল একটি সাধারণ কিন্তু সাহসী প্রত্যয় নিয়ে—বাংলাদেশের তরুণ প্রজন্ম যেন কোনো আপোষ ছাড়াই বিশ্বমানের ওভারসাইজড স্ট্রিটওয়্যারের অভিজ্ঞতা পায়। আমরা সাধারণ কোনো টি-শার্ট প্রস্তুতকারী নই; আমরা তৈরি করি এমন সিলুয়েট যা রাস্তায় আপনার আত্মবিশ্বাস বাড়িয়ে দেয়।"
                : "ROCK'S was born with a singular focus: to engineer authentic, non-generic streetwear silhouettes for Bangladesh. From extended drop shoulders and 240+ GSM combed cotton to heavy 380 GSM French Terry hoodies and wide-leg utility cargo pants, every piece is designed with purpose."}
            </p>
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
              {language === 'bn'
                ? 'আমাদের প্রতিটি পোশাক ঢাকায় নিজস্ব তত্ত্বাবধানে প্রি-শ্রাঙ্ক ও সিলিকন ওয়াশ ফিনিশে প্রস্তুত করা হয়, যার ফলে ধোয়ার পরেও কাপড় তার প্রকৃত আকার ও মসৃণতা ধরে রাখে।'
                : 'All garments are pre-shrunk, bio-washed, and screen-printed with resilient multi-pass plastisol techniques in Dhaka.'}
            </p>
          </div>
        </div>

        {/* 3 Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
          <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-[12px] bg-[#FFF0E3] text-[#FF8A32] flex items-center justify-center font-bold">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-base text-[#172033]">
              {language === 'bn' ? 'আর্কিটেকচারাল সিলুয়েট' : 'Architectural Fits'}
            </h3>
            <p className="text-xs text-[#64748B] leading-relaxed">
              {language === 'bn'
                ? 'সাধারণ ফিটের চেয়ে ভিন্ন খাঁটি ড্রপ শোল্ডার ও প্রশস্ত বুক যা আরামদায়ক ও ট্রেন্ডি লুক দেয়।'
                : 'Engineered drop-shoulder drapes and wide-leg cargo proportions that naturally stack over sneakers.'}
            </p>
          </div>

          <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-[12px] bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-base text-[#172033]">
              {language === 'bn' ? 'হেভিওয়েট জিএসএম ফেব্রিক' : '240–380 GSM Cotton'}
            </h3>
            <p className="text-xs text-[#64748B] leading-relaxed">
              {language === 'bn'
                ? 'পাতলা নয়, বরং টেকসই ও পুরু ওজনের প্রিমিয়াম কম্বড কটন যা আন্তর্জাতিক মানের।'
                : 'Heavyweight combed compact cottons and loopback fleeces that withstand dozens of washes.'}
            </p>
          </div>

          <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-[12px] bg-[#FFF0E3] text-[#FF8A32] flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-base text-[#172033]">
              {language === 'bn' ? 'লিমিটেড কালেকশন ড্রপ' : 'Serialized Drops'}
            </h3>
            <p className="text-xs text-[#64748B] leading-relaxed">
              {language === 'bn'
                ? 'গণহারে নয়, বরং সীমিত সংখ্যায় অনন্য অ্যানিমে ও সাইবারপাংক ড্রপ যা আপনাকে দেয় বিশেষত্ব।'
                : 'Limited runs of 200–500 pieces per drop so you never see everyone wearing the exact same tee.'}
            </p>
          </div>
        </div>

        {/* Call to action */}
        <div className="rounded-[22px] bg-[#172033] text-white p-8 sm:p-12 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
            {language === 'bn' ? 'নিজের স্টাইল নিজেই বেছে নিন' : 'EXPERIENCE THE NEW DROP'}
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] max-w-md mx-auto">
            Explore our curated catalog with Cash on Delivery and easy 7-day size exchanges.
          </p>
          <Link to="/shop" className="inline-block pt-2">
            <Button variant="primary" size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
              {language === 'bn' ? 'কালেকশন শপ করুন' : 'Shop Current Drops'}
            </Button>
          </Link>
        </div>
      </div>
    </PageContainer>
  );
};
