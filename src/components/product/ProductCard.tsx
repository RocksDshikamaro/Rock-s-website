/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import { deriveStorefrontProductOptions } from '../../services/productService';
import { getImagesForColor, getPrimaryImageForColor } from '../../utils/colorUtils';
import { PriceDisplay } from '../ui/PriceDisplay';
import { Badge } from '../ui/Badge';
import { Heart, Plus, Star } from 'lucide-react';
import { getFallbackImage } from '../../utils/formatters';

export interface ProductCardProps {
  product: Product;
  className?: string;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, className = '' }) => {
  const { language, isInWishlist, toggleWishlist, setQuickAddProduct, addToCart, t } = useStore();
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const isFavorite = isInWishlist(product.id);

  const { variants, colors, sizes } = useMemo(
    () => deriveStorefrontProductOptions(product),
    [product]
  );

  const defaultColorName = colors[0]?.name || '';
  const defaultColorGallery = useMemo(
    () => getImagesForColor(product, defaultColorName),
    [product, defaultColorName]
  );
  const primaryImage =
    getPrimaryImageForColor(product, defaultColorName) ||
    defaultColorGallery[0]?.url;
  const secondaryImage =
    defaultColorGallery[1]?.url ||
    (Array.isArray(product.images) && product.images[1]?.url) ||
    primaryImage;

  // Determine stock availability across variants
  const totalStock =
    variants.length > 0 ? variants.reduce((acc, v) => acc + (Number(v.stock) || 0), 0) : 10;
  const isOutOfStock = totalStock <= 0;

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  const handleQuickAddClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;

    // If product has multiple sizes or multiple colors, open Quick Add modal so customer picks valid size & color
    if (sizes.length > 1 || colors.length > 1) {
      setQuickAddProduct(product);
    } else {
      addToCart(product, sizes[0] || 'M', colors[0]?.name || 'Standard', 1, colors[0]?.hex);
    }
  };

  const displayName = language === 'bn' && product.nameBn ? product.nameBn : product.name;
  const displayCategory = language === 'bn' && product.categoryNameBn ? product.categoryNameBn : product.categoryName;

  const hasPublishedReviews =
    typeof product.reviewCount === 'number' &&
    product.reviewCount > 0 &&
    typeof product.rating === 'number' &&
    product.rating > 0;

  return (
    <div
      className={`group relative bg-white rounded-[18px] p-3 sm:p-3.5 border border-[#E2E8F0] hover:border-[#FF8A32]/40 transition-all duration-300 hover:shadow-lg flex flex-col justify-between ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div>
        {/* Image Container with 16px radius */}
        <div className="relative aspect-[4/5] rounded-[16px] overflow-hidden bg-[#F1F5F9] mb-3">
          <Link to={`/product/${encodeURIComponent(product.slug || product.id)}`} className="block w-full h-full">
            <img
              src={imageError ? getFallbackImage(product.name) : (isHovered && secondaryImage ? secondaryImage : primaryImage)}
              alt={product.name}
              onError={() => setImageError(true)}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-center transform group-hover:scale-105 transition-transform duration-500"
            />
          </Link>

          {/* Badges Overlay */}
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start z-10 pointer-events-none">
            {isOutOfStock ? (
              <Badge variant="out_of_stock" size="sm">
                {t('badge.sold_out')}
              </Badge>
            ) : (
              <>
                {product.isNewArrival && (
                  <Badge variant="new" size="sm">
                    {t('badge.new')}
                  </Badge>
                )}
                {product.isLimitedEdition && (
                  <Badge variant="limited" size="sm">
                    {t('badge.limited')}
                  </Badge>
                )}
              </>
            )}
          </div>

          {/* Wishlist Button */}
          <button
            onClick={handleWishlistClick}
            aria-label={isFavorite ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 z-10 ${
              isFavorite
                ? 'bg-[#FF8A32] text-white shadow-md'
                : 'bg-white/80 backdrop-blur-xs text-[#172033] hover:bg-white hover:text-[#FF8A32]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>

          {/* Quick Add Overlay on Hover for Desktop */}
          {!isOutOfStock && (
            <div className="hidden sm:block absolute bottom-2.5 inset-x-2.5 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <button
                onClick={handleQuickAddClick}
                className="w-full py-2 px-3 rounded-[12px] bg-white/95 backdrop-blur-md text-[#172033] hover:bg-[#FF8A32] hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'কুইক অ্যাড' : 'Quick Add'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Product Details */}
        <div className="text-left space-y-1">
          <div className="flex items-center justify-between gap-1">
            <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider truncate">
              {displayCategory}
            </p>
            {colors.length > 0 && (
              <div className="flex items-center gap-1 shrink-0" title={colors.map((c) => c.name).join(', ')}>
                {colors.slice(0, 4).map((c) => (
                  <span
                    key={c.name}
                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
                {colors.length > 4 && (
                  <span className="text-[9px] font-bold text-[#64748B]">+{colors.length - 4}</span>
                )}
              </div>
            )}
          </div>
          <Link
            to={`/product/${encodeURIComponent(product.slug || product.id)}`}
            className="block text-sm font-bold text-[#172033] group-hover:text-[#FF8A32] transition-colors line-clamp-1"
          >
            {displayName}
          </Link>
          {hasPublishedReviews && (
            <div className="flex items-center gap-1 pt-0.5">
              <Star className="w-3 h-3 fill-[#FF8A32] text-[#FF8A32]" />
              <span className="text-[11px] font-bold text-[#172033]">
                {Number(product.rating).toFixed(1)}
              </span>
              <span className="text-[11px] text-[#64748B]">({product.reviewCount})</span>
            </div>
          )}
        </div>
      </div>

      {/* Pricing & Mobile Quick Action */}
      <div className="mt-3 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
        <PriceDisplay
          price={product.price}
          originalPrice={product.originalPrice}
          size="sm"
          showDiscountBadge={true}
        />

        {/* Mobile Quick Add Icon */}
        <button
          onClick={handleQuickAddClick}
          disabled={isOutOfStock}
          aria-label="Quick Add"
          className="sm:hidden w-7 h-7 rounded-[10px] bg-[#FFF0E3] text-[#FF8A32] hover:bg-[#FF8A32] hover:text-white flex items-center justify-center transition-colors disabled:opacity-40"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
