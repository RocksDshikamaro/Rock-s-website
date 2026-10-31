/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { PriceDisplay } from '../ui/PriceDisplay';
import { ShoppingBag, Check, Zap } from 'lucide-react';
import { getFallbackImage } from '../../utils/formatters';

export const QuickAddModal: React.FC = () => {
  const { quickAddProduct, setQuickAddProduct, addToCart, language, setSizeGuideCategory } = useStore();
  const navigate = useNavigate();
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [imageError, setImageError] = useState(false);

  const sizes = (Array.isArray(quickAddProduct?.sizes) && quickAddProduct.sizes.length > 0)
    ? quickAddProduct.sizes
    : (Array.isArray((quickAddProduct as any)?.availableSizes) && (quickAddProduct as any).availableSizes.length > 0)
      ? (quickAddProduct as any).availableSizes
      : ['M', 'L'];

  const colors = (Array.isArray(quickAddProduct?.colors) && quickAddProduct.colors.length > 0)
    ? quickAddProduct.colors
    : (Array.isArray((quickAddProduct as any)?.availableColors) && (quickAddProduct as any).availableColors.length > 0)
      ? (quickAddProduct as any).availableColors
      : [{ name: 'Standard', hex: '#111827' }];

  const variants = Array.isArray(quickAddProduct?.variants) ? quickAddProduct.variants : [];

  useEffect(() => {
    if (quickAddProduct) {
      // Pick first in-stock variant if available
      const inStockVariant = variants.find((v) => v.stock > 0);
      setSelectedSize(inStockVariant?.size || sizes[0] || 'M');
      setSelectedColor(colors[0]?.name || 'Standard');
    }
  }, [quickAddProduct]);

  if (!quickAddProduct) return null;

  const currentVariant = variants.find(
    (v) => v.size === selectedSize && (v.color === selectedColor || !selectedColor)
  ) || variants.find((v) => v.size === selectedSize);

  const stock = currentVariant ? currentVariant.stock : 10;
  const isOutOfStock = stock <= 0;

  const handleOrderNow = () => {
    if (!selectedSize) return;
    // Direct order: silent=true (no "added to cart" toast), openCart=false
    const added = addToCart(quickAddProduct, selectedSize, selectedColor, 1, undefined, true, false);
    if (added) {
      setQuickAddProduct(null);
      navigate('/checkout');
    }
  };

  const handleAdd = () => {
    if (!selectedSize) return;
    // Standard cart add: shows top toast for 3s, opens cart drawer
    const added = addToCart(quickAddProduct, selectedSize, selectedColor, 1, undefined, false, true);
    if (added) {
      setQuickAddProduct(null);
    }
  };

  const primaryImage =
    quickAddProduct.images.find((img) => img.isPrimary)?.url ||
    quickAddProduct.images[0]?.url;

  return (
    <Modal
      isOpen={!!quickAddProduct}
      onClose={() => setQuickAddProduct(null)}
      title={language === 'bn' ? 'সাইজ নির্বাচন করুন' : 'Select Size & Color'}
      maxWidth="md"
    >
      <div className="space-y-5 pt-2">
        {/* Product Snapshot */}
        <div className="flex items-center gap-4 p-3 rounded-[16px] bg-[#F8FAFC] border border-[#E2E8F0]">
          <div className="w-16 h-20 rounded-[12px] overflow-hidden bg-white shrink-0">
            <img
              src={imageError ? getFallbackImage() : primaryImage}
              alt={quickAddProduct.name}
              onError={() => setImageError(true)}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-bold text-[#172033] truncate">
              {language === 'bn' && quickAddProduct.nameBn
                ? quickAddProduct.nameBn
                : quickAddProduct.name}
            </h4>
            <p className="text-xs text-[#94A3B8] uppercase mt-0.5">SKU: {quickAddProduct.sku}</p>
            <div className="mt-1">
              <PriceDisplay
                price={quickAddProduct.price}
                originalPrice={quickAddProduct.originalPrice}
                size="sm"
              />
            </div>
          </div>
        </div>

        {/* Color Selection if any */}
        {colors.length > 0 && (
          <div>
            <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider mb-2">
              {language === 'bn' ? 'রং:' : 'Color:'} <span className="text-[#FF8A32]">{selectedColor}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {colors.map((c: any) => {
                const isSelected = selectedColor === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                      isSelected
                        ? 'border-[#FF8A32] bg-[#FFF0E3] text-[#172033] ring-1 ring-[#FF8A32]'
                        : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#94A3B8]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{language === 'bn' && (c as any).nameBn ? (c as any).nameBn : c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Size Selection */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-[#172033] uppercase tracking-wider">
              {language === 'bn' ? 'সাইজ নির্বাচন:' : 'Select Size:'}
            </label>
            <button
              type="button"
              onClick={() => {
                setQuickAddProduct(null);
                setSizeGuideCategory(quickAddProduct.category);
              }}
              className="text-xs font-bold text-[#38BDF8] hover:underline"
            >
              {language === 'bn' ? 'সাইজ গাইড' : 'Size Guide'}
            </button>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
            {sizes.map((sz: any) => {
              const variantForSize = variants.find(
                (v) => v.size === sz && (v.color === selectedColor || !selectedColor)
              );
              const szStock = variantForSize ? variantForSize.stock : 5;
              const isSzOut = szStock <= 0;
              const isSelected = selectedSize === sz;

              return (
                <button
                  key={sz}
                  type="button"
                  disabled={isSzOut}
                  onClick={() => setSelectedSize(sz)}
                  className={`py-2.5 rounded-[12px] text-sm font-bold border transition-all relative ${
                    isSzOut
                      ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] opacity-50 cursor-not-allowed line-through'
                      : isSelected
                      ? 'border-[#FF8A32] bg-[#FF8A32] text-white shadow-sm'
                      : 'border-[#E2E8F0] bg-white text-[#172033] hover:border-[#FF8A32]'
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>
        </div>

        {/* Stock status indicator */}
        <div className="text-xs">
          {isOutOfStock ? (
            <p className="text-[#DC2626] font-semibold">
              {language === 'bn' ? 'নির্বাচিত সাইজের স্টক শেষ।' : 'Selected size is currently out of stock.'}
            </p>
          ) : (
            <p className="text-[#16A34A] font-semibold flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>
                {language === 'bn'
                  ? `স্টকে রয়েছে (${stock} টি উপলব্ধ)`
                  : `In Stock (${stock} available)`}
              </span>
            </p>
          )}
        </div>

        {/* Actions: Highlighted Order Now on Top, Unhighlighted Add to Cart Below */}
        <div className="space-y-2.5 pt-2">
          {/* Top: Highlighted Order Now Button */}
          <Button
            variant="primary"
            size="lg"
            className="w-full font-black tracking-wide shadow-lg shadow-[#FF8A32]/25 bg-gradient-to-r from-[#FF8A32] to-[#FF7014] hover:from-[#F47720] hover:to-[#E96512] text-white"
            disabled={isOutOfStock || !selectedSize}
            onClick={handleOrderNow}
            leftIcon={<Zap className="w-5 h-5 fill-white text-white shrink-0 animate-pulse" />}
          >
            {language === 'bn' ? 'এখনই অর্ডার করুন' : 'Order Now'}
          </Button>

          {/* Bottom: Unhighlighted Add to Cart Button */}
          <Button
            variant="outline"
            size="md"
            className="w-full font-bold border-2 border-[#CBD5E1] bg-white text-[#172033] hover:border-[#172033] hover:bg-[#F8FAFC] hover:text-[#172033]"
            disabled={isOutOfStock || !selectedSize}
            onClick={handleAdd}
            leftIcon={<ShoppingBag className="w-4 h-4 text-[#64748B]" />}
          >
            {language === 'bn' ? 'কার্টে যোগ করুন' : 'Add to Cart'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
