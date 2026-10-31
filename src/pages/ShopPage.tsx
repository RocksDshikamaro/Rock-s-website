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
import { ProductFilters, FilterState } from '../components/shop/ProductFilters';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Drawer } from '../components/ui/Drawer';
import { SlidersHorizontal, ArrowUpDown, X, Search } from 'lucide-react';

export const ShopPage: React.FC = () => {
  const { language } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  // Extract initial filters from search params
  const categoryParam = searchParams.get('category') || 'all';
  const filterParam = searchParams.get('filter');

  const [filters, setFilters] = useState<FilterState>({
    category: categoryParam,
    size: searchParams.get('size') || '',
    color: searchParams.get('color') || '',
    minPrice: 0,
    maxPrice: 3500,
    isSale: filterParam === 'sale',
    isNewArrival: filterParam === 'new',
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<'newest' | 'price-asc' | 'price-desc' | 'name' | 'best-selling' | 'discount'>('newest');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Sync category param from URL if changed
  useEffect(() => {
    const cat = searchParams.get('category');
    if (cat && cat !== filters.category) {
      setFilters((prev) => ({ ...prev, category: cat }));
    }
    const filt = searchParams.get('filter');
    if (filt === 'sale' && !filters.isSale) {
      setFilters((prev) => ({ ...prev, isSale: true }));
    }
  }, [searchParams]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const loadProducts = async () => {
      const items = await ProductService.getProducts({
        category: filters.category,
        search: searchQuery,
        size: filters.size || undefined,
        color: filters.color || undefined,
        maxPrice: filters.maxPrice,
        isSale: filters.isSale || undefined,
        isNewArrival: filters.isNewArrival || undefined,
        sort: sortOption,
      });

      if (isMounted) {
        setProducts(items);
        setLoading(false);
      }
    };

    loadProducts();
    return () => {
      isMounted = false;
    };
  }, [filters, searchQuery, sortOption]);

  const handleResetFilters = () => {
    setFilters({
      category: 'all',
      size: '',
      color: '',
      minPrice: 0,
      maxPrice: 3500,
      isSale: false,
      isNewArrival: false,
    });
    setSearchQuery('');
    setSearchParams({});
  };

  const activeFilterCount =
    (filters.category !== 'all' ? 1 : 0) +
    (filters.size ? 1 : 0) +
    (filters.color ? 1 : 0) +
    (filters.isSale ? 1 : 0) +
    (filters.isNewArrival ? 1 : 0) +
    (filters.maxPrice < 3500 ? 1 : 0);

  return (
    <PageContainer>
      {/* Page Header */}
      <div className="text-left mb-8 pb-6 border-b border-[#E2E8F0]">
        <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-2">
          FULL ARCHIVE
        </span>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#172033] tracking-tight uppercase">
          {language === 'bn' ? 'সকল স্ট্রিটওয়্যার কালেকশন' : 'SHOP ALL STREETWEAR'}
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-1.5 max-w-xl">
          {language === 'bn'
            ? 'খাঁটি ওভারসাইজড কাট, ড্রপ শোল্ডার টি-শার্ট, এবং ঢাকার প্রিমিয়াম হেভি কটন কালেকশন।'
            : 'Explore all oversized silhouettes, anime drops, heavyweight French Terry fleeces, and baggy denims.'}
        </p>
      </div>

      {/* Control Bar: Search, Mobile Filter Toggle, Sort, Product Count */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
        {/* Search inside shop */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={language === 'bn' ? 'পণ্যের নাম বা SKU দিয়ে খুঁজুন...' : 'Filter by name or SKU...'}
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-white border border-[#E2E8F0] rounded-[14px] outline-none focus:border-[#FF8A32] h-10"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-3 text-[#94A3B8] hover:text-[#172033]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          {/* Mobile Filter Button */}
          <button
            onClick={() => setIsMobileFilterOpen(true)}
            className="lg:hidden flex items-center gap-2 px-4 py-2 rounded-[14px] border border-[#E2E8F0] bg-white text-xs font-bold text-[#172033] hover:border-[#FF8A32] h-10"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#FF8A32]" />
            <span>{language === 'bn' ? 'ফিল্টার' : 'Filters'}</span>
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-[#FF8A32] text-white text-[10px] flex items-center justify-center font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Sort Dropdown with 14px radius */}
          <div className="relative flex items-center">
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as any)}
              className="appearance-none bg-white border border-[#E2E8F0] text-xs font-bold text-[#172033] rounded-[14px] pl-3.5 pr-8 py-2 h-10 outline-none focus:border-[#FF8A32] cursor-pointer"
            >
              <option value="newest">{language === 'bn' ? 'সাজান: নতুন ড্রপ' : 'Sort: Newest'}</option>
              <option value="price-asc">{language === 'bn' ? 'মূল্য: কম থেকে বেশি' : 'Price: Low to High'}</option>
              <option value="price-desc">{language === 'bn' ? 'মূল্য: বেশি থেকে কম' : 'Price: High to Low'}</option>
              <option value="best-selling">{language === 'bn' ? 'জনপ্রিয়তা' : 'Best Selling'}</option>
              <option value="discount">{language === 'bn' ? 'সর্বোচ্চ ছাড়' : 'Highest Discount'}</option>
              <option value="name">{language === 'bn' ? 'নামানুসারে' : 'Name: A-Z'}</option>
            </select>
            <ArrowUpDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-3 pointer-events-none" />
          </div>

          {/* Count */}
          <span className="hidden md:inline-block text-xs font-bold text-[#94A3B8] shrink-0">
            {language === 'bn' ? `${products.length}টি পণ্য পাওয়া গেছে` : `${products.length} Products`}
          </span>
        </div>
      </div>

      {/* Active Filter Pills Bar */}
      {activeFilterCount > 0 && (
        <div className="flex items-center gap-2 flex-wrap mb-6 text-xs text-[#172033]">
          <span className="text-[#94A3B8] font-bold uppercase text-[10px]">
            {language === 'bn' ? 'সক্রিয় ফিল্টার:' : 'Active:'}
          </span>
          {filters.category !== 'all' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF0E3] text-[#FF8A32] font-bold">
              <span>{filters.category}</span>
              <button onClick={() => setFilters({ ...filters, category: 'all' })}>
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.size && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F2FE] text-[#0284C7] font-bold">
              <span>Size: {filters.size}</span>
              <button onClick={() => setFilters({ ...filters, size: '' })}>
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.color && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F1F5F9] text-[#172033] font-bold">
              <span>Color: {filters.color}</span>
              <button onClick={() => setFilters({ ...filters, color: '' })}>
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.isSale && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEE2E2] text-[#DC2626] font-bold">
              <span>Sale</span>
              <button onClick={() => setFilters({ ...filters, isSale: false })}>
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.isNewArrival && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF0E3] text-[#FF8A32] font-bold">
              <span>New</span>
              <button onClick={() => setFilters({ ...filters, isNewArrival: false })}>
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          <button
            onClick={handleResetFilters}
            className="text-xs text-[#DC2626] hover:underline font-bold ml-1"
          >
            {language === 'bn' ? 'সব মুছুন' : 'Clear All'}
          </button>
        </div>
      )}

      {/* Main Layout: Sidebar Filters + Products Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-1">
          <ProductFilters
            filters={filters}
            onChange={setFilters}
            onReset={handleResetFilters}
          />
        </aside>

        {/* Product Cards Grid */}
        <main className="lg:col-span-3">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {[...Array(6)].map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              title={language === 'bn' ? 'কোনো পণ্য খুঁজে পাওয়া যায়নি' : 'No matching streetwear found'}
              description={
                language === 'bn'
                  ? 'অন্য কোনো সাইজ, কালার অথবা ক্যাটাগরি ফিল্টার করে পুনরায় চেষ্টা করুন।'
                  : 'Try adjusting your filters or search keywords to find other premium fits.'
              }
              actionLabel={language === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
              onAction={handleResetFilters}
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {products.map((product, index) => (
                <ProductCard key={product.id || product.slug || `shop-prod-${index}`} product={product} />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Mobile Filters Drawer */}
      <Drawer
        isOpen={isMobileFilterOpen}
        onClose={() => setIsMobileFilterOpen(false)}
        title={language === 'bn' ? 'ফিল্টারসমূহ' : 'Product Filters'}
        width="sm"
        footer={
          <button
            onClick={() => setIsMobileFilterOpen(false)}
            className="w-full py-3 rounded-[14px] bg-[#FF8A32] text-white font-bold text-sm"
          >
            {language === 'bn' ? `পণ্য দেখুন (${products.length})` : `Show ${products.length} Products`}
          </button>
        }
      >
        <ProductFilters
          filters={filters}
          onChange={setFilters}
          onReset={handleResetFilters}
          isMobileDrawer={true}
        />
      </Drawer>
    </PageContainer>
  );
};
