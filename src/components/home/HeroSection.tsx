/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { Button } from '../ui/Button';
import { ArrowRight, Flame, Sparkles, ShieldCheck } from 'lucide-react';

export const HeroSection: React.FC = () => {
  const { language } = useStore();

  return (
    <section className="relative overflow-hidden pt-6 pb-12 sm:pb-16 lg:py-20 bg-gradient-to-b from-[#FFF0E3]/40 via-white to-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Content */}
          <div className="lg:col-span-7 text-left space-y-6 sm:space-y-7">
            {/* Small Label Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF0E3] text-[#FF8A32] border border-[#FF8A32]/30 text-xs font-extrabold uppercase tracking-widest shadow-xs">
              <Flame className="w-4 h-4 fill-current animate-bounce" />
              <span>{language === 'bn' ? 'নতুন কালেকশন ড্রপ ২০২৬' : 'NEW COLLECTION'}</span>
            </div>

            {/* Editorial Streetwear Headline */}
            <div className="space-y-1">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#172033] tracking-tighter leading-[1.05] uppercase">
                OWN YOUR <br />
                <span className="text-[#FF8A32] underline decoration-[#38BDF8] decoration-4 underline-offset-8">
                  STREET STYLE.
                </span>
              </h1>
            </div>

            {/* Supporting Text */}
            <p className="text-base sm:text-lg text-[#64748B] max-w-xl font-medium leading-relaxed">
              {language === 'bn'
                ? 'খাঁটি ওভারসাইজড সিলুয়েট, ড্রপ শোল্ডার কাট এবং প্রিমিয়াম ২৪০-৩৮০ জিএসএম কটন। ঢাকার রাজপথের জন্য তৈরি আপনার নিজস্ব স্বতন্ত্র স্টাইল।'
                : 'Oversized fits. Bold graphics. Your own identity. Engineered in Dhaka with heavyweight combed cotton and authentic urban drapes.'}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link to="/shop">
                <Button
                  variant="primary"
                  size="lg"
                  className="font-extrabold shadow-md hover:shadow-xl transition-all"
                  rightIcon={<ArrowRight className="w-5 h-5" />}
                >
                  {language === 'bn' ? 'কালেকশন দেখুন' : 'SHOP COLLECTION'}
                </Button>
              </Link>

              <Link to="/category/drop-shoulder">
                <Button
                  variant="outline"
                  size="lg"
                  className="font-bold border-[#172033]/20 hover:border-[#38BDF8] hover:text-[#0284C7]"
                >
                  {language === 'bn' ? 'ড্রপ শোল্ডার টি-শার্ট' : 'EXPLORE STYLES'}
                </Button>
              </Link>
            </div>

            {/* Quick Micro-stats */}
            <div className="pt-4 grid grid-cols-3 gap-4 border-t border-[#E2E8F0] max-w-lg">
              <div>
                <p className="text-xl sm:text-2xl font-black text-[#172033]">240-380</p>
                <p className="text-xs text-[#94A3B8] font-semibold">Heavyweight GSM</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-black text-[#FF8A32]">24-48h</p>
                <p className="text-xs text-[#94A3B8] font-semibold">Dhaka Fast Delivery</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-black text-[#38BDF8]">100%</p>
                <p className="text-xs text-[#94A3B8] font-semibold">Combed Cotton</p>
              </div>
            </div>
          </div>

          {/* Right Visual Composition */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              {/* Decorative background glow */}
              <div className="absolute -top-6 -right-6 w-64 h-64 bg-[#38BDF8]/20 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-6 -left-6 w-64 h-64 bg-[#FF8A32]/20 rounded-full blur-3xl pointer-events-none" />

              {/* Main Campaign Image Container with 22px radius */}
              <div className="relative rounded-[22px] overflow-hidden shadow-2xl border-4 border-white aspect-[4/5] bg-[#172033]">
                <img
                  src="https://images.unsplash.com/photo-1509631179647-0177331693ae?w=900&auto=format&fit=crop&q=80"
                  alt="ROCK'S Streetwear Campaign"
                  className="w-full h-full object-cover object-center filter contrast-105"
                />

                {/* Floating Campaign Badge */}
                <div className="absolute bottom-5 left-5 right-5 p-4 rounded-[16px] bg-white/95 backdrop-blur-md shadow-lg border border-white/40 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold text-[#FF8A32] uppercase tracking-wider block">
                      FEATURED FIT
                    </span>
                    <h3 className="text-xs sm:text-sm font-black text-[#172033]">
                      Cyber Kanji Drop Shoulder
                    </h3>
                  </div>
                  <span className="text-sm font-extrabold text-[#172033] bg-[#FFF0E3] px-2.5 py-1 rounded-[10px]">
                    ৳ ১,১৯০
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
