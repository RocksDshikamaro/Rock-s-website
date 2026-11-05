/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { ProductService } from '../../services/productService';
import { Category } from '../../types';
import { SectionHeading } from '../ui/SectionHeading';
import { ArrowUpRight, Layers } from 'lucide-react';

export const CategoryGrid: React.FC = () => {
  const { language } = useStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let isMounted = true;
    ProductService.getHomeCategories()
      .then((list) => {
        if (isMounted) {
          setCategories(
            list.filter(
              (cat) =>
                cat.active !== false &&
                cat.showOnHomePage !== false &&
                ((cat.activeProductCount ?? cat.itemCount ?? 0) > 0 || cat.showWhenEmpty === true)
            )
          );
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (!loading && categories.length === 0) {
    return null;
  }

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

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={`cat-skeleton-${i}`}
                className="bg-white rounded-[18px] p-4 border border-[#E2E8F0] flex flex-col justify-between animate-pulse"
              >
                <div className="aspect-[4/5] rounded-[16px] bg-[#E2E8F0] mb-4" />
                <div className="space-y-2">
                  <div className="h-5 w-2/3 bg-[#E2E8F0] rounded" />
                  <div className="h-3.5 w-full bg-[#F1F5F9] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((cat) => {
              const imgUrl = (cat.resolvedImageUrl || cat.imageUrl || cat.firstProductImageUrl || '').trim();
              const showImage = Boolean(imgUrl && !failedImages[cat.id]);
              const titleText = language === 'bn' && cat.nameBn ? cat.nameBn : cat.name;
              const descText =
                language === 'bn' && cat.descriptionBn ? cat.descriptionBn : cat.description;
              const badgeText =
                language === 'bn'
                  ? cat.badgeTextBn !== undefined
                    ? cat.badgeTextBn
                    : cat.badgeTextEn
                  : cat.badgeTextEn !== undefined
                  ? cat.badgeTextEn
                  : cat.badgeTextBn;

              return (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  className="group relative bg-white rounded-[18px] p-4 border border-[#E2E8F0] hover:border-[#FF8A32]/40 transition-all duration-300 hover:shadow-xl flex flex-col justify-between"
                >
                  {/* Category Image with fixed 4/5 aspect ratio so layout never jumps */}
                  <div className="relative aspect-[4/5] rounded-[16px] overflow-hidden bg-[#172033] mb-4">
                    {showImage ? (
                      <img
                        src={imgUrl}
                        alt={titleText}
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [cat.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 filter contrast-105"
                      />
                    ) : (
                      /* Neutral architectural placeholder — never a stock photo */
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#172033] via-[#1E293B] to-[#0F172A] text-white/75 select-none">
                        <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mb-3 text-[#FF8A32]">
                          <Layers className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-extrabold uppercase tracking-wider text-white/90 line-clamp-2">
                          {titleText}
                        </span>
                      </div>
                    )}

                    {/* Subtle gradient overlay at bottom */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80 pointer-events-none" />

                    {/* Real product count or custom badge (hidden if set to "none" -> null) */}
                    {badgeText && (
                      <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-extrabold text-[#172033]">
                        {badgeText}
                      </div>
                    )}

                    {/* Arrow CTA circle */}
                    <div className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-[#FF8A32] text-white flex items-center justify-center transform group-hover:scale-110 transition-transform shadow-md">
                      <ArrowUpRight className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="text-left space-y-1">
                    <h3 className="text-lg sm:text-xl font-extrabold text-[#172033] group-hover:text-[#FF8A32] transition-colors">
                      {titleText}
                    </h3>
                    {descText && (
                      <p className="text-xs text-[#64748B] leading-relaxed line-clamp-2">
                        {descText}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
