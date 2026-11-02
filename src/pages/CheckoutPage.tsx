/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { formatPrice } from '../utils/formatters';
import {
  ShieldCheck,
  Truck,
  CheckCircle2,
  Lock,
  ArrowRight,
  Info,
  MapPin,
  CreditCard,
  Building,
  Copy,
  Check,
  MessageCircle,
  ExternalLink,
  HelpCircle,
  AlertCircle,
  Phone,
} from 'lucide-react';

export const CheckoutPage: React.FC = () => {
  const { cart, cartSubtotal, language, clearCart, addToast, appliedCoupon } = useStore();
  const navigate = useNavigate();

  // Official store credentials provided by store owner
  const PERSONAL_PAYMENT_NUMBER = '01905014201'; // bKash & Nagad personal
  const BUSINESS_WHATSAPP = '01338329263'; // Business WhatsApp

  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    district: 'Dhaka',
    city: '',
    address: '',
    instructions: '',
  });

  // Calculate total required advance from products in cart
  const requiredProductAdvance = cart.reduce((sum, item) => {
    const adv = typeof item.advanceAmount === 'number' ? item.advanceAmount : 0;
    return sum + (adv * item.quantity);
  }, 0);
  const hasRequiredAdvance = requiredProductAdvance > 0;

  // Payment plan: 'cod' (Cash on Delivery with custom advance if required) or 'full_advance' (100% online)
  const [paymentPlan, setPaymentPlan] = useState<'cod' | 'full_advance'>('cod');
  const [selectedWallet, setSelectedWallet] = useState<'bkash' | 'nagad' | 'upay'>('bkash');
  const [senderPhone, setSenderPhone] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [copied, setCopied] = useState(false);
  const [whyAdvanceModalOpen, setWhyAdvanceModalOpen] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [submittedOrderSummary, setSubmittedOrderSummary] = useState<any>(null);

  const couponDiscount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const deliveryCharge = 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - couponDiscount);
  const totalPayable = discountedSubtotal;
  const advancePayable = paymentPlan === 'cod' ? Math.min(totalPayable, requiredProductAdvance) : totalPayable;
  const dueAtDelivery = Math.max(0, totalPayable - advancePayable);

  const handleCopyNumber = (num: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(num);
    }
    setCopied(true);
    addToast(
      language === 'bn' ? 'নম্বর কপি হয়েছে!' : 'Number copied!',
      `${num} (Send Money)`,
      'success',
      3000
    );
    setTimeout(() => setCopied(false), 2500);
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.fullName.trim()) {
      errs.fullName = language === 'bn' ? 'আপনার নাম লিখুন' : 'Full name is required';
    }
    // Bangladesh mobile regex: 013, 014, 015, 016, 017, 018, 019
    const bdPhoneRegex = /^(?:\+8801|01)[3-9]\d{8}$/;
    if (!formData.phone.trim()) {
      errs.phone = language === 'bn' ? 'বাংলাদেশ মোবাইল নম্বর দিন' : 'Phone number is required';
    } else if (!bdPhoneRegex.test(formData.phone.replace(/[\s-]/g, ''))) {
      errs.phone = language === 'bn' ? 'সঠিক ১১ ডিজিটের ফোন নম্বর দিন (যেমন: 01712345678)' : 'Enter valid 11-digit Bangladesh phone';
    }

    if (!formData.city.trim()) {
      errs.city = language === 'bn' ? 'থানা বা এরিয়া লিখুন' : 'City or Upazila is required';
    }
    if (!formData.address.trim()) {
      errs.address = language === 'bn' ? 'সম্পূর্ণ ডেলিভারি ঠিকানা দিন' : 'Full delivery address is required';
    }

    // Payment validation: customer must provide sender number and TrxID ONLY if advance is required
    if (advancePayable > 0) {
      if (!senderPhone.trim()) {
        errs.senderPhone = language === 'bn' ? 'যে নম্বর থেকে টাকা পাঠিয়েছেন তা লিখুন' : 'Enter the phone number you sent money from';
      }
      if (!transactionId.trim()) {
        errs.transactionId = language === 'bn' ? 'সেন্ড মানি করার পর পাওয়া TrxID লিখুন' : 'Enter the Transaction ID (TrxID)';
      } else if (transactionId.trim().length < 6) {
        errs.transactionId = language === 'bn' ? 'সঠিক TrxID দিন (কমপক্ষে ৬ অক্ষর)' : 'Enter a valid Transaction ID (min 6 characters)';
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      addToast(
        advancePayable > 0
          ? (language === 'bn' ? 'অনুগ্রহ করে প্রয়োজনীয় তথ্য ও TrxID দিন' : 'Please check required fields & TrxID')
          : (language === 'bn' ? 'অনুগ্রহ করে প্রয়োজনীয় তথ্য পূরণ করুন' : 'Please fill all required delivery details'),
        undefined,
        'warning'
      );
      return;
    }

    if (cart.length === 0) {
      addToast(
        language === 'bn' ? 'ব্যাগ খালি' : 'Cart is empty',
        undefined,
        'error'
      );
      navigate('/shop');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        customerName: formData.fullName.trim(),
        customerPhone: formData.phone.trim(),
        customerEmail: formData.email.trim() || undefined,
        shippingAddress: formData.address.trim(),
        district: formData.district,
        cityOrArea: formData.city.trim(),
        deliveryNotes: formData.instructions.trim() || undefined,
        paymentMethod: paymentPlan === 'cod' ? 'cod' : selectedWallet,
        paymentType: paymentPlan === 'cod' ? (advancePayable > 0 ? 'custom_advance' : 'standard_cod') : 'full_payment',
        advanceAmount: advancePayable,
        dueAmount: dueAtDelivery,
        couponCode: appliedCoupon?.code,
        discountAmount: couponDiscount,
        transactionId: transactionId.trim() ? transactionId.trim().toUpperCase() : undefined,
        senderPhone: senderPhone.trim() || undefined,
        items: cart.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          productSlug: item.productSlug,
          sku: item.sku,
          size: item.size,
          color: item.color,
          colorHex: item.colorHex,
          imageUrl: item.imageUrl,
          quantity: item.quantity,
        })),
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to place order');
      }

      setSubmittedOrderSummary({
        orderId: data.orderNumber || data.order?.orderNumber,
        items: cart,
        total: totalPayable,
        advanceAmount: advancePayable,
        dueAmount: dueAtDelivery,
        address: formData,
        paymentPlan,
        wallet: selectedWallet,
        senderPhone: senderPhone.trim(),
        transactionId: transactionId.trim().toUpperCase(),
      });
      setOrderModalOpen(true);
      clearCart();
    } catch (err: any) {
      addToast(err.message || 'Order placement failed', undefined, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const bangladeshDistricts = [
    'Dhaka', 'Chittagong', 'Sylhet', 'Rajshahi', 'Khulna', 'Barisal', 'Rangpur',
    'Mymensingh', 'Comilla', 'Gazipur', 'Narayanganj', 'Bogura', 'Jessore', "Cox's Bazar"
  ];

  return (
    <PageContainer maxWidth="lg">
      <div className="py-6 sm:py-8 text-left">
        <h1 className="text-2xl sm:text-3xl font-black text-[#172033] tracking-tight uppercase">
          {language === 'bn' ? 'অর্ডার চেকআউট' : 'ORDER CHECKOUT'}
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-1">
          {language === 'bn'
            ? "সঠিক নাম ও ঠিকানা প্রদান করে সহজেই অর্ডার সম্পন্ন করুন।"
            : "Complete your streetwear order with accurate delivery details."}
        </p>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-16">
        {/* Left Form Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 1: Customer Details */}
          <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-4">
            <h3 className="font-extrabold text-base text-[#172033] uppercase flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#FF8A32]" />
              <span>{language === 'bn' ? '১. ডেলিভারি তথ্য' : '1. Shipping Address'}</span>
            </h3>

            <div className="space-y-3.5">
              <Input
                label={language === 'bn' ? 'আপনার সম্পূর্ণ নাম *' : 'Full Name *'}
                placeholder="যেমন: তানভীর হোসেন"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                error={errors.fullName}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Input
                  label={language === 'bn' ? 'মোবাইল নম্বর (১১ ডিজিট) *' : 'Phone Number *'}
                  placeholder="017XXXXXXXX"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  error={errors.phone}
                />
                <Input
                  label={language === 'bn' ? 'ইমেইল অ্যাড্রেস (ঐচ্ছিক)' : 'Email Address (Optional)'}
                  placeholder="example@gmail.com"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider mb-1">
                    {language === 'bn' ? 'জেলা নির্বাচন করুন *' : 'District *'}
                  </label>
                  <select
                    value={formData.district}
                    onChange={(e) => {
                      const dist = e.target.value;
                      setFormData({ ...formData, district: dist });
                    }}
                    className="w-full h-11 px-3.5 rounded-[14px] bg-[#F8FAFC] border border-[#CBD5E1] text-xs font-bold text-[#172033] focus:outline-none focus:border-[#FF8A32] focus:ring-1 focus:ring-[#FF8A32]"
                  >
                    {bangladeshDistricts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label={language === 'bn' ? 'থানা / উপজেলা / এরিয়া *' : 'City / Thana / Area *'}
                  placeholder="যেমন: মিরপুর ১০ / উত্তরা"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  error={errors.city}
                />
              </div>

              <Input
                label={language === 'bn' ? 'সম্পূর্ণ ঠিকানা (বাসা/রোড/ব্লক) *' : 'Full Street Address *'}
                placeholder="বাসা নং, রোড নং, এরিয়া বা ল্যান্ডমার্ক বিস্তারিত লিখুন"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                error={errors.address}
              />

              <Input
                label={language === 'bn' ? 'ডেলিভারি নোট (ঐচ্ছিক)' : 'Delivery Instructions (Optional)'}
                placeholder="যেমন: গেটে কল দিবেন বা নিরাপত্তারক্ষীর কাছে রাখবেন"
                value={formData.instructions}
                onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
              />
            </div>
          </div>

          {/* Section 2: Payment Method & Advance Selection */}
          <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-[#172033] uppercase flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#FF8A32]" />
                <span>{language === 'bn' ? '২. পেমেন্ট ও এডভান্স নির্বাচন' : '2. Payment Options'}</span>
              </h3>
              <span className="text-[11px] font-black uppercase text-[#16A34A] bg-[#DCFCE7] px-2.5 py-0.5 rounded-full">
                Personal Send Money
              </span>
            </div>

            {/* Plan Choice: Custom COD vs Full Payment */}
            <div className="space-y-3">
              {/* Option 1: COD with custom product advance or zero advance */}
              <div
                onClick={() => setPaymentPlan('cod')}
                className={`p-4 rounded-[16px] border-2 cursor-pointer transition-all ${
                  paymentPlan === 'cod'
                    ? 'border-[#FF8A32] bg-[#FFF0E3]/40 shadow-xs ring-1 ring-[#FF8A32]'
                    : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentPlan"
                      checked={paymentPlan === 'cod'}
                      onChange={() => setPaymentPlan('cod')}
                      className="accent-[#FF8A32] w-4 h-4 mt-0.5"
                    />
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-extrabold text-sm text-[#172033]">
                          {hasRequiredAdvance
                            ? (language === 'bn'
                                ? `ক্যাশ অন ডেলিভারি (অগ্রিম: ৳${advancePayable} + বাকি ৳${dueAtDelivery} ডেলিভারিতে)`
                                : `Cash on Delivery (Advance ৳${advancePayable} + ৳${dueAtDelivery} on Delivery)`)
                            : (language === 'bn'
                                ? 'ক্যাশ অন ডেলিভারি (কোনো অগ্রিম লাগবে না)'
                                : 'Cash on Delivery (No Advance Required)')}
                        </h4>
                        <span className="text-[10px] font-black uppercase bg-[#16A34A] text-white px-2 py-0.5 rounded-full">
                          {hasRequiredAdvance
                            ? (language === 'bn' ? 'কাস্টম অগ্রিম' : 'CUSTOM ADVANCE')
                            : (language === 'bn' ? '১০০% সিওডি' : '100% COD')}
                        </span>
                      </div>

                      <p className="text-xs text-[#64748B] mt-1">
                        {hasRequiredAdvance
                          ? (language === 'bn'
                              ? `কার্টের নির্বাচিত পণ্যের জন্য শুধুমাত্র ৳${advancePayable} অগ্রিম প্রদেয়, অবশিষ্ট ডেলিভারির সময় পরিশোধ করবেন।`
                              : `Only ৳${advancePayable} custom advance required for selected items, remaining due upon delivery.`)
                          : (language === 'bn'
                              ? 'সম্পূর্ণ বিল পার্সেল হাতে পেয়ে ডেলিভারিম্যানকে ক্যাশ পরিশোধ করুন।'
                              : 'Pay 100% of your bill in cash when the parcel is delivered to you.')}
                      </p>

                      {hasRequiredAdvance && (
                        <div className="mt-2 flex items-center gap-3">
                          <Link
                            to="/why-advance"
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs font-black text-[#0284C7] hover:text-[#0369A1] hover:underline bg-[#E0F2FE]/60 px-2.5 py-1 rounded-md"
                          >
                            <HelpCircle className="w-3.5 h-3.5 text-[#0284C7]" />
                            <span>{language === 'bn' ? 'কেনো advance প্রয়োজন?' : 'Why advance?'}</span>
                            <ExternalLink className="w-3 h-3 ml-0.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setWhyAdvanceModalOpen(true);
                            }}
                            className="text-xs font-bold text-[#64748B] hover:text-[#172033] underline"
                          >
                            {language === 'bn' ? 'এখানেই পড়ুন' : 'Read details'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs text-[#64748B] block">
                      {hasRequiredAdvance
                        ? (language === 'bn' ? 'এখন প্রদেয়:' : 'Pay Now:')
                        : (language === 'bn' ? 'অগ্রিম:' : 'Advance:')}
                    </span>
                    <span className="text-base font-black text-[#FF8A32]">
                      ৳{advancePayable}
                    </span>
                    <span className="text-[11px] text-[#94A3B8] block">
                      {language === 'bn' ? `বাকি: ৳${dueAtDelivery}` : `Due: ৳${dueAtDelivery}`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Option 2: Full Advance Payment */}
              <div
                onClick={() => setPaymentPlan('full_advance')}
                className={`p-4 rounded-[16px] border-2 cursor-pointer transition-all ${
                  paymentPlan === 'full_advance'
                    ? 'border-[#FF8A32] bg-[#FFF0E3]/40 shadow-xs ring-1 ring-[#FF8A32]'
                    : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentPlan"
                      checked={paymentPlan === 'full_advance'}
                      onChange={() => setPaymentPlan('full_advance')}
                      className="accent-[#FF8A32] w-4 h-4 mt-0.5"
                    />
                    <div>
                      <h4 className="font-extrabold text-sm text-[#172033]">
                        {language === 'bn'
                          ? 'সম্পূর্ণ পেমেন্ট (১০০% ফুল পেমেন্ট বিকাশ / নগদ / উপায়)'
                          : 'Full Payment (100% Full Payment via bKash / Nagad / Upay)'}
                      </h4>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {language === 'bn'
                          ? 'একবারে সম্পূর্ণ বিল পরিশোধ করে ক্যাশলেস ও দ্রুততম এক্সপ্রেস ডেলিভারি উপভোগ করুন।'
                          : 'Pay total invoice upfront for cashless checkout and priority express delivery.'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs text-[#64748B] block">
                      {language === 'bn' ? 'সম্পূর্ণ প্রদেয়:' : 'Total Payable:'}
                    </span>
                    <span className="text-base font-black text-[#172033]">
                      ৳{totalPayable}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* If zero advance payable, show reassuring 100% COD badge */}
            {advancePayable === 0 ? (
              <div className="p-5 rounded-[18px] bg-gradient-to-br from-[#064E3B] to-[#022C22] text-white space-y-3 shadow-lg border border-emerald-500/20">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-emerald-300">
                      {language === 'bn' ? 'কোনো অগ্রিম টাকা পাঠানো লাগবে না' : 'No Advance Payment Required'}
                    </h4>
                    <p className="text-xs text-emerald-100/90 mt-0.5 leading-relaxed">
                      {language === 'bn'
                        ? 'এই অর্ডারের জন্য কোনো বিকাশ/নগদ পেমেন্ট বা TrxID দেওয়ার প্রয়োজন নেই। সরাসরি অর্ডার কনফার্ম করুন এবং পার্সেল হাতে পেয়ে সম্পূর্ণ টাকা পরিশোধ করুন।'
                        : 'No upfront transfer or TrxID needed. Simply confirm your order and pay 100% upon parcel delivery.'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              /* Personal Account Send Money Box (Only when advancePayable > 0) */
              <div className="p-5 rounded-[18px] bg-gradient-to-br from-[#172033] to-[#0F172A] text-white space-y-4 shadow-lg border border-white/10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] animate-ping" />
                    <span className="text-xs font-black uppercase text-[#38BDF8] tracking-wider">
                      {language === 'bn'
                        ? 'পার্সোনাল অ্যাকাউন্ট — SEND MONEY (সেন্ড মানি) করুন'
                        : 'Personal Account — SEND MONEY'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedWallet('bkash')}
                      className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                        selectedWallet === 'bkash'
                          ? 'bg-[#E2136E] text-white shadow-sm'
                          : 'bg-white/10 text-white/70 hover:bg-white/20'
                      }`}
                    >
                      bKash
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedWallet('nagad')}
                      className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                        selectedWallet === 'nagad'
                          ? 'bg-[#F7931E] text-white shadow-sm'
                          : 'bg-white/10 text-white/70 hover:bg-white/20'
                      }`}
                    >
                      Nagad
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedWallet('upay')}
                      className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                        selectedWallet === 'upay'
                          ? 'bg-[#0284C7] text-white shadow-sm'
                          : 'bg-white/10 text-white/70 hover:bg-white/20'
                      }`}
                    >
                      Upay
                    </button>
                  </div>
                </div>

                {/* Number and Copy Button */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-[14px] bg-white/10 backdrop-blur-md border border-white/15">
                  <div>
                    <span className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider block">
                      {language === 'bn'
                        ? 'bKash / Nagad / Upay পার্সোনাল নম্বর:'
                        : 'bKash / Nagad / Upay Personal Number:'}
                    </span>
                    <span className="text-xl sm:text-2xl font-black text-white tracking-widest font-mono">
                      {PERSONAL_PAYMENT_NUMBER}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyNumber(PERSONAL_PAYMENT_NUMBER)}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] text-xs font-extrabold transition-all shadow-md ${
                      copied
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-[#FF8A32] hover:bg-[#F47720] text-white'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>{language === 'bn' ? 'কপি হয়েছে!' : 'Copied!'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>{language === 'bn' ? 'নম্বর কপি করুন' : 'Copy Number'}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Step instructions */}
                <div className="text-[11px] text-[#CBD5E1] space-y-1.5 leading-relaxed bg-black/20 p-3.5 rounded-[12px]">
                  <p className="font-bold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>{language === 'bn' ? 'পেমেন্ট করার সহজ নিয়ম:' : 'Payment Steps:'}</span>
                  </p>
                  {language === 'bn' ? (
                    <ol className="list-decimal list-inside space-y-1 pl-1 text-[#94A3B8]">
                      <li>আপনার বিকাশ / নগদ / উপায় অ্যাপে গিয়ে <strong className="text-white">Send Money (সেন্ড মানি)</strong> অপশনে যান।</li>
                      <li>প্রাপক নম্বর দিন: <strong className="text-white font-mono">{PERSONAL_PAYMENT_NUMBER}</strong></li>
                      <li>টাকার পরিমাণ দিন: <strong className="text-[#FF8A32]">৳{advancePayable}</strong> ({paymentPlan === 'cod' ? 'প্রোডাক্ট অগ্রিম' : 'সম্পূর্ণ বিল'})</li>
                      <li>সেন্ড মানি সফল হলে পাওয়া <strong className="text-white">TrxID</strong> এবং আপনার প্রেরক নম্বরটি নিচে দিয়ে অর্ডার কনফার্ম করুন।</li>
                    </ol>
                  ) : (
                    <ol className="list-decimal list-inside space-y-1 pl-1 text-[#94A3B8]">
                      <li>Open your bKash, Nagad, or Upay app and choose <strong className="text-white">Send Money</strong>.</li>
                      <li>Recipient Number: <strong className="text-white font-mono">{PERSONAL_PAYMENT_NUMBER}</strong></li>
                      <li>Amount to Send: <strong className="text-[#FF8A32]">৳{advancePayable}</strong> ({paymentPlan === 'cod' ? 'Product Advance' : 'Full Invoice'})</li>
                      <li>Enter the received <strong className="text-white">TrxID</strong> and your sender phone number below to confirm.</li>
                    </ol>
                  )}
                </div>

                {/* Inputs for Verification */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-white uppercase tracking-wider mb-1">
                      {language === 'bn' ? 'আপনার প্রেরক মোবাইল নম্বর *' : 'Your Sender Mobile Number *'}
                    </label>
                    <input
                      type="text"
                      placeholder={language === 'bn' ? 'যে নম্বর থেকে টাকা পাঠিয়েছেন (017...)' : 'Phone number you sent money from (017...)'}
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-[12px] bg-white/10 border border-white/20 text-white placeholder-white/40 text-xs font-semibold focus:outline-none focus:border-[#FF8A32] focus:ring-1 focus:ring-[#FF8A32]"
                    />
                    {errors.senderPhone && (
                      <p className="text-[11px] text-[#F87171] mt-1 font-medium">{errors.senderPhone}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-white uppercase tracking-wider mb-1">
                      Transaction ID (TrxID) *
                    </label>
                    <input
                      type="text"
                      placeholder={language === 'bn' ? 'যেমন: 9J47AB89 বা ট্রানজেকশন আইডি' : 'e.g. 9J47AB89 or TrxID'}
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                      className="w-full h-11 px-3.5 rounded-[12px] bg-white/10 border border-white/20 text-white placeholder-white/40 text-xs font-mono font-bold tracking-wider uppercase focus:outline-none focus:border-[#FF8A32] focus:ring-1 focus:ring-[#FF8A32]"
                    />
                    {errors.transactionId && (
                      <p className="text-[11px] text-[#F87171] mt-1 font-medium">{errors.transactionId}</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Summary Column */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-sm sticky top-24 space-y-5">
            <h3 className="font-black text-lg text-[#172033] uppercase">
              {language === 'bn' ? 'অর্ডার সারাংশ' : 'ORDER REVIEW'}
            </h3>

            {/* Items list preview */}
            <div className="max-h-60 overflow-y-auto divide-y divide-[#E2E8F0] pr-1">
              {cart.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center gap-3">
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-12 h-14 rounded-[10px] object-cover bg-[#F1F5F9] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#172033] truncate">{item.productName}</p>
                    <p className="text-[11px] text-[#94A3B8]">
                      {item.size} • {item.color} • Qty: {item.quantity}
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#172033] shrink-0">
                    {formatPrice(item.price * item.quantity, language)}
                  </span>
                </div>
              ))}
            </div>

            {/* Financial summary */}
            <div className="space-y-2.5 pt-3 border-t border-[#E2E8F0] text-xs text-[#64748B]">
              <div className="flex justify-between">
                <span>Subtotal ({cart.length} items)</span>
                <span className="font-bold text-[#172033]">{formatPrice(cartSubtotal, language)}</span>
              </div>
              {appliedCoupon && appliedCoupon.discountAmount > 0 && (
                <div className="flex justify-between text-[#16A34A] font-bold">
                  <span>Discount ({appliedCoupon.code})</span>
                  <span>-{formatPrice(appliedCoupon.discountAmount, language)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#E2E8F0] text-sm font-extrabold text-[#172033]">
                <span>Total Order Value</span>
                <span className="text-[#172033] font-black">{formatPrice(totalPayable, language)}</span>
              </div>

              {/* Advance and Due Breakdown */}
              {advancePayable > 0 ? (
                <div className="p-3.5 rounded-[14px] bg-[#FFF0E3]/60 border border-[#FED7AA] space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#C2410C]">
                      {language === 'bn' ? 'অগ্রিম প্রদেয় (এখন):' : 'Advance Due Now:'}
                    </span>
                    <span className="font-black text-base text-[#FF8A32]">
                      ৳{advancePayable}
                    </span>
                  </div>
                  {dueAtDelivery > 0 && (
                    <div className="flex justify-between items-center text-[11px] text-[#64748B] pt-1 border-t border-[#FED7AA]/60">
                      <span>{language === 'bn' ? 'ডেলিভারির সময় প্রদেয়:' : 'Due on Delivery:'}</span>
                      <span className="font-bold text-[#172033]">৳{dueAtDelivery}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 rounded-[14px] bg-[#DCFCE7]/60 border border-[#86EFAC] text-xs font-bold text-[#15803D] flex justify-between items-center">
                  <span>{language === 'bn' ? 'পেমেন্ট মেথড:' : 'Payment Mode:'}</span>
                  <span className="bg-[#16A34A] text-white px-2.5 py-0.5 rounded-full text-[11px] font-black">
                    {language === 'bn' ? '১০০% ক্যাশ অন ডেলিভারি' : '100% Cash on Delivery'}
                  </span>
                </div>
              )}
            </div>

            {/* Submit button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full font-black text-sm tracking-wide shadow-lg shadow-[#FF8A32]/25 bg-gradient-to-r from-[#FF8A32] to-[#FF7014] py-4 h-13"
              isLoading={isSubmitting}
              rightIcon={<Lock className="w-4 h-4" />}
            >
              {language === 'bn'
                ? (advancePayable > 0
                    ? `⚡ অর্ডার কনফার্ম করুন (অগ্রিম প্রদেয়: ৳${advancePayable})`
                    : '⚡ অর্ডার কনফার্ম করুন (ক্যাশ অন ডেলিভারি)')
                : (advancePayable > 0
                    ? `⚡ CONFIRM ORDER (Advance: ৳${advancePayable})`
                    : '⚡ CONFIRM ORDER (Cash on Delivery)')}
            </Button>

            {/* WhatsApp Quick Assistance */}
            <div className="p-3.5 rounded-[14px] bg-[#DCFCE7]/50 border border-[#BBF7D0] flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#16A34A] shrink-0" />
                <span className="text-[#15803D] font-bold">পেমেন্টে সাহায্য প্রয়োজন?</span>
              </div>
              <a
                href={`https://wa.me/88${BUSINESS_WHATSAPP}?text=${encodeURIComponent('Hello ROCK\'S, I need help with payment / advance.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-black text-white bg-[#16A34A] hover:bg-[#15803D] px-2.5 py-1 rounded-full transition-colors inline-flex items-center gap-1"
              >
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </form>

      {/* Quick Modal: কেন Advance প্রয়োজন */}
      <Modal
        isOpen={whyAdvanceModalOpen}
        onClose={() => setWhyAdvanceModalOpen(false)}
        title={language === 'bn' ? 'কেন নির্বাচিত প্রোডাক্টে Advance প্রয়োজন?' : 'Why Advance is Required for Selected Items?'}
        maxWidth="md"
      >
        <div className="space-y-4 text-left text-xs leading-relaxed py-1">
          {language === 'bn' ? (
            <>
              <p className="text-sm font-bold text-[#172033]">
                ROCK'S এর স্পেশাল কালেকশন <span className="text-[#FF8A32]">Made-to-Order</span>। মানে আপনার অর্ডার কনফার্ম হওয়ার পর আমরা আপনার সাইজ, ডিজাইন আর প্রিন্ট/এমব্রয়ডারি অনুযায়ী আলাদাভাবে প্রোডাক্টটা তৈরি করি।
              </p>

              <div className="space-y-2 bg-[#F8FAFC] p-3 rounded-[12px] border border-[#E2E8F0]">
                <strong className="text-[#172033] block">তাই প্রযোজ্য প্রোডাক্টে সামান্য advance কেন লাগে:</strong>
                <ul className="list-disc list-inside space-y-1 text-[#64748B]">
                  <li>অর্ডার কনফার্ম হলেই আমরা আপনার জন্য কাজ শুরু করি, এতে আমাদের আগেই খরচ হয়ে যায়।</li>
                  <li>আপনার জন্য বানানো প্রোডাক্ট অন্য কাস্টমারকে দেওয়া যায় না।</li>
                  <li>Advance পেলে আমরা নিশ্চিন্তে সময়মতো আপনার অর্ডার তৈরি করতে পারি।</li>
                </ul>
              </div>

              <div className="space-y-2 bg-[#F0FDF4] p-3 rounded-[12px] border border-[#BBF7D0]">
                <strong className="text-[#15803D] block">আপনার জন্য সুবিধা:</strong>
                <ul className="list-disc list-inside space-y-1 text-[#15803D]">
                  <li>শুধুমাত্র প্রযোজ্য প্রোডাক্টের নির্ধারিত অগ্রিম (৳{advancePayable}) এখন দিন, বাকি টাকা (৳{dueAtDelivery}) প্রোডাক্ট হাতে পেয়ে দেবেন।</li>
                  <li>bKash বা Nagad এ দিলে পেমেন্টের প্রমাণ আপনার কাছেও থাকবে।</li>
                  <li>পেমেন্ট যাচাইয়ের পর আমরা মেসেজে অর্ডার কনফার্ম করব।</li>
                  <li>সাইজ বা প্রিন্টে আমাদের ভুল হলে ফ্রি রিপ্লেস।</li>
                </ul>
              </div>

              <div className="bg-[#FFFBEB] p-3 rounded-[12px] border border-[#FED7AA]">
                <strong className="text-[#B45309] block">ক্যান্সেল করতে চাইলে:</strong>
                <p className="text-[#B45309] mt-0.5">প্রোডাক্ট তৈরি শুরুর আগে জানালে advance ফেরত পাবেন।</p>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-[#172033]">
                Selected <span className="text-[#FF8A32] font-black">ROCK'S</span> streetwear pieces are handcrafted <span className="text-[#FF8A32] font-black">Made-to-Order</span>. Once your order is confirmed, we construct it specifically for your size, fit, and graphic print.
              </p>

              <div className="space-y-2 bg-[#F8FAFC] p-3 rounded-[12px] border border-[#E2E8F0]">
                <strong className="text-[#172033] block">Why advance payment is needed on applicable items:</strong>
                <ul className="list-disc list-inside space-y-1 text-[#64748B]">
                  <li>We begin custom fabric cutting and high-density printing immediately upon order confirmation.</li>
                  <li>Custom-made pieces cannot be reassigned to other customers if uncollected.</li>
                  <li>Advance deposits allow our artisans to guarantee timely, flawless production.</li>
                </ul>
              </div>

              <div className="space-y-2 bg-[#F0FDF4] p-3 rounded-[12px] border border-[#BBF7D0]">
                <strong className="text-[#15803D] block">Benefits & Guarantees for You:</strong>
                <ul className="list-disc list-inside space-y-1 text-[#15803D]">
                  <li>Pay only the custom item advance (৳{advancePayable}) upfront, and the remaining balance (৳{dueAtDelivery}) upon delivery to your doorstep.</li>
                  <li>Official bKash / Nagad TrxID statement serves as your verifiable digital proof.</li>
                  <li>Instant SMS and WhatsApp verification once payment is recorded.</li>
                  <li>100% free replacement if there is any sizing or print error on our end.</li>
                </ul>
              </div>

              <div className="bg-[#FFFBEB] p-3 rounded-[12px] border border-[#FED7AA]">
                <strong className="text-[#B45309] block">Order Cancellation Policy:</strong>
                <p className="text-[#B45309] mt-0.5">If you notify us on WhatsApp before fabric cutting begins, your full advance deposit will be immediately refunded.</p>
              </div>
            </>
          )}

          <div className="pt-2 flex justify-between items-center">
            <Link
              to="/why-advance"
              target="_blank"
              className="text-xs font-bold text-[#0284C7] hover:underline flex items-center gap-1"
            >
              <span>{language === 'bn' ? 'সম্পূর্ণ পেজটি নতুন ট্যাবে দেখুন' : 'View full details in new tab'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setWhyAdvanceModalOpen(false)}
            >
              {language === 'bn' ? 'বুঝেছি' : 'Got it'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirmation Modal with WhatsApp Notification Alert */}
      {submittedOrderSummary && (
        <Modal
          isOpen={orderModalOpen}
          onClose={() => {
            setOrderModalOpen(false);
            navigate('/');
          }}
          maxWidth="md"
        >
          <div className="text-center space-y-4 py-2">
            <div className="w-16 h-16 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-black text-[#16A34A] uppercase tracking-wider block bg-[#DCFCE7] px-3 py-1 rounded-full inline-block">
                OFFICIAL ORDER RECEIVED
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-[#172033] mt-2">
                {language === 'bn' ? 'অর্ডার সফলভাবে গৃহীত হয়েছে!' : 'Order Placed Successfully!'}
              </h3>
              <p className="text-xs text-[#64748B] mt-1">
                Order ID: <strong className="text-[#172033] font-mono text-sm">{submittedOrderSummary.orderId}</strong>
              </p>
            </div>

            {/* Advance & TrxID Summary Card */}
            <div className="p-4 rounded-[16px] bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-left space-y-2">
              <div className="flex justify-between items-center border-b border-[#E2E8F0] pb-2">
                <span className="text-[#64748B]">গ্রাহকের নাম ও ফোন:</span>
                <span className="font-bold text-[#172033]">
                  {submittedOrderSummary.address.fullName} ({submittedOrderSummary.address.phone})
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-[#64748B]">মোট অর্ডার বিল:</span>
                <span className="font-extrabold text-[#172033]">
                  ৳{submittedOrderSummary.total}
                </span>
              </div>

              {submittedOrderSummary.advanceAmount > 0 ? (
                <>
                  <div className="flex justify-between items-center text-[#C2410C] bg-[#FFF0E3] p-2 rounded-[10px]">
                    <span className="font-bold">{language === 'bn' ? 'অগ্রিম প্রদান:' : 'Advance Deposit:'}</span>
                    <span className="font-black text-sm">৳{submittedOrderSummary.advanceAmount}</span>
                  </div>

                  {submittedOrderSummary.dueAmount > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-[#64748B]">{language === 'bn' ? 'ডেলিভারিতে বাকি টাকা:' : 'Due on Delivery:'}</span>
                      <span className="font-bold text-[#172033]">৳{submittedOrderSummary.dueAmount}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-1 border-t border-[#E2E8F0]">
                    <span className="text-[#64748B]">প্রেরক নম্বর ও TrxID:</span>
                    <span className="font-mono font-black text-[#FF8A32]">
                      {submittedOrderSummary.senderPhone} • {submittedOrderSummary.transactionId}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between items-center text-[#15803D] bg-[#DCFCE7] p-2 rounded-[10px]">
                  <span className="font-bold">{language === 'bn' ? 'পেমেন্ট মেথড:' : 'Payment Mode:'}</span>
                  <span className="font-black text-xs uppercase">{language === 'bn' ? 'ক্যাশ অন ডেলিভারি (অগ্রিম ৳০)' : 'Cash on Delivery (Advance ৳0)'}</span>
                </div>
              )}
            </div>

            {/* Immediate Admin WhatsApp Notification Button */}
            <div className="space-y-2 pt-1">
              <a
                href={`https://wa.me/88${BUSINESS_WHATSAPP}?text=${encodeURIComponent(
                  `অর্ডার কনফার্মেশন রিকোয়েস্ট:\n` +
                  `অর্ডার আইডি: ${submittedOrderSummary.orderId}\n` +
                  `কাস্টমার: ${submittedOrderSummary.address.fullName} (${submittedOrderSummary.address.phone})\n` +
                  `ঠিকানা: ${submittedOrderSummary.address.address}, ${submittedOrderSummary.address.city}, ${submittedOrderSummary.address.district}\n` +
                  `মোট বিল: ৳${submittedOrderSummary.total}\n` +
                  (submittedOrderSummary.advanceAmount > 0
                    ? `অগ্রিম প্রদান: ৳${submittedOrderSummary.advanceAmount}\n` +
                      `ডেলিভারিতে প্রদেয়: ৳${submittedOrderSummary.dueAmount}\n` +
                      `পেমেন্ট মেথড: ${submittedOrderSummary.wallet.toUpperCase()} (Send Money)\n` +
                      `প্রেরক নম্বর: ${submittedOrderSummary.senderPhone}\n` +
                      `TrxID: ${submittedOrderSummary.transactionId}`
                    : `পেমেন্ট: ১০০% ক্যাশ অন ডেলিভারি (ডেলিভারিতে প্রদেয়: ৳${submittedOrderSummary.total})`)
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-[14px] bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-black shadow-lg shadow-[#16A34A]/25 transition-all"
              >
                <MessageCircle className="w-5 h-5" />
                <span>📱 হোয়াটসঅ্যাপে অ্যাডমিনকে নোটিফিকেশন পাঠান</span>
              </a>

              <p className="text-[11px] text-[#64748B]">
                WhatsApp-এ পাঠানো হলে অ্যাডমিন সরাসরি দ্রুততম সময়ে অর্ডার ভেরিফাই করে কনফার্ম করবেন।
              </p>
            </div>

            <Button
              variant="outline"
              size="md"
              className="w-full font-bold"
              onClick={() => {
                setOrderModalOpen(false);
                navigate('/track-order');
              }}
            >
              {language === 'bn' ? 'অর্ডার ট্র্যাকিং পেজে যান' : 'Go to Order Tracking'}
            </Button>
          </div>
        </Modal>
      )}
    </PageContainer>
  );
};
