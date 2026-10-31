/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { ProductService } from '../services/productService';
import { Product } from '../types';
import { PageContainer } from '../components/layout/PageContainer';
import { ProductCard } from '../components/product/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Search, X } from 'lucide-react';

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const { language } = useStore();

  useEffect(() => {
    const q = searchParams.get('q') || '';
    setQuery(q);
    setLoading(true);

    const performSearch = async () => {
      const results = await ProductService.getProducts({
        search: q,
      });
      setProducts(results);
      setLoading(false);
    };

    performSearch();
  }, [searchParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams(query.trim() ? { q: query.trim() } : {});
  };

  return (
    <PageContainer>
      <div className="text-left mb-8 pb-6 border-b border-[#E2E8F0]">
        <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-1">
          SEARCH ARCHIVE
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#172033] uppercase">
          {language === 'bn' ? 'অনুসন্ধান ফলাফল' : 'SEARCH RESULTS'}
        </h1>
        {searchParams.get('q') && (
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            {language === 'bn' ? `"${searchParams.get('q')}" এর জন্য ${products.length}টি পণ্য পাওয়া গেছে` : `Found ${products.length} streetwear fits for "${searchParams.get('q')}"`}
          </p>
        )}
      </div>

      {/* Large Search Bar */}
      <div className="max-w-2xl mx-auto mb-10">
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="w-5 h-5 text-[#94A3B8] absolute left-4 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={language === 'bn' ? 'ড্রপ শোল্ডার, হুডি, সাইবার কাঞ্জি বা কার্গো খুঁজুন...' : 'Search tees, hoodies, cargo, baggy denim...'}
            className="w-full pl-12 pr-12 py-3 bg-white border border-[#E2E8F0] rounded-[16px] text-sm text-[#172033] focus:border-[#FF8A32] shadow-sm outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSearchParams({});
              }}
              className="absolute right-4 top-3.5 text-[#94A3B8] hover:text-[#172033]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {[...Array(4)].map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          title={language === 'bn' ? 'কোনো পণ্য খুঁজে পাওয়া যায়নি' : 'No matching streetwear found'}
          description={
            language === 'bn'
              ? 'অনুগ্রহ করে কি-ওয়ার্ড পরিবর্তন করে অথবা অন্য কোনো ক্যাটাগরি ব্রাউজ করে দেখুন।'
              : 'Try searching for "hoodie", "kanji", "baggy", or "drop".'
          }
          actionLabel={language === 'bn' ? 'সব পণ্য ব্রাউজ করুন' : 'Browse All Products'}
          onAction={() => window.location.href = '/shop'}
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </PageContainer>
  );
};
