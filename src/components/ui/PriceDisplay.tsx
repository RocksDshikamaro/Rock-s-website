/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useStore } from '../../context/StoreContext';
import { calculateDiscount, formatPrice } from '../../utils/formatters';

export interface PriceDisplayProps {
  price: number;
  originalPrice?: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showDiscountBadge?: boolean;
  className?: string;
}

export const PriceDisplay: React.FC<PriceDisplayProps> = ({
  price,
  originalPrice,
  size = 'md',
  showDiscountBadge = true,
  className = '',
}) => {
  const { language } = useStore();
  const discount = calculateDiscount(price, originalPrice);

  const sizeClasses = {
    sm: 'text-sm font-bold',
    md: 'text-base font-bold',
    lg: 'text-xl sm:text-2xl font-extrabold',
    xl: 'text-2xl sm:text-3xl font-extrabold',
  };

  const originalSizeClasses = {
    sm: 'text-xs',
    md: 'text-xs sm:text-sm',
    lg: 'text-sm sm:text-base',
    xl: 'text-base sm:text-lg',
  };

  return (
    <div className={`inline-flex items-baseline gap-2 flex-wrap ${className}`}>
      <span className={`${sizeClasses[size]} text-[#172033]`}>
        {formatPrice(price, language)}
      </span>

      {originalPrice && originalPrice > price && (
        <span className={`line-through text-[#94A3B8] font-medium ${originalSizeClasses[size]}`}>
          {formatPrice(originalPrice, language)}
        </span>
      )}

      {showDiscountBadge && discount > 0 && (
        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFF0E3] text-[#FF8A32] border border-[#FF8A32]/20">
          -{discount}%
        </span>
      )}
    </div>
  );
};
