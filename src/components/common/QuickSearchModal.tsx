/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { Modal } from '../ui/Modal';
import { ProductService, SAMPLE_PRODUCTS } from '../../services/productService';
import { Product } from '../../types';
import { formatPrice } from '../../utils/formatters';
import { Search, ArrowRight, Tag, X } from 'lucide-react';

export const QuickSearchModal: React.FC = () => {
  const { isSearchOpen, setIsSearchOpen, language } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!query.trim()) {
      setResults(SAMPLE_PRODUCTS.slice(0, 4));
      return;
    }
    const q = query.toLowerCase().trim();
    const matched = SAMPLE_PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.nameBn && p.nameBn.includes(q)) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        p.categoryName.toLowerCase().includes(q)
    );
    setResults(matched);
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setIsSearchOpen(false);
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleSelectProduct = (slug: string) => {
    setIsSearchOpen(false);
    navigate(`/product/${slug}`);
  };

  const popularTags = ['Drop Shoulder', 'Hoodie', 'Cargo', 'Anime', 'Oversized', 'Heavyweight 380 GSM'];

  return (
    <Modal
      isOpen={isSearchOpen}
      onClose={() => setIsSearchOpen(false)}
      maxWidth="lg"
    >
      <div className="space-y-5 pt-1">
        {/* Search input form */}
        <form onSubmit={handleSubmit} className="relative">
          <Search className="w-5 h-5 text-[#94A3B8] absolute left-4 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={language === 'bn' ? 'ড্রপ শোল্ডার, হুডি বা কার্গো খুঁজুন...' : 'Search tees, hoodies, baggy pants, SKU...'}
            autoFocus
            className="w-full pl-12 pr-10 py-3 rounded-[14px] bg-[#F8FAFC] border border-[#E2E8F0] focus:border-[#FF8A32] text-sm text-[#172033] outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3.5 top-3.5 text-[#94A3B8] hover:text-[#172033]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>

        {/* Popular searches tags */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold text-[#94A3B8] uppercase">
            {language === 'bn' ? 'জনপ্রিয়:' : 'Trending:'}
          </span>
          {popularTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                setQuery(tag);
              }}
              className="text-xs px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#172033] hover:bg-[#FFF0E3] hover:text-[#FF8A32] transition-colors"
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Live results list */}
        <div className="space-y-2 max-h-[360px] overflow-y-auto">
          <div className="flex items-center justify-between text-xs text-[#94A3B8] px-1 font-semibold uppercase">
            <span>
              {query
                ? language === 'bn' ? `ফলাফল (${results.length})` : `Matches (${results.length})`
                : language === 'bn' ? 'শীর্ষ রিকমেন্ডেশন' : 'Top Picks'}
            </span>
          </div>

          {results.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#64748B]">
              {language === 'bn'
                ? 'দুঃখিত, এই কি-ওয়ার্ড দিয়ে কোনো পণ্য পাওয়া যায়নি।'
                : 'No products matched your search. Try "hoodie", "kanji" or "cargo".'}
            </div>
          ) : (
            results.map((product, index) => {
              const primaryImg = product.images[0]?.url;
              return (
                <div
                  key={product.id || product.slug || `search-prod-${index}`}
                  onClick={() => handleSelectProduct(product.slug)}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-[14px] hover:bg-[#F8FAFC] cursor-pointer transition-colors border border-transparent hover:border-[#E2E8F0]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={primaryImg}
                      alt={product.name}
                      className="w-12 h-14 rounded-[10px] object-cover bg-[#F1F5F9] shrink-0"
                    />
                    <div className="text-left min-w-0">
                      <p className="text-xs font-bold text-[#172033] truncate">
                        {language === 'bn' && product.nameBn ? product.nameBn : product.name}
                      </p>
                      <p className="text-[11px] text-[#94A3B8] uppercase">
                        {product.categoryName} • SKU: {product.sku}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-extrabold text-sm text-[#FF8A32]">
                      {formatPrice(product.price, language)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {query && (
          <div className="pt-2 border-t border-[#E2E8F0]">
            <button
              onClick={handleSubmit}
              className="w-full py-2.5 rounded-[12px] bg-[#172033] text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#FF8A32] transition-colors"
            >
              <span>{language === 'bn' ? 'সকল ফলাফল বিস্তারিত দেখুন' : 'View full search results page'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
};
