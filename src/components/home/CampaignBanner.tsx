/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { Button } from '../ui/Button';
import { Sparkles, ArrowRight, Clock } from 'lucide-react';

export const CampaignBanner: React.FC = () => {
  const { language } = useStore();

  return (
    <section className="py-8 sm:py-12 bg-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-[22px] overflow-hidden bg-[#172033] text-white p-8 sm:p-12 lg:p-16 border border-white/10 shadow-2xl">
          {/* Background image overlay with uploaded campaign visual */}
          <div className="absolute inset-0 z-0">
            <img
              src="/assets/aistudio/Picsart_26-10-29_00-10-09-397_69d22304.jpg"
              alt="ROCK'S Official Streetwear Campaign"
              className="w-full h-full object-cover object-center opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#172033] via-[#172033]/90 to-[#172033]/60" />
          </div>

          {/* Content */}
          <div className="relative z-10 max-w-xl text-left space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF8A32]/20 border border-[#FF8A32]/40 text-[#FF8A32] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? "ROCK'S অফিসিয়াল ড্রপ" : "ROCK'S OFFICIAL DROP"}</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight uppercase">
              {language === 'bn' ? (
                <>
                  BUILT FOR THE BOLD <br />
                  <span className="text-[#38BDF8]">প্রিমিয়াম ওভারসাইজড কালেকশন</span>
                </>
              ) : (
                <>
                  BUILT FOR THE BOLD <br />
                  <span className="text-[#38BDF8]">PREMIUM OVERSIZED DROPS</span>
                </>
              )}
            </h2>

            <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {language === 'bn'
                ? "ROCK'S বাংলাদেশের নিজস্ব প্রিমিয়াম স্ট্রিটওয়্যার ফ্যাশন হাব। খাঁটি ওভারসাইজড ড্রপ শোল্ডার টি-শার্ট, হেভিওয়েট হুডি ও ব্যাগি ফিট।"
                : "Engineered by ROCK'S for youth who dare to stand out. Heavyweight combed cotton, relaxed silhouettes, and bold authentic artwork."}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/shop">
                <Button
                  variant="primary"
                  size="lg"
                  className="font-extrabold shadow-lg"
                  rightIcon={<ArrowRight className="w-5 h-5" />}
                >
                  {language === 'bn' ? 'কালেকশন দেখুন' : 'EXPLORE COLLECTION'}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
