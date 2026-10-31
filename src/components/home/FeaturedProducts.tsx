/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductService } from '../../services/productService';
import { Product } from '../../types';
import { ProductCard } from '../product/ProductCard';
import { SectionHeading } from '../ui/SectionHeading';
import { ProductCardSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';

export const FeaturedProducts: React.FC = () => {
  const { language } = useStore();
  const [activeTab, setActiveTab] = useState<'new' | 'bestseller' | 'sale'>('new');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const fetchItems = async () => {
      let filterParams: any = {};
      if (activeTab === 'new') filterParams.isNewArrival = true;
      if (activeTab === 'bestseller') filterParams.isBestSeller = true;
      if (activeTab === 'sale') filterParams.isSale = true;

      let items = await ProductService.getProducts(filterParams);
      if (items.length === 0) {
        items = await ProductService.getProducts();
      }
      if (isMounted) {
        setProducts(items.slice(0, 8));
        setLoading(false);
      }
    };

    fetchItems();
    return () => {
      isMounted = false;
    };
  }, [activeTab]);

  const tabs = [
    { key: 'new', label: 'New Arrivals', labelBn: 'নতুন ড্রপ' },
    { key: 'bestseller', label: 'Best Sellers', labelBn: 'বেস্ট সেলার' },
    { key: 'sale', label: 'Limited Sale', labelBn: 'বিশেষ ছাড়' },
  ];

  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header with Tab switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full mb-2">
              ROCK'S CURATED
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-[#172033] uppercase">
              {language === 'bn' ? 'স্ট্রিটওয়্যার সিলেকশন' : 'FEATURED STREETWEAR'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#64748B]">
              {language === 'bn'
                ? 'ঢাকায় প্রস্তুতকৃত অরিজিনাল প্রিমিয়াম ওভারসাইজড পোশাক।'
                : 'Handpicked oversized drops, graphic tees, and winter French Terry hoodies.'}
            </p>
          </div>

          {/* Interactive filter pills */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-[14px] bg-[#F1F5F9] self-start md:self-end max-w-full">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as any)}
                  className={`px-3.5 py-1.5 rounded-[10px] text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-white text-[#172033] shadow-xs ring-1 ring-black/5'
                      : 'text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  {language === 'bn' ? tab.labelBn : tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[...Array(4)].map((_, i) => (
              <ProductCardSkeleton key={`featured-skeleton-${i}`} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            title={language === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি' : 'No products found'}
            description={
              language === 'bn'
                ? 'বর্তমানে এই সেকশনে কোনো পণ্য উপলব্ধ নেই।'
                : 'Check back soon for upcoming limited drops.'
            }
          />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((product, index) => (
              <ProductCard
                key={product.id || product.slug || `featured-prod-${index}`}
                product={product}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
