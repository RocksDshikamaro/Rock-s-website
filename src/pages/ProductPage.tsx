/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { ProductService, deriveStorefrontProductOptions } from '../services/productService';
import { getImagesForColor } from '../utils/colorUtils';
import { Product } from '../types';
import { PageContainer } from '../components/layout/PageContainer';
import { ProductGallery } from '../components/product/ProductGallery';
import { ProductInfo } from '../components/product/ProductInfo';
import { ProductCard } from '../components/product/ProductCard';
import { ProductReviewsSection } from '../components/product/ProductReviewsSection';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { ChevronRight } from 'lucide-react';

export const ProductPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { language } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedColor, setSelectedColor] = useState<string>('');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const loadProduct = async () => {
      if (!slug) return;
      const found = await ProductService.getProductBySlug(slug);
      if (isMounted) {
        setProduct(found);
        if (found) {
          const { variants, colors } = deriveStorefrontProductOptions(found);
          const firstInStockColor = colors.find((c) => {
            if (variants.length === 0) return true;
            return variants.some(
              (v) => v.color.toLowerCase() === c.name.toLowerCase() && (Number(v.stock) || 0) > 0
            );
          });
          setSelectedColor(firstInStockColor?.name || colors[0]?.name || '');
          const related = await ProductService.getRelatedProducts(found.id);
          setRelatedProducts(related);
        }
        setLoading(false);
      }
    };

    loadProduct();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    return () => {
      isMounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (product) {
      document.title = `${product.name} — ৳${product.price} | ROCK'S Streetwear BD`;
    }
    return () => {
      document.title = "ROCK'S — Premium Urban Streetwear Bangladesh";
    };
  }, [product]);

  const activeGalleryImages = useMemo(() => {
    if (!product) return [];
    return getImagesForColor(product, selectedColor);
  }, [product, selectedColor]);

  const handleReviewStatsUpdated = React.useCallback(
    (averageRating: number, reviewCount: number) => {
      setProduct((prev) => {
        if (!prev) return prev;
        if (prev.rating === averageRating && prev.reviewCount === reviewCount) return prev;
        return {
          ...prev,
          rating: averageRating,
          reviewCount,
        };
      });
    },
    []
  );

  if (loading) {
    return (
      <PageContainer>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 animate-pulse">
          <div className="lg:col-span-7">
            <Skeleton className="w-full aspect-[4/5] rounded-[18px]" />
          </div>
          <div className="lg:col-span-5 space-y-4">
            <Skeleton className="w-1/3 h-4 rounded-md" />
            <Skeleton className="w-3/4 h-8 rounded-md" />
            <Skeleton className="w-1/2 h-6 rounded-md" />
            <Skeleton className="w-full h-24 rounded-md" />
            <Skeleton className="w-full h-12 rounded-[14px]" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (!product) {
    return (
      <PageContainer>
        <EmptyState
          title={language === 'bn' ? 'পণ্যটি খুঁজে পাওয়া যায়নি' : 'Product Not Found'}
          description={
            language === 'bn'
              ? 'আপনি যে পণ্যটি খুঁজছেন তা স্থানান্তরিত বা ডিলিট করা হয়েছে।'
              : 'The streetwear fit you are looking for may be discontinued or sold out.'
          }
          actionLabel={language === 'bn' ? 'শপে ফিরে যান' : 'Back to Shop'}
          onAction={() => window.history.back()}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      {/* Breadcrumbs Navigation */}
      <nav className="flex items-center gap-2 text-xs font-semibold text-[#94A3B8] mb-6 overflow-x-auto whitespace-nowrap">
        <Link to="/" className="hover:text-[#FF8A32] transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <Link to="/shop" className="hover:text-[#FF8A32] transition-colors">
          Shop
        </Link>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <Link
          to={`/category/${product.category}`}
          className="hover:text-[#FF8A32] transition-colors"
        >
          {language === 'bn' && product.categoryNameBn ? product.categoryNameBn : product.categoryName}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <span className="text-[#172033] truncate max-w-[200px]">
          {language === 'bn' && product.nameBn ? product.nameBn : product.name}
        </span>
      </nav>

      {/* Main Details Grid: Left Gallery, Right Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 mb-16">
        <div className="lg:col-span-7">
          <ProductGallery
            images={activeGalleryImages}
            productName={language === 'bn' && product.nameBn ? product.nameBn : product.name}
          />
        </div>

        <div className="lg:col-span-5">
          <ProductInfo
            product={product}
            selectedColor={selectedColor}
            onColorChange={setSelectedColor}
          />
        </div>
      </div>

      {/* Customer Reviews Section */}
      <ProductReviewsSection
        productId={product.id}
        productName={language === 'bn' && product.nameBn ? product.nameBn : product.name}
        onStatsUpdated={handleReviewStatsUpdated}
      />

      {/* Related Streetwear Products Section */}
      {relatedProducts.length > 0 && (
        <section className="pt-12 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between mb-8">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-1">
                PAIR WITH
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#172033] uppercase">
                {language === 'bn' ? 'সংশ্লিষ্ট স্ট্রিটওয়্যার' : 'RELATED STREETWEAR FITS'}
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-xs font-bold text-[#FF8A32] hover:underline"
            >
              {language === 'bn' ? 'আরও দেখুন' : 'Explore All'}
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </PageContainer>
  );
};
