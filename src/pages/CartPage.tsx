/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { CartItemRow } from '../components/cart/CartItemRow';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { formatPrice } from '../utils/formatters';
import { ShoppingBag, ArrowRight, ShieldCheck, Tag, Trash2 } from 'lucide-react';

export const CartPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    clearCart,
    language,
    t,
    addToast,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
  } = useStore();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setIsApplying(true);
    const res = await applyCoupon(couponCode);
    setIsApplying(false);
    if (res.success) {
      setCouponCode('');
      addToast(
        language === 'bn' ? 'কুপন প্রযোজ্য হয়েছে!' : 'Coupon Applied!',
        res.message,
        'success'
      );
    } else {
      addToast(
        language === 'bn' ? 'ভুল কুপন কোড' : 'Invalid coupon code',
        res.message,
        'error'
      );
    }
  };

  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalPayable = Math.max(0, cartSubtotal - discountAmount);

  if (cart.length === 0) {
    return (
      <PageContainer>
        <EmptyState
          icon={<ShoppingBag className="w-10 h-10" />}
          title={t('cart.empty_title')}
          description={t('cart.empty_desc')}
          actionLabel={t('btn.continue_shopping')}
          onAction={() => navigate('/shop')}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="text-left mb-8 pb-6 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-1">
            CHECKOUT BAG
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-[#172033] uppercase">
            {language === 'bn' ? 'আপনার শপিং ব্যাগ' : 'YOUR SHOPPING BAG'}
          </h1>
        </div>

        <button
          onClick={clearCart}
          className="text-xs font-bold text-[#DC2626] hover:underline flex items-center gap-1 self-start sm:self-auto"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{language === 'bn' ? 'ব্যাগ সম্পূর্ণ খালি করুন' : 'Clear entire bag'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 text-left">
        {/* Left: Items List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-4 sm:p-6 shadow-xs divide-y divide-[#E2E8F0]">
            {cart.map((item) => (
              <CartItemRow key={item.id} item={item} />
            ))}
          </div>

          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#FF8A32] hover:text-[#F47720] pt-2"
          >
            <span>← {language === 'bn' ? 'আরও স্ট্রিটওয়্যার ব্রাউজ করুন' : 'Continue Shopping'}</span>
          </Link>
        </div>

        {/* Right: Summary Box */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-sm sticky top-24 space-y-5">
            <h3 className="font-black text-lg text-[#172033] uppercase tracking-tight">
              {language === 'bn' ? 'অর্ডার সামারি' : 'ORDER SUMMARY'}
            </h3>

            {/* Coupon field */}
            {appliedCoupon ? (
              <div className="flex items-center justify-between p-3 rounded-[14px] bg-[#DCFCE7] border border-[#86EFAC] text-xs">
                <div className="flex items-center gap-2 text-[#15803D]">
                  <Tag className="w-4 h-4 shrink-0" />
                  <span className="font-extrabold">{appliedCoupon.code}</span>
                  <span className="text-[11px] font-medium text-[#16A34A]">
                    (-{formatPrice(appliedCoupon.discountAmount, language)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-xs font-bold text-[#DC2626] hover:underline px-2 py-1 rounded-md hover:bg-white/60 transition-colors"
                >
                  {language === 'bn' ? 'মুছুন' : 'Remove'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-[#94A3B8] absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="text"
                    placeholder={language === 'bn' ? 'কুপন কোড দিন (যেমন: QWER11, ROCKS10)' : 'Coupon code (e.g. QWER11, ROCKS10)'}
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] uppercase focus:border-[#FF8A32] outline-none"
                  />
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  type="submit"
                  disabled={isApplying || !couponCode.trim()}
                  className="font-bold"
                >
                  {isApplying ? '...' : (language === 'bn' ? 'প্রয়োগ' : 'Apply')}
                </Button>
              </form>
            )}

            {/* Breakdown */}
            <div className="space-y-2.5 text-xs text-[#64748B] pt-2 border-t border-[#E2E8F0]">
              <div className="flex justify-between">
                <span>{language === 'bn' ? 'সাবটোটাল' : 'Subtotal'}</span>
                <span className="font-bold text-[#172033]">{formatPrice(cartSubtotal, language)}</span>
              </div>

              {appliedCoupon && appliedCoupon.discountAmount > 0 && (
                <div className="flex justify-between text-[#16A34A] font-bold">
                  <span>{language === 'bn' ? `ডিসকাউন্ট (${appliedCoupon.code})` : `Discount (${appliedCoupon.code})`}</span>
                  <span>-{formatPrice(appliedCoupon.discountAmount, language)}</span>
                </div>
              )}

              <div className="flex justify-between pt-3 border-t border-[#E2E8F0] text-base font-black text-[#172033]">
                <span>{language === 'bn' ? 'সর্বমোট' : 'Total Payable'}</span>
                <span className="text-[#FF8A32] text-xl font-black">
                  {formatPrice(finalPayable, language)}
                </span>
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full font-extrabold shadow-md"
              onClick={() => navigate('/checkout')}
              rightIcon={<ArrowRight className="w-5 h-5" />}
            >
              {language === 'bn' ? 'চেকআউটে অগ্রসর হোন' : 'PROCEED TO CHECKOUT'}
            </Button>

            <div className="pt-2 text-[11px] text-[#94A3B8] space-y-1.5 flex flex-col items-center">
              <div className="flex items-center gap-1.5 text-[#16A34A] font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>100% Genuine Bangladeshi Streetwear Guarantee</span>
              </div>
              <p>Cash on Delivery & bKash / Nagad accepted at checkout</p>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
};
