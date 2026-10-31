/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { CartItem } from '../../types';
import { QuantitySelector } from '../ui/QuantitySelector';
import { formatPrice, getFallbackImage } from '../../utils/formatters';
import { Trash2 } from 'lucide-react';

export interface CartItemRowProps {
  item: CartItem;
  onCloseDrawer?: () => void;
}

export const CartItemRow: React.FC<CartItemRowProps> = ({ item, onCloseDrawer }) => {
  const { language, updateQuantity, removeFromCart } = useStore();
  const [imageError, setImageError] = useState(false);

  return (
    <div className="flex gap-3.5 py-4 border-b border-[#E2E8F0] last:border-b-0">
      {/* Image */}
      <Link
        to={`/product/${encodeURIComponent(item.productSlug || item.productId)}`}
        onClick={onCloseDrawer}
        className="w-20 h-24 rounded-[14px] overflow-hidden bg-[#F1F5F9] shrink-0 border border-[#E2E8F0] block"
      >
        <img
          src={imageError ? getFallbackImage(item.productName) : item.imageUrl}
          alt={item.productName}
          onError={() => setImageError(true)}
          className="w-full h-full object-cover"
        />
      </Link>

      {/* Info & Quantity */}
      <div className="flex-1 min-w-0 flex flex-col justify-between text-left">
        <div>
          <div className="flex items-start justify-between gap-2">
            <Link
              to={`/product/${encodeURIComponent(item.productSlug || item.productId)}`}
              onClick={onCloseDrawer}
              className="text-sm font-bold text-[#172033] hover:text-[#FF8A32] line-clamp-1 transition-colors"
            >
              {item.productName}
            </Link>

            <button
              onClick={() => removeFromCart(item.id)}
              className="text-[#94A3B8] hover:text-[#DC2626] p-1 -mr-1 -mt-1 rounded-full transition-colors"
              aria-label="Remove item"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 mt-1 text-xs text-[#64748B]">
            <span className="font-semibold text-[#172033] bg-[#F1F5F9] px-2 py-0.5 rounded-[6px]">
              {item.size}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block border border-black/10"
                style={{ backgroundColor: item.colorHex }}
              />
              <span>{item.color}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-2 pt-1">
          <QuantitySelector
            quantity={item.quantity}
            maxStock={item.maxStock}
            onChange={(qty) => updateQuantity(item.id, qty)}
            size="sm"
          />

          <div className="text-right">
            <span className="font-extrabold text-sm text-[#172033]">
              {formatPrice(item.price * item.quantity, language)}
            </span>
            {item.quantity > 1 && (
              <span className="block text-[10px] text-[#94A3B8]">
                {formatPrice(item.price, language)} each
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
