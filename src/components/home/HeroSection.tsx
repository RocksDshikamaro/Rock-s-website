/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { Button } from '../ui/Button';
import { Flame, ImageIcon } from 'lucide-react';
import { ResolvedHomepageData } from '../../server/db/types';
import { formatPrice } from '../../utils/formatters';

const DEFAULT_HERO_DATA: ResolvedHomepageData = {
  featuredCard: {
    source: 'product',
    name: "ROCK'S Streetwear Drops",
    nameBn: 'রকস স্ট্রিটওয়্যার ড্রপস',
    priceText: '৳ ১,২৯০',
    imageUrl: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=900&auto=format&fit=crop&q=80',
    link: '/shop',
    labelEn: 'FEATURED FIT',
    labelBn: 'ফিচার্ড ফিট',
  },
  heroStats: [
    {
      id: 'stat-1',
      value: '240-380',
      valueBn: '২৪০-৩৮০',
      label: 'Heavyweight GSM',
      labelBn: 'হেভিওয়েট জিএসএম',
      enabled: true,
    },
    {
      id: 'stat-2',
      value: '24-48h',
      valueBn: '২৪-৪৮ ঘণ্টা',
      label: 'Dhaka Fast Delivery',
      labelBn: 'দ্রুত ঢাকা ডেলিভারি',
      enabled: true,
    },
    {
      id: 'stat-3',
      value: '100%',
      valueBn: '১০০%',
      label: 'Combed Cotton',
      labelBn: 'কম্বড কটন',
      enabled: true,
    },
  ],
  announcement: {
    enabled: true,
    textEn: "🔥 NEW STREET DROP LIVE! EXPLORE ROCK'S EXCLUSIVE STREETWEAR COLLECTION",
    textBn: "🔥 নতুন ড্রপ লাইভ! ROCK'S এর এক্সক্লুসিভ স্ট্রিটওয়্যার কালেকশন এখন শপে",
  },
  heroContent: {
    badgeEn: 'NEW COLLECTION',
    badgeBn: 'নতুন কালেকশন ড্রপ ২০২৬',
    headingLine1En: 'OWN YOUR',
    headingLine1Bn: 'তৈরি করো তোমার',
    headingHighlightEn: 'STREET STYLE.',
    headingHighlightBn: 'অনন্য স্টাইল',
    subtitleEn:
      'Oversized fits. Bold graphics. Your own identity. Engineered in Dhaka with heavyweight combed cotton and authentic urban drapes.',
    subtitleBn:
      'খাঁটি ওভারসাইজড সিলুয়েট, ড্রপ শোল্ডার কাট এবং প্রিমিয়াম ২৪০-৩৮০ জিএসএম কটন। ঢাকার রাজপথের জন্য তৈরি আপনার নিজস্ব স্বতন্ত্র স্টাইল।',
    primaryBtnTextEn: 'SHOP COLLECTION',
    primaryBtnTextBn: 'কালেকশন দেখুন',
    primaryBtnLink: '/shop',
    secondaryBtnTextEn: 'EXPLORE STYLES',
    secondaryBtnTextBn: 'ড্রপ শোল্ডার টি-শার্ট',
    secondaryBtnLink: '/category/drop-shoulder',
  },
  settings: {
    featuredCardSource: 'product',
    featuredLabelEn: 'FEATURED FIT',
    featuredLabelBn: 'ফিচার্ড ফিট',
    heroStats: [],
    announcementEnabled: true,
    announcementTextEn: '',
    announcementTextBn: '',
  },
};

