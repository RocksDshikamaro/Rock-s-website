/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { Drawer } from '../ui/Drawer';
import { Button } from '../ui/Button';
import { CartItemRow } from './CartItemRow';
import { formatPrice } from '../../utils/formatters';
import { ShoppingBag, ArrowRight, Truck, Check, Sparkles, Tag } from 'lucide-react';

export const CartDrawer: React.FC = () => {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    cartCount,
    cartSubtotal,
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
  const finalTotal = Math.max(0, cartSubtotal - discountAmount);

  const handleProceedCheckout = () => {
    setIsCartOpen(false);
    navigate('/checkout');
  };

  const handleViewCartPage = () => {
    setIsCartOpen(false);
    navigate('/cart');
  };

  return (
    <Drawer
      isOpen={isCartOpen}
      onClose={() => setIsCartOpen(false)}
      title={
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-[#FF8A32]" />
          <span>{language === 'bn' ? 'শপিং ব্যাগ' : 'Shopping Bag'}</span>
          <span className="text-xs font-bold text-[#64748B]">({cartCount})</span>
        </div>
      }
      footer={
        cart.length > 0 ? (
          <div className="space-y-3.5">
            {/* Coupon input or Applied badge */}
            {appliedCoupon ? (
              <div className="flex items-center justify-between p-2.5 rounded-[12px] bg-[#DCFCE7] border border-[#86EFAC] text-xs">
                <div className="flex items-center gap-2 text-[#15803D]">
                  <Tag className="w-3.5 h-3.5 shrink-0" />
                  <span className="font-extrabold">{appliedCoupon.code}</span>
                  <span className="text-[11px] font-medium text-[#16A34A]">
                    (-{formatPrice(appliedCoupon.discountAmount, language)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-xs font-bold text-[#DC2626] hover:underline px-2 py-0.5 rounded-md hover:bg-white/60 transition-colors"
                >
                  {language === 'bn' ? 'মুছুন' : 'Remove'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="text"
                    placeholder={language === 'bn' ? 'কুপন কোড দিন (যেমন: QWER11, ROCKS10)' : 'Coupon code (e.g. QWER11, ROCKS10)'}
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#E2E8F0] rounded-[12px] uppercase focus:border-[#FF8A32] outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isApplying || !couponCode.trim()}
                  className="px-3.5 py-2 text-xs font-bold bg-[#E0F2FE] text-[#0284C7] hover:bg-[#bae6fd] disabled:opacity-50 rounded-[12px] transition-colors"
                >
                  {isApplying ? '...' : (language === 'bn' ? 'প্রয়োগ' : 'Apply')}
                </button>
              </form>
            )}

            {/* Calculations */}
            <div className="space-y-1.5 text-xs text-[#64748B]">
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
              <div className="flex justify-between pt-2 border-t border-[#E2E8F0] text-sm sm:text-base font-extrabold text-[#172033]">
                <span>{language === 'bn' ? 'সর্বমোট প্রদেয়' : 'Total Payable'}</span>
                <span className="text-[#FF8A32]">{formatPrice(finalTotal, language)}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-1">
              <Button
                variant="primary"
                size="lg"
                className="w-full font-bold shadow-md"
                onClick={handleProceedCheckout}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {language === 'bn' ? 'চেকআউটে যান' : 'Proceed to Checkout'}
              </Button>
              <button
                onClick={handleViewCartPage}
                className="w-full text-center text-xs font-bold text-[#64748B] hover:text-[#172033] py-1"
              >
                {language === 'bn' ? 'ফুল কার্ট পেজ দেখুন' : 'View Full Cart Page'}
              </button>
            </div>
          </div>
        ) : null
      }
    >
      {/* Cart Items List or Empty State */}
      {cart.length === 0 ? (
        <div className="py-16 text-center space-y-4">
          <div className="w-16 h-16 rounded-[20px] bg-[#FFF0E3] text-[#FF8A32] mx-auto flex items-center justify-center">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-base text-[#172033]">{t('cart.empty_title')}</h3>
            <p className="text-xs text-[#64748B] max-w-xs mx-auto leading-relaxed">
              {t('cart.empty_desc')}
            </p>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              setIsCartOpen(false);
              navigate('/shop');
            }}
          >
            {t('btn.shop_now')}
          </Button>
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0]">
          {cart.map((item) => (
            <CartItemRow
              key={item.id}
              item={item}
              onCloseDrawer={() => setIsCartOpen(false)}
            />
          ))}
        </div>
      )}
    </Drawer>
  );
};
