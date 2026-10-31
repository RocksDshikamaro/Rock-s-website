/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { SectionHeading } from '../ui/SectionHeading';
import { ArrowUpRight } from 'lucide-react';

export const CategoryGrid: React.FC = () => {
  const { language } = useStore();

  const categories = [
    {
      id: 'drop-shoulder',
      title: 'Drop Shoulder T-Shirts',
      titleBn: 'ড্রপ শোল্ডার টি-শার্ট',
      desc: '240 GSM heavy combed cotton in boxy relaxed drape.',
      descBn: '২৪০ জিএসএম হেভিওয়েট কটন ও প্রশস্ত কাধের খাঁটি ড্রপ ফিট।',
      slug: 'drop-shoulder',
      itemCount: '8 Designs',
      itemCountBn: '৮টি ডিজাইন',
      imageUrl: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&auto=format&fit=crop&q=80',
    },
    {
      id: 'hoodies',
      title: 'Hoodies & Sweatshirts',
      titleBn: 'হুডি ও সোয়েটশার্ট',
      desc: '380+ GSM ultra-soft French Terry fleece with architectural double hoods.',
      descBn: '৩৮০+ জিএসএম ফ্রেঞ্চ টেরি ফ্লিচ ও ডাবল লেইয়ার্ড হুড।',
      slug: 'hoodies',
      itemCount: '6 Drops',
      itemCountBn: '৬টি ড্রপ',
      imageUrl: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80',
    },
    {
      id: 'baggy-pants',
      title: 'Baggy & Cargo Pants',
      titleBn: 'ব্যাগি ও কার্গো প্যান্ট',
      desc: 'Utility 3D pocket cargo pants and skater wide-leg denims.',
      descBn: 'মাল্টি-পকেট ইউটিলিটি কার্গো ও ওয়াইড-লেগ ডেনিম।',
      slug: 'baggy-pants',
      itemCount: '6 Silhouettes',
      itemCountBn: '৬টি ভ্যারিয়েন্ট',
      imageUrl: 'https://images.unsplash.com/photo-1517445312882-bc9910d016b7?w=800&auto=format&fit=crop&q=80',
    },
    {
      id: 'plus-oversized',
      title: 'Big Fits & Oversized (2X - 10X)',
      titleBn: 'ওভারসাইজড প্লাস ফিট (২X - ১০X)',
      desc: 'Specialized 2X to 10X streetwear drops with reinforced seams & heavyweight drape.',
      descBn: '২X থেকে ১০X পর্যন্ত বিশেষ ওভারসাইজড কটন ও আরামদায়ক বক্সি স্ট্রিট ড্রপ।',
      slug: 'plus-oversized',
      itemCount: '2X to 10X',
      itemCountBn: '২X থেকে ১০X',
      imageUrl: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80',
    },
  ];

  return (
    <section id="categories" className="py-12 sm:py-16 bg-[#F8FAFC]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge={language === 'bn' ? 'ক্যাটাগরি' : 'ESSENTIALS'}
          title={language === 'bn' ? 'ক্যাটাগরি অনুযায়ী শপ করুন' : 'SHOP BY CATEGORY'}
          subtitle={
            language === 'bn'
              ? 'আমাদের বিশেষ আর্কিটেকচারাল স্ট্রিটওয়্যার ও প্লাস সাইজ ক্যাটাগরি ব্রাউজ করুন।'
              : 'Engineered silhouettes designed for everyday urban movement from standard to 10X.'
          }
          viewAllLink="/shop"
          viewAllText={language === 'bn' ? 'সব পণ্য দেখুন' : 'Explore All'}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group relative bg-white rounded-[18px] p-4 border border-[#E2E8F0] hover:border-[#FF8A32]/40 transition-all duration-300 hover:shadow-xl flex flex-col justify-between"
            >
              {/* Category Image with 16px radius */}
              <div className="relative aspect-[4/5] rounded-[16px] overflow-hidden bg-[#172033] mb-4">
                <img
                  src={cat.imageUrl}
                  alt={cat.title}
                  loading="lazy"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 filter contrast-105"
                />

                {/* Subtle gradient overlay at bottom */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />

                {/* Badge item count */}
                <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-extrabold text-[#172033]">
                  {language === 'bn' ? cat.itemCountBn : cat.itemCount}
                </div>

                {/* Arrow CTA circle */}
                <div className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-[#FF8A32] text-white flex items-center justify-center transform group-hover:scale-110 transition-transform shadow-md">
                  <ArrowUpRight className="w-5 h-5" />
                </div>
              </div>

              {/* Title & Description */}
              <div className="text-left space-y-1">
                <h3 className="text-lg sm:text-xl font-extrabold text-[#172033] group-hover:text-[#FF8A32] transition-colors">
                  {language === 'bn' ? cat.titleBn : cat.title}
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed line-clamp-2">
                  {language === 'bn' ? cat.descBn : cat.desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};