export const HeroSection: React.FC = () => {
  const { language } = useStore();
  const navigate = useNavigate();
  const [heroData, setHeroData] = useState<ResolvedHomepageData>(DEFAULT_HERO_DATA);
  const [imageError, setImageError] = useState<boolean>(false);
  const primaryBtnLinkRef = useRef<string>(DEFAULT_HERO_DATA.heroContent.primaryBtnLink || '/shop');

  useEffect(() => {
    let isMounted = true;
    const fetchHomepage = async () => {
      try {
        const res = await fetch('/api/settings/homepage');
        if (!res.ok) return;
        const data = await res.json();
        if (data.success && data.homepage && isMounted) {
          setHeroData(data.homepage);
          setImageError(false);
        }
      } catch {
        // Safe fallback maintains default visual layout without crashing
      }
    };
    fetchHomepage();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    primaryBtnLinkRef.current = heroData.heroContent.primaryBtnLink || '/shop';
  }, [heroData.heroContent.primaryBtnLink]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin && event.origin !== window.location.origin) return;
      if (
        event.data &&
        typeof event.data === 'object' &&
        event.data.type === 'venom-click' &&
        event.data.action === 'shop'
      ) {
        navigate(primaryBtnLinkRef.current || '/shop');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [navigate]);

  const isBn = language === 'bn';
  const card = heroData.featuredCard;

  const cardTitle = isBn ? card.nameBn || card.name : card.name;
  const cardLabel = isBn ? card.labelBn || 'ফিচার্ড ফিট' : card.labelEn || 'FEATURED FIT';
  const cardPrice =
    card.price !== undefined
      ? formatPrice(card.price, language)
      : card.priceText || '৳ ১,২৯০';

  const badgeText = isBn
    ? heroData.heroContent.badgeBn || heroData.heroContent.badgeEn
    : heroData.heroContent.badgeEn;

  const headingLine1 = isBn
    ? heroData.heroContent.headingLine1Bn || heroData.heroContent.headingLine1En
    : heroData.heroContent.headingLine1En;

  const headingHighlight = isBn
    ? heroData.heroContent.headingHighlightBn || heroData.heroContent.headingHighlightEn
    : heroData.heroContent.headingHighlightEn;

  const subtitleText = isBn
    ? heroData.heroContent.subtitleBn || heroData.heroContent.subtitleEn
    : heroData.heroContent.subtitleEn;

  const primaryBtnText = isBn
    ? heroData.heroContent.primaryBtnTextBn || heroData.heroContent.primaryBtnTextEn
    : heroData.heroContent.primaryBtnTextEn;

  const secondaryBtnText = isBn
    ? heroData.heroContent.secondaryBtnTextBn || heroData.heroContent.secondaryBtnTextEn
    : heroData.heroContent.secondaryBtnTextEn;

  const visibleStats = (heroData.heroStats || []).filter((s) => s && s.enabled !== false);

  return (
    <section className="relative overflow-hidden pt-6 pb-12 sm:pb-16 lg:py-20 bg-gradient-to-b from-[#FFF0E3]/40 via-white to-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Content */}
          <div className="lg:col-span-7 text-left space-y-6 sm:space-y-7">
            {/* Small Label Pill */}
            {badgeText && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF0E3] text-[#FF8A32] border border-[#FF8A32]/30 text-xs font-extrabold uppercase tracking-widest shadow-xs">
                <Flame className="w-4 h-4 fill-current animate-bounce" />
                <span>{badgeText}</span>
              </div>
            )}

            {/* Editorial Streetwear Headline */}
            <div className="space-y-1">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#172033] tracking-tighter leading-[1.05] uppercase">
                {headingLine1} <br />
                <span className="text-[#FF8A32] underline decoration-[#38BDF8] decoration-4 underline-offset-8">
                  {headingHighlight}
                </span>
              </h1>
            </div>

            {/* Supporting Text */}
            <p className="text-base sm:text-lg text-[#64748B] max-w-xl font-medium leading-relaxed">
              {subtitleText}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <div className="w-full max-w-[340px] -my-6 sm:-my-7">
                <iframe
                  src="/rock-button.html?label=Shop%20Collection&action=shop"
                  title={primaryBtnText || 'Shop Collection'}
                  scrolling="no"
                  className="w-full h-[180px] sm:h-[200px] border-0 block mix-blend-multiply overflow-hidden"
                />
              </div>

              <Link
                to={heroData.heroContent.secondaryBtnLink || '/category/drop-shoulder'}
                className="relative z-10"
              >
                <Button
                  variant="outline"
                  size="lg"
                  className="font-bold border-[#172033]/20 hover:border-[#38BDF8] hover:text-[#0284C7]"
                >
                  {secondaryBtnText}
                </Button>
              </Link>
            </div>

            {/* Quick Micro-stats (dynamic from API, can be changed or hidden) */}
            {visibleStats.length > 0 && (
              <div
                className={`pt-4 grid gap-4 border-t border-[#E2E8F0] max-w-lg ${
                  visibleStats.length === 1
                    ? 'grid-cols-1'
                    : visibleStats.length === 2
                    ? 'grid-cols-2'
                    : 'grid-cols-3'
                }`}
              >
                {visibleStats.map((stat, i) => {
                  const statColor =
                    i === 0
                      ? 'text-[#172033]'
                      : i === 1
                      ? 'text-[#FF8A32]'
                      : 'text-[#38BDF8]';

                  return (
                    <div key={stat.id || i}>
                      <p className={`text-xl sm:text-2xl font-black ${statColor}`}>
                        {isBn ? stat.valueBn || stat.value : stat.value}
                      </p>
                      <p className="text-xs text-[#94A3B8] font-semibold">
                        {isBn ? stat.labelBn || stat.label : stat.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Visual Composition: Dynamic Featured Hero Card */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              {/* Decorative background glow */}
              <div className="absolute -top-6 -right-6 w-64 h-64 bg-[#38BDF8]/20 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-6 -left-6 w-64 h-64 bg-[#FF8A32]/20 rounded-full blur-3xl pointer-events-none" />

              {/* Main Campaign Image Container with 22px radius */}
              <Link
                to={card.link || '/shop'}
                aria-label={`View ${cardTitle}`}
                className="group block relative rounded-[22px] overflow-hidden shadow-2xl border-4 border-white aspect-[4/5] bg-[#172033] transition-transform duration-300 hover:scale-[1.01]"
              >
                {card.imageUrl && !imageError ? (
                  <img
                    src={card.imageUrl}
                    alt={cardTitle}
                    onError={() => setImageError(true)}
                    className="w-full h-full object-cover object-center filter contrast-105 group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#111827] text-white">
                    <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mb-3">
                      <ImageIcon className="w-8 h-8 text-[#FF8A32]" />
                    </div>
                    <span className="text-xs font-black text-[#FF8A32] uppercase tracking-wider mb-1">
                      ROCK'S Streetwear
                    </span>
                    <p className="text-sm font-bold text-white max-w-xs">{cardTitle}</p>
                  </div>
                )}

                {/* Floating Campaign Badge */}
                <div className="absolute bottom-5 left-5 right-5 p-4 rounded-[16px] bg-white/95 backdrop-blur-md shadow-lg border border-white/40 flex items-center justify-between gap-3 group-hover:bg-white transition-colors">
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-extrabold text-[#FF8A32] uppercase tracking-wider block">
                      {cardLabel}
                    </span>
                    <h3 className="text-xs sm:text-sm font-black text-[#172033] truncate">
                      {cardTitle}
                    </h3>
                  </div>
                  <span className="text-sm font-extrabold text-[#172033] bg-[#FFF0E3] px-2.5 py-1 rounded-[10px] shrink-0">
                    {cardPrice}
                  </span>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
