/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import { PriceDisplay } from '../ui/PriceDisplay';
import { Button } from '../ui/Button';
import { QuantitySelector } from '../ui/QuantitySelector';
import { Badge } from '../ui/Badge';
import {
  Heart,
  ShoppingBag,
  Zap,
  Ruler,
  Truck,
  ShieldCheck,
  Check,
  RotateCcw,
  Star,
} from 'lucide-react';

export interface ProductInfoProps {
  product: Product;
}

export const ProductInfo: React.FC<ProductInfoProps> = ({ product }) => {
  const { language, addToCart, isInWishlist, toggleWishlist, setSizeGuideCategory, t } = useStore();
  const navigate = useNavigate();

  const sizes = (Array.isArray(product?.sizes) && product.sizes.length > 0)
    ? product.sizes
    : (Array.isArray((product as any)?.availableSizes) && (product as any).availableSizes.length > 0)
      ? (product as any).availableSizes
      : ['M', 'L', 'XL'];

  const colors = (Array.isArray(product?.colors) && product.colors.length > 0)
    ? product.colors
    : (Array.isArray((product as any)?.availableColors) && (product as any).availableColors.length > 0)
      ? (product as any).availableColors
      : [{ name: 'Standard', hex: '#111827' }];

  const variants = Array.isArray(product?.variants) ? product.variants : [];

  const [selectedSize, setSelectedSize] = useState<string>(sizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState<string>(
    colors[0]?.name || 'Standard'
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'details' | 'fabric' | 'shipping'>('details');

  const isFavorite = isInWishlist(product.id);

  // Variant matching
  const currentVariant = variants.find(
    (v) => v.size === selectedSize && (v.color === selectedColor || !selectedColor)
  ) || variants.find((v) => v.size === selectedSize);

  const stock = currentVariant ? currentVariant.stock : 10;
  const isOutOfStock = stock <= 0;

  const handleAddToCart = () => {
    addToCart(product, selectedSize, selectedColor, quantity, undefined, false, true);
  };

  const handleBuyNow = () => {
    // Direct order: silent=true (no "added to cart" toast), openCart=false
    const success = addToCart(product, selectedSize, selectedColor, quantity, undefined, true, false);
    if (success) {
      navigate('/checkout');
    }
  };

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

        {/* Rating preview */}
        {product.rating && (
          <div className="flex items-center gap-2 mt-2">
            <div className="flex items-center text-[#FF8A32]">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-current" />
              ))}
            </div>
            <span className="text-xs font-bold text-[#172033]">{product.rating}</span>
            <span className="text-xs text-[#94A3B8]">({product.reviewCount} reviews)</span>
          </div>
        )}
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
            <span className="text-xs font-bold text-[#FF8A32]">
              {selectedColor}
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {colors.map((c: any) => {
              const isSelected = selectedColor === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedColor(c.name)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${
                    isSelected
                      ? 'border-[#FF8A32] bg-[#FFF0E3] text-[#172033] shadow-xs ring-1 ring-[#FF8A32]'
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

      {/* Size Selection & Size Guide */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <label className="text-xs font-bold text-[#172033] uppercase tracking-wider">
            {language === 'bn' ? 'সাইজ সিলেক্ট করুন' : 'Select Size'}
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

        <div className="grid grid-cols-5 gap-2.5">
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
                className={`py-3 rounded-[14px] text-sm font-extrabold border transition-all relative ${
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

      {/* Actions: Highlighted Order Now on Top, Unhighlighted Add to Cart Below */}
      <div className="space-y-3 pt-2">
        {/* Top: Highlighted Order Now Button */}
        <Button
          variant="primary"
          size="lg"
          className="w-full text-base sm:text-lg font-black tracking-wide shadow-lg shadow-[#FF8A32]/30 py-4 h-14 bg-gradient-to-r from-[#FF8A32] to-[#FF7014] hover:from-[#F47720] hover:to-[#E96512] transition-all transform active:scale-[0.99]"
          disabled={isOutOfStock}
          onClick={handleBuyNow}
          leftIcon={<Zap className="w-5 h-5 fill-white text-white shrink-0 animate-pulse" />}
        >
          {language === 'bn' ? 'এখনই অর্ডার করুন' : 'Order Now'}
        </Button>

        {/* Bottom: Quantity Selector + Unhighlighted Add to Cart + Wishlist */}
        <div className="flex items-center gap-3">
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
