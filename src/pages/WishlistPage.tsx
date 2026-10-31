/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { ProductService, SAMPLE_PRODUCTS } from '../services/productService';
import { Product } from '../types';
import { PageContainer } from '../components/layout/PageContainer';
import { ProductCard } from '../components/product/ProductCard';
import { EmptyState } from '../components/ui/EmptyState';
import { Heart } from 'lucide-react';

export const WishlistPage: React.FC = () => {
  const { wishlist, language } = useStore();
  const [favoriteProducts, setFavoriteProducts] = useState<Product[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    // Filter sample products that match wishlist IDs
    const matched = SAMPLE_PRODUCTS.filter((p) => wishlist.includes(p.id));
    setFavoriteProducts(matched);
  }, [wishlist]);

  return (
    <PageContainer>
      <div className="text-left mb-8 pb-6 border-b border-[#E2E8F0]">
        <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-1">
          FAVORITES
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#172033] uppercase">
          {language === 'bn' ? 'আপনার উইশলিস্ট' : 'SAVED WISHLIST'}
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-1">
          {language === 'bn'
            ? `আপনার সেভ করা পছন্দের ড্রপসমূহ (${wishlist.length}টি)`
            : `Your curated favorites ready to move into bag (${wishlist.length} items)`}
        </p>
      </div>

      {favoriteProducts.length === 0 ? (
        <EmptyState
          icon={<Heart className="w-10 h-10 text-[#FF8A32]" />}
          title={language === 'bn' ? 'আপনার উইশলিস্টে কোনো পণ্য নেই' : 'Your wishlist is empty'}
          description={
            language === 'bn'
              ? 'পছন্দের ড্রপ শোল্ডার টি-শার্ট বা হুডি ব্রাউজ করে হার্ট আইকনে ক্লিক করে সেভ করুন।'
              : 'Save products you love while exploring our streetwear catalog.'
          }
          actionLabel={language === 'bn' ? 'কালেকশন দেখুন' : 'Explore Streetwear'}
          onAction={() => navigate('/shop')}
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {favoriteProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </PageContainer>
  );
};
