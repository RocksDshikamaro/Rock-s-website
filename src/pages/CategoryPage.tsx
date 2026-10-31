/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { ProductService } from '../services/productService';
import { Product, Category } from '../types';
import { PageContainer } from '../components/layout/PageContainer';
import { ProductCard } from '../components/product/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { ChevronRight, ArrowUpDown, Ruler } from 'lucide-react';

export const CategoryPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { language, setSizeGuideCategory } = useStore();
  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortOption, setSortOption] = useState<'newest' | 'price-asc' | 'price-desc'>('newest');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const loadCategoryData = async () => {
      if (!slug) return;
      const cat = await ProductService.getCategoryBySlug(slug);
      const items = await ProductService.getProducts({
        category: slug,
        sort: sortOption,
      });

      if (isMounted) {
        setCategory(cat);
        setProducts(items);
        setLoading(false);
      }
    };

    loadCategoryData();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    return () => {
      isMounted = false;
    };
  }, [slug, sortOption]);

  return (
    <PageContainer>
      {/* Breadcrumbs */}
      <nav className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#94A3B8] mb-6">
        <Link to="/" className="hover:text-[#FF8A32]">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <Link to="/shop" className="hover:text-[#FF8A32]">Shop</Link>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <span className="text-[#172033] break-words">
          {language === 'bn' && category?.nameBn ? category.nameBn : category?.name || slug}
        </span>
      </nav>

      {/* Category Hero Header */}
      <div className="relative rounded-[22px] overflow-hidden bg-[#172033] text-white p-6 sm:p-10 mb-10 border border-white/10 shadow-lg">
        {category?.imageUrl && (
          <div className="absolute inset-0 z-0 opacity-25">
            <img
              src={category.imageUrl}
              alt={category.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#172033] via-[#172033]/80 to-transparent" />
          </div>
        )}

        <div className="relative z-10 max-w-2xl text-left space-y-3">
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FF8A32]/20 px-3 py-1 rounded-full">
            CATEGORY ARCHIVE
          </span>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
            {language === 'bn' && category?.nameBn ? category.nameBn : category?.name || slug}
          </h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
            {language === 'bn' && category?.descriptionBn ? category.descriptionBn : category?.description}
          </p>

          <button
            onClick={() => setSizeGuideCategory(slug || 'drop-shoulder')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#38BDF8] hover:underline pt-1"
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'এই ক্যাটাগরির সাইজ গাইড' : 'View Size Guide for this category'}</span>
          </button>
        </div>
      </div>

      {/* Toolbar: Count & Sort */}
      <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-[#E2E8F0]">
        <span className="text-xs font-bold text-[#94A3B8]">
          {language === 'bn' ? `${products.length}টি পণ্য পাওয়া গেছে` : `${products.length} Products Available`}
        </span>

        <div className="relative flex items-center">
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as any)}
            className="appearance-none bg-white border border-[#E2E8F0] text-xs font-bold text-[#172033] rounded-[14px] pl-3.5 pr-8 py-2 h-10 outline-none focus:border-[#FF8A32] cursor-pointer"
          >
            <option value="newest">{language === 'bn' ? 'নতুন ড্রপ' : 'Newest'}</option>
            <option value="price-asc">{language === 'bn' ? 'মূল্য: কম থেকে বেশি' : 'Price: Low to High'}</option>
            <option value="price-desc">{language === 'bn' ? 'মূল্য: বেশি থেকে কম' : 'Price: High to Low'}</option>
          </select>
          <ArrowUpDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-3 pointer-events-none" />
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {[...Array(4)].map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          title={language === 'bn' ? 'এই ক্যাটাগরিতে পণ্য নেই' : 'No products in this category'}
          description="Upcoming restocks and new colorways will be announced soon."
          actionLabel="View All Shop"
          onAction={() => window.location.href = '/shop'}
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {products.map((product, index) => (
            <ProductCard key={product.id || product.slug || `cat-prod-${index}`} product={product} />
          ))}
        </div>
      )}
    </PageContainer>
  );
};
