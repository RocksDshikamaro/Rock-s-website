/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import { deriveStorefrontProductOptions } from '../../services/productService';
import { PriceDisplay } from '../ui/PriceDisplay';
import { Button } from '../ui/Button';
import { QuantitySelector } from '../ui/QuantitySelector';
import { Badge } from '../ui/Badge';
import {
  Heart,
  ShoppingBag,
  Ruler,
  Truck,
  ShieldCheck,
  Check,
  RotateCcw,
  Star,
} from 'lucide-react';

export interface ProductInfoProps {
  product: Product;
  selectedColor?: string;
  onColorChange?: (colorName: string) => void;
}

export const ProductInfo: React.FC<ProductInfoProps> = ({
  product,
  selectedColor: externalSelectedColor,
  onColorChange,
}) => {
  const { language, addToCart, isInWishlist, toggleWishlist, setSizeGuideCategory, t } = useStore();
  const navigate = useNavigate();

  // Always derive colors and sizes from active variants first (falling back to product lists only if variants are empty)
  const { variants, colors: rawColors, sizes: allSizes } = useMemo(
    () => deriveStorefrontProductOptions(product),
    [product]
  );

  // Compute total stock per color from active variants so sold-out colors are clearly labelled
  const colors = useMemo(() => {
    if (variants.length === 0) {
      return (rawColors.length > 0 ? rawColors : [{ name: 'Standard', hex: '#111827' }]).map((c) => ({
        ...c,
        totalStock: 10,
        isSoldOut: false,
      }));
    }
    return rawColors.map((c) => {
      const colorVariants = variants.filter(
        (v) => v.color.toLowerCase() === c.name.toLowerCase()
      );
      const totalColorStock = colorVariants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
      return {
        ...c,
        totalStock: totalColorStock,
        isSoldOut: totalColorStock <= 0,
      };
    });
  }, [variants, rawColors]);

  const firstAvailableColor = useMemo(() => {
    const inStockColor = colors.find((c) => !c.isSoldOut);
    return inStockColor?.name || colors[0]?.name || 'Standard';
  }, [colors]);

  const [internalSelectedColor, setInternalSelectedColor] = useState<string>(firstAvailableColor);
  const selectedColor = externalSelectedColor || internalSelectedColor;

  const handleSelectColor = (colorName: string) => {
    setInternalSelectedColor(colorName);
    if (onColorChange) {
      onColorChange(colorName);
    }
  };

  // When a color is selected, show ONLY the sizes that exist for that color in active variants
  const sizesForSelectedColor = useMemo(() => {
    if (variants.length > 0) {
      const matching = variants.filter(
        (v) => !selectedColor || v.color.toLowerCase() === selectedColor.toLowerCase()
      );
      const uniqueSizes = Array.from(new Set(matching.map((v) => v.size).filter(Boolean)));
      if (uniqueSizes.length > 0) return uniqueSizes;
      return Array.from(new Set(variants.map((v) => v.size).filter(Boolean)));
    }
    return allSizes.length > 0 ? allSizes : ['M', 'L', 'XL'];
  }, [variants, selectedColor, allSizes]);

  const [selectedSize, setSelectedSize] = useState<string>(() => {
    if (variants.length > 0) {
      const inStockForColor = variants.find(
        (v) =>
          v.color.toLowerCase() === firstAvailableColor.toLowerCase() && (Number(v.stock) || 0) > 0
      );
      if (inStockForColor) return inStockForColor.size;
      const firstForColor = variants.find(
        (v) => v.color.toLowerCase() === firstAvailableColor.toLowerCase()
      );
      if (firstForColor) return firstForColor.size;
    }
    return allSizes[0] || 'M';
  });

  // Reset/sync selectedColor and selectedSize when product or color changes
  useEffect(() => {
    setInternalSelectedColor(firstAvailableColor);
    if (onColorChange) {
      onColorChange(firstAvailableColor);
    }
  }, [product?.id, firstAvailableColor]);

  useEffect(() => {
    if (!sizesForSelectedColor.includes(selectedSize)) {
      const inStockVariant = variants.find(
        (v) =>
          v.color.toLowerCase() === selectedColor.toLowerCase() &&
          sizesForSelectedColor.includes(v.size) &&
          (Number(v.stock) || 0) > 0
      );
      setSelectedSize(inStockVariant?.size || sizesForSelectedColor[0] || '');
    }
  }, [selectedColor, sizesForSelectedColor, selectedSize, variants]);

  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'details' | 'fabric' | 'shipping'>('details');

  const isFavorite = isInWishlist(product.id);

  // Exact variant matching for selectedColor + selectedSize (never falls back to another color's variant)
  const currentVariant = useMemo(() => {
    if (variants.length === 0) return undefined;
    return variants.find(
      (v) =>
        v.size === selectedSize &&
        (!selectedColor || v.color.toLowerCase() === selectedColor.toLowerCase())
    );
  }, [variants, selectedSize, selectedColor]);

  const selectedColorObj = colors.find(
    (c) => c.name.toLowerCase() === selectedColor.toLowerCase()
  );

  const stock = variants.length > 0 ? (currentVariant ? Number(currentVariant.stock) || 0 : 0) : 10;
  const isOutOfStock = stock <= 0;

  useEffect(() => {
    if (stock > 0 && quantity > stock) {
      setQuantity(stock);
    }
  }, [stock, quantity]);

  const handleAddToCart = () => {
    addToCart(product, selectedSize, selectedColor, quantity, selectedColorObj?.hex, false, true);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    // Direct order: silent=true (no "added to cart" toast), openCart=false
    const success = addToCart(
      product,
      selectedSize,
      selectedColor,
      quantity,
      selectedColorObj?.hex,
      true,
      false
    );
    if (success) {
      navigate('/checkout');
    }
  };

  const handleBuyNowRef = useRef(handleBuyNow);
  handleBuyNowRef.current = handleBuyNow;

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin && event.origin !== window.location.origin) return;
      if (
        event.data &&
        typeof event.data === 'object' &&
        event.data.type === 'venom-click' &&
        event.data.action === 'order'
      ) {
        handleBuyNowRef.current();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  const displayName = language === 'bn' && product.nameBn ? product.nameBn : product.name;
  const displayDesc = language === 'bn' && product.descriptionBn ? product.descriptionBn : product.description;
  const displayFit = language === 'bn' && product.fitTypeBn ? product.fitTypeBn : product.fitType;
  const displayFabric = language === 'bn' && product.fabricBn ? product.fabricBn : product.fabric;

  return (
    <div className="flex flex-col text-left space-y-6">
      {/* Category & Title */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Badge variant="info" size="sm">
            {language === 'bn' && product.categoryNameBn ? product.categoryNameBn : product.categoryName}
          </Badge>
          {product.isLimitedEdition && (
            <Badge variant="limited" size="sm">
              LIMITED EDITION
            </Badge>
          )}
          <span className="text-xs font-semibold text-[#94A3B8] ml-auto">
            SKU: {currentVariant?.sku || product.sku}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#172033] tracking-tight leading-tight">
          {displayName}
        </h1>

        {/* Rating preview (strictly from real published reviews; never fake numbers) */}
        <div className="flex items-center gap-2 mt-2">
          {typeof product.reviewCount === 'number' &&
          product.reviewCount > 0 &&
          typeof product.rating === 'number' &&
          product.rating > 0 ? (
            <a
              href="#product-reviews-section"
              className="inline-flex items-center gap-2 hover:opacity-80 transition-opacity"
            >
              <div className="flex items-center text-[#FF8A32]">
                {[1, 2, 3, 4, 5].map((starNum) => (
                  <Star
                    key={starNum}
                    className={`w-4 h-4 ${
                      starNum <= Math.round(product.rating || 0)
                        ? 'fill-current text-[#FF8A32]'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-bold text-[#172033]">
                {Number(product.rating).toFixed(1)}
              </span>
              <span className="text-xs text-[#64748B]">
                ({product.reviewCount}{' '}
                {language === 'bn'
                  ? 'টি রিভিউ'
                  : product.reviewCount === 1
                  ? 'review'
                  : 'reviews'}
                )
              </span>
            </a>
          ) : (
            <a
              href="#product-reviews-section"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#FF8A32] transition-colors"
            >
              <Star className="w-3.5 h-3.5 text-slate-300" />
              <span>{language === 'bn' ? 'এখনও কোনো রিভিউ নেই' : 'No reviews yet'}</span>
            </a>
          )}
        </div>
      </div>

      {/* Price Block */}
      <div className="p-4 rounded-[16px] bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
        <div>
          <span className="block text-xs font-bold text-[#94A3B8] uppercase tracking-wider mb-1">
            {language === 'bn' ? 'মূল্য (ভ্যাটসহ)' : 'Price (incl. VAT)'}
          </span>
          <PriceDisplay
            price={product.price}
            originalPrice={product.originalPrice}
            size="xl"
            showDiscountBadge={true}
          />
        </div>

        <div className="text-right">
          <span className="block text-xs font-bold text-[#94A3B8] uppercase tracking-wider mb-1">
            {language === 'bn' ? 'স্টক স্থিতি' : 'Availability'}
          </span>
          {isOutOfStock ? (
            <span className="text-xs font-bold text-[#DC2626] bg-[#FEE2E2] px-2.5 py-1 rounded-full">
              {t('badge.sold_out')}
            </span>
          ) : (
            <span className="text-xs font-bold text-[#16A34A] bg-[#DCFCE7] px-2.5 py-1 rounded-full flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? `স্টক আছে (${stock}টি)` : `In Stock (${stock})`}</span>
            </span>
          )}
        </div>
      </div>

      {/* Advance Taka Status Badge */}
      <div className="pt-2 pb-1">
        {product.advanceAmount && product.advanceAmount > 0 ? (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[12px] bg-[#FFF0E3] border border-[#FF8A32]/30 text-xs font-bold text-[#C2410C]">
            <span className="w-2 h-2 rounded-full bg-[#FF8A32]" />
            <span>
              {language === 'bn'
                ? `এই পণ্যের জন্য অগ্রিম প্রদেয়: ৳${product.advanceAmount} (বাকি ডেলিভারিতে)`
                : `Custom Advance Required: ৳${product.advanceAmount} (rest on delivery)`}
            </span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] bg-[#DCFCE7]/70 border border-[#86EFAC]/50 text-xs font-bold text-[#15803D]">
            <Check className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>
              {language === 'bn'
                ? 'ক্যাশ অন ডেলিভারি প্রযোজ্য (কোনো অগ্রিম লাগবে না)'
                : 'Cash on Delivery Available (No Advance Required)'}
            </span>
          </div>
        )}
      </div>

      {/* Color Selection */}
      {colors.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <label className="text-xs font-bold text-[#172033] uppercase tracking-wider">
              {language === 'bn' ? 'রং নির্বাচন করুন' : 'Select Color'}
            </label>
            <span className="text-xs font-bold text-[#FF8A32] flex items-center gap-1.5">
              <span>{selectedColor}</span>
              {selectedColorObj?.isSoldOut && (
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626]">
                  {language === 'bn' ? 'স্টক শেষ' : 'Sold Out'}
                </span>
              )}
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {colors.map((c: any) => {
              const isSelected = selectedColor.toLowerCase() === c.name.toLowerCase();
              const isColorSoldOut = Boolean(c.isSoldOut);
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => {
                    handleSelectColor(c.name);
                    if (variants.length > 0) {
                      const colorVars = variants.filter(
                        (v) => v.color.toLowerCase() === c.name.toLowerCase()
                      );
                      const sameSizeVar = colorVars.find(
                        (v) => v.size === selectedSize && (Number(v.stock) || 0) > 0
                      );
                      const firstInStockVar = colorVars.find((v) => (Number(v.stock) || 0) > 0);
                      const targetVar = sameSizeVar || firstInStockVar || colorVars[0];
                      if (targetVar) {
                        setSelectedSize(targetVar.size);
                      }
                    }
                  }}
                  className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${
                    isSelected
                      ? 'border-[#FF8A32] bg-[#FFF0E3] text-[#172033] shadow-xs ring-1 ring-[#FF8A32]'
                      : isColorSoldOut
                      ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] opacity-75 hover:border-[#CBD5E1]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#94A3B8]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border border-black/20 shrink-0 transition-all ${
                      isSelected ? 'ring-2 ring-offset-2 ring-[#FF8A32] scale-110' : ''
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className={isColorSoldOut ? 'line-through' : ''}>
                    {language === 'bn' && c.nameBn ? c.nameBn : c.name}
                  </span>
                  {isColorSoldOut && (
                    <span className="text-[10px] font-extrabold uppercase text-[#DC2626] bg-[#FEE2E2] px-1.5 py-0.5 rounded-full">
                      {language === 'bn' ? 'স্টক শেষ' : 'Sold Out'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Size Selection & Size Guide */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <label className="text-xs font-bold text-[#172033] uppercase tracking-wider">
            {language === 'bn'
              ? `সাইজ সিলেক্ট করুন (${selectedColor})`
              : `Select Size (${selectedColor})`}
          </label>
          <button
            type="button"
            onClick={() => setSizeGuideCategory(product.category)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0284C7] hover:underline"
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'সাইজ মেজারমেন্ট গাইড' : 'Size Guide'}</span>
          </button>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
          {sizesForSelectedColor.map((sz: any) => {
            const variantForSize = variants.find(
              (v) =>
                v.size === sz &&
                (!selectedColor || v.color.toLowerCase() === selectedColor.toLowerCase())
            );
            const szStock =
              variants.length > 0 ? (variantForSize ? Number(variantForSize.stock) || 0 : 0) : 5;
            const isSzOut = szStock <= 0;
            const isSelected = selectedSize === sz;

            return (
              <button
                key={sz}
                type="button"
                disabled={isSzOut}
                onClick={() => setSelectedSize(sz)}
                className={`py-2.5 px-2 rounded-[14px] text-sm font-extrabold border transition-all relative flex flex-col items-center justify-center ${
                  isSzOut
                    ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] opacity-55 cursor-not-allowed'
                    : isSelected
                    ? 'border-[#FF8A32] bg-[#FF8A32] text-white shadow-sm'
                    : 'border-[#E2E8F0] bg-white text-[#172033] hover:border-[#FF8A32]'
                }`}
              >
                <span className={isSzOut ? 'line-through' : ''}>{sz}</span>
                {variants.length > 0 && (
                  <span
                    className={`text-[10px] font-bold mt-0.5 ${
                      isSzOut
                        ? 'text-[#DC2626]'
                        : isSelected
                        ? 'text-white/90'
                        : 'text-[#64748B]'
                    }`}
                  >
                    {isSzOut
                      ? language === 'bn'
                        ? 'স্টক শেষ'
                        : 'Sold Out'
                      : language === 'bn'
                      ? `${szStock}টি`
                      : `${szStock} left`}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Actions: Animated Order Now on Top, Unhighlighted Add to Cart Below */}
      <div className="space-y-3 pt-2">
        {/* Top: Liquid Black Order Now Button */}
        <div
          className={`w-full flex justify-center -my-6 sm:-my-7 ${
            isOutOfStock ? 'opacity-50 pointer-events-none' : ''
          }`}
        >
          <iframe
            src="/rock-button.html?label=Order%20Now&action=order"
            title={language === 'bn' ? 'এখনই অর্ডার করুন' : 'Order Now'}
            scrolling="no"
            className="w-full h-[180px] sm:h-[200px] border-0 block mix-blend-multiply overflow-hidden"
          />
        </div>

        {/* Bottom: Quantity Selector + Unhighlighted Add to Cart + Wishlist */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="shrink-0">
            <span className="block text-xs font-bold text-[#94A3B8] uppercase tracking-wider mb-1">
              {language === 'bn' ? 'পরিমাণ' : 'Quantity'}
            </span>
            <QuantitySelector
              quantity={quantity}
              maxStock={stock}
              onChange={setQuantity}
              disabled={isOutOfStock}
            />
          </div>

          <div className="flex-1 self-end">
            <Button
              variant="outline"
              size="lg"
              className="w-full font-bold border-2 border-[#CBD5E1] bg-white text-[#172033] hover:border-[#172033] hover:bg-[#F8FAFC] hover:text-[#172033] transition-colors"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              leftIcon={<ShoppingBag className="w-5 h-5 text-[#64748B]" />}
            >
              {language === 'bn' ? 'কার্টে যোগ করুন' : 'Add to Cart'}
            </Button>
          </div>

          <div className="self-end">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Wishlist toggle"
              className={`h-13 w-13 rounded-[14px] border-2 flex items-center justify-center transition-all ${
                isFavorite
                  ? 'border-[#FF8A32] bg-[#FFF0E3] text-[#FF8A32]'
                  : 'border-[#CBD5E1] bg-white text-[#172033] hover:border-[#172033]'
              }`}
            >
              <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Specification Tabs */}
      <div className="pt-4 border-t border-[#E2E8F0]">
        <div className="flex border-b border-[#E2E8F0] gap-4 mb-4">
          <button
            onClick={() => setActiveTab('details')}
            className={`pb-2 text-xs sm:text-sm font-bold border-b-2 transition-all ${
              activeTab === 'details'
                ? 'border-[#FF8A32] text-[#FF8A32]'
                : 'border-transparent text-[#64748B] hover:text-[#172033]'
            }`}
          >
            {language === 'bn' ? 'বিবরণ ও ফিট' : 'Details & Fit'}
          </button>
          <button
            onClick={() => setActiveTab('fabric')}
            className={`pb-2 text-xs sm:text-sm font-bold border-b-2 transition-all ${
              activeTab === 'fabric'
                ? 'border-[#FF8A32] text-[#FF8A32]'
                : 'border-transparent text-[#64748B] hover:text-[#172033]'
            }`}
          >
            {language === 'bn' ? 'ফেব্রিক ও কেয়ার' : 'Fabric & GSM'}
          </button>
          <button
            onClick={() => setActiveTab('shipping')}
            className={`pb-2 text-xs sm:text-sm font-bold border-b-2 transition-all ${
              activeTab === 'shipping'
                ? 'border-[#FF8A32] text-[#FF8A32]'
                : 'border-transparent text-[#64748B] hover:text-[#172033]'
            }`}
          >
            {language === 'bn' ? 'ডেলিভারি ও রিটার্ন' : 'Shipping & Returns'}
          </button>
        </div>

        {activeTab === 'details' && (
          <div className="text-xs sm:text-sm text-[#64748B] space-y-3 leading-relaxed">
            <p>{displayDesc}</p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 rounded-[12px] bg-[#F8FAFC]">
                <span className="block text-[11px] font-bold text-[#94A3B8] uppercase">Fit Silhouette</span>
                <span className="font-bold text-[#172033]">{displayFit}</span>
              </div>
              <div className="p-3 rounded-[12px] bg-[#F8FAFC]">
                <span className="block text-[11px] font-bold text-[#94A3B8] uppercase">Origin</span>
                <span className="font-bold text-[#172033]">Crafted in Dhaka, BD</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'fabric' && (
          <div className="text-xs sm:text-sm text-[#64748B] space-y-3">
            <p><strong className="text-[#172033]">Fabric Composition:</strong> {displayFabric}</p>
            {product.gsm && (
              <p><strong className="text-[#172033]">Fabric Weight:</strong> {product.gsm} GSM Premium Heavyweight</p>
            )}
            {product.careInstructions && (
              <div className="pt-2">
                <span className="block text-xs font-bold text-[#172033] mb-1.5 uppercase">Washing Instructions:</span>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  {product.careInstructions.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {activeTab === 'shipping' && (
          <div className="text-xs sm:text-sm text-[#64748B] space-y-2.5">
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#FF8A32] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[#172033]">ঢাকা সিটিতে ২৪-৪৮ ঘণ্টার মধ্যে দ্রুত হোম ডেলিভারি।</p>
                <p className="text-xs">ঢাকার বাইরে সারা বাংলাদেশে ২-৩ কর্মদিবসের মধ্যে হোম ডেলিভারি।</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 pt-1">
              <RotateCcw className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[#172033]">৭ দিনের ফ্রি সাইজ এক্সচেঞ্জ সুবিধা।</p>
                <p className="text-xs">সাইজ বা ফিটিং নিয়ে কোনো দ্বিধা থাকলে দ্রুত কাস্টমার কেয়ারে জানান।</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
