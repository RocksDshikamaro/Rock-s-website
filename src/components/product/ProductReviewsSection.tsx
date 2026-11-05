/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductService } from '../../services/productService';
import { ProductReview } from '../../types';
import { Star, MessageSquarePlus, CheckCircle2, AlertCircle, ShieldCheck, Send } from 'lucide-react';

interface ProductReviewsSectionProps {
  productId: string;
  productName: string;
  onStatsUpdated?: (averageRating: number, reviewCount: number) => void;
}

export const ProductReviewsSection: React.FC<ProductReviewsSectionProps> = ({
  productId,
  productName,
  onStatsUpdated,
}) => {
  const { language } = useStore();
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [averageRating, setAverageRating] = useState<number>(0);
  const [reviewCount, setReviewCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  // Form state
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [name, setName] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [phoneOrOrderNumber, setPhoneOrOrderNumber] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitSuccess, setSubmitSuccess] = useState<{
    pendingApproval: boolean;
    messageEn: string;
    messageBn: string;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadPublishedReviews = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    try {
      const data = await ProductService.getPublishedReviews(productId);
      setReviews(data.reviews);
      setAverageRating(data.averageRating);
      setReviewCount(data.reviewCount);
      if (onStatsUpdated) {
        onStatsUpdated(data.averageRating, data.reviewCount);
      }
    } catch {
      setReviews([]);
      setAverageRating(0);
      setReviewCount(0);
    } finally {
      setLoading(false);
    }
  }, [productId, onStatsUpdated]);

  useEffect(() => {
    loadPublishedReviews();
  }, [loadPublishedReviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setSubmitError(
        language === 'bn'
          ? 'অনুগ্রহ করে ১ থেকে ৫ স্টারের মধ্যে রেটিং নির্বাচন করুন।'
          : 'Please select a star rating from 1 to 5.'
      );
      return;
    }

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setSubmitError(
        language === 'bn'
          ? 'অনুগ্রহ করে আপনার নাম লিখুন (২ থেকে ৮০ অক্ষর)।'
          : 'Please enter your name (2 to 80 characters).'
      );
      return;
    }

    const trimmedComment = comment.trim();
    if (trimmedComment.length < 10 || trimmedComment.length > 1000) {
      setSubmitError(
        language === 'bn'
          ? 'রিভিউ কমেন্ট কমপক্ষে ১০ এবং সর্বোচ্চ ১০০০ অক্ষরের হতে হবে।'
          : 'Your review comment must be between 10 and 1000 characters.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await ProductService.submitReview({
        productId,
        rating,
        name: trimmedName,
        comment: trimmedComment,
        phoneOrOrderNumber: phoneOrOrderNumber.trim() || undefined,
      });

      setSubmitSuccess({
        pendingApproval: res.pendingApproval,
        messageEn: 'Thank you! Your review will appear after we approve it.',
        messageBn: 'ধন্যবাদ! আমাদের অনুমোদনের পর আপনার রিভিউটি প্রদর্শিত হবে।',
      });

      setRating(0);
      setHoverRating(0);
      setName('');
      setComment('');
      setPhoneOrOrderNumber('');

      // If review approval setting was OFF and the review was published immediately, reload published list
      if (!res.pendingApproval) {
        await loadPublishedReviews();
      }
    } catch (err: any) {
      setSubmitError(
        err?.message ||
          (language === 'bn'
            ? 'রিভিউ জমা দিতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
            : 'Failed to submit review. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formatReviewDate = (iso: string) => {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return d.toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-GB', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return iso;
    }
  };

  return (
    <section
      id="product-reviews-section"
      className="pt-12 pb-8 border-t border-[#E2E8F0] text-left"
    >
      {/* Header & Summary */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-1.5">
            CUSTOMER FEEDBACK / কাস্টমার রিভিউ
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-[#172033] uppercase">
            {language === 'bn' ? 'কাস্টমার রিভিউ ও রেটিং' : 'Customer Reviews'}
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            {productName}
          </p>
        </div>

        {/* Summary Card: ONLY real published numbers, or "No reviews yet" */}
        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[18px] px-5 py-3.5 flex items-center gap-4">
          {reviewCount > 0 && averageRating > 0 ? (
            <>
              <div className="text-center pr-4 border-r border-[#E2E8F0]">
                <span className="block text-2xl sm:text-3xl font-black text-[#172033] leading-none">
                  {averageRating.toFixed(1)}
                </span>
                <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">
                  out of 5
                </span>
              </div>
              <div>
                <div className="flex items-center gap-0.5 text-[#FF8A32] mb-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        s <= Math.round(averageRating)
                          ? 'fill-current text-[#FF8A32]'
                          : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs font-bold text-[#172033]">
                  {reviewCount}{' '}
                  {language === 'bn'
                    ? 'টি প্রকাশিত রিভিউ'
                    : reviewCount === 1
                    ? 'Published Review'
                    : 'Published Reviews'}
                </p>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2.5 py-1">
              <div className="flex items-center gap-0.5 text-slate-300">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-4 h-4" />
                ))}
              </div>
              <span className="text-xs font-bold text-[#64748B]">
                {language === 'bn' ? 'এখনও কোনো রিভিউ নেই (No reviews yet)' : 'No reviews yet'}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Published Reviews List (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="p-5 rounded-[18px] border border-[#E2E8F0] bg-white animate-pulse space-y-2"
                >
                  <div className="w-1/3 h-4 bg-slate-200 rounded" />
                  <div className="w-1/4 h-3 bg-slate-100 rounded" />
                  <div className="w-full h-12 bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <div className="p-8 rounded-[20px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] text-center space-y-2">
              <Star className="w-8 h-8 text-slate-300 mx-auto" />
              <h3 className="text-sm font-extrabold text-[#172033]">
                {language === 'bn'
                  ? 'এখনও কোনো রিভিউ নেই — প্রথম রিভিউটি আপনি লিখুন!'
                  : 'No reviews yet — Be the first to review this product!'}
              </h3>
              <p className="text-xs text-[#64748B] max-w-md mx-auto">
                {language === 'bn'
                  ? 'এই পণ্যটি সম্পর্কে আপনার অভিজ্ঞতা শেয়ার করুন। অনুমোদনের পর আপনার রিভিউটি এখানে প্রদর্শিত হবে।'
                  : 'Share your honest thoughts on the fabric, fit, and quality. Published reviews appear here once approved.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="p-5 rounded-[18px] border border-[#E2E8F0] bg-white shadow-2xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-[#172033]">
                          {rev.name}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 rounded-full">
                          <ShieldCheck className="w-3 h-3" />
                          {language === 'bn' ? 'ভেরিফায়েড রিভিউ' : 'Verified Review'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        {[1, 2, 3, 4, 5].map((starNum) => (
                          <Star
                            key={starNum}
                            className={`w-3.5 h-3.5 ${
                              starNum <= rev.rating
                                ? 'fill-[#FF8A32] text-[#FF8A32]'
                                : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <time className="text-[11px] font-medium text-[#94A3B8] shrink-0">
                      {formatReviewDate(rev.createdAt)}
                    </time>
                  </div>

                  {/* JSX text node automatically escapes all user text (XSS safe) */}
                  <p className="text-xs sm:text-sm text-[#334155] leading-relaxed whitespace-pre-line break-words">
                    {rev.comment}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Right: Write a Review Form (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-[20px] border border-[#E2E8F0] p-5 sm:p-6 shadow-xs">
          <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-[#F1F5F9]">
            <div className="w-9 h-9 rounded-xl bg-[#FFF0E3] text-[#FF8A32] flex items-center justify-center shrink-0">
              <MessageSquarePlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-[#172033] uppercase">
                Write a Review / রিভিউ লিখুন
              </h3>
              <p className="text-[11px] text-[#64748B]">
                Share your feedback (আপনার অভিজ্ঞতা শেয়ার করুন)
              </p>
            </div>
          </div>

          {submitSuccess && (
            <div
              role="status"
              className="mb-4 p-4 rounded-[14px] bg-[#DCFCE7] border border-[#86EFAC] text-[#15803D] text-xs space-y-1"
            >
              <div className="flex items-center gap-2 font-extrabold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{submitSuccess.messageEn}</span>
              </div>
              <p className="font-bold pl-6">{submitSuccess.messageBn}</p>
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-[14px] bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-xs font-bold flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Star Rating Selector (1-5 Required) */}
            <div>
              <label className="block font-bold text-[#172033] mb-1.5">
                Star Rating / স্টার রেটিং দিন <span className="text-[#FF8A32]">*</span>
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const active = (hoverRating || rating) >= starValue;
                  return (
                    <button
                      key={starValue}
                      type="button"
                      onClick={() => setRating(starValue)}
                      onMouseEnter={() => setHoverRating(starValue)}
                      onMouseLeave={() => setHoverRating(0)}
                      aria-label={`Rate ${starValue} out of 5 stars`}
                      className={`p-2 rounded-xl border transition-all ${
                        active
                          ? 'bg-[#FFF0E3] border-[#FF8A32] text-[#FF8A32] scale-105'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] text-slate-300 hover:border-slate-300'
                      }`}
                    >
                      <Star className={`w-5 h-5 ${active ? 'fill-current' : ''}`} />
                    </button>
                  );
                })}
                {rating > 0 && (
                  <span className="ml-2 text-xs font-extrabold text-[#FF8A32]">
                    {rating} / 5
                  </span>
                )}
              </div>
            </div>

            {/* Name (Required) */}
            <div>
              <label className="block font-bold text-[#172033] mb-1">
                Your Name / আপনার নাম <span className="text-[#FF8A32]">*</span>
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Showrav Islam / যেমন: সৌরভ ইসলাম"
                className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#FF8A32] outline-none text-xs text-[#172033]"
              />
            </div>

            {/* Comment (Required, 10-1000 chars) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-[#172033]">
                  Review Comment / আপনার মতামত <span className="text-[#FF8A32]">*</span>
                </label>
                <span
                  className={`text-[10px] font-semibold ${
                    comment.trim().length > 0 && comment.trim().length < 10
                      ? 'text-[#DC2626]'
                      : 'text-[#94A3B8]'
                  }`}
                >
                  {comment.length} / 1000 (min 10)
                </span>
              </div>
              <textarea
                rows={4}
                required
                minLength={10}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write about fabric quality, fit, and comfort (১০ থেকে ১০০০ অক্ষরের মধ্যে আপনার মতামত লিখুন)..."
                className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#FF8A32] outline-none text-xs text-[#172033] resize-y"
              />
            </div>

            {/* Optional Phone / Order Number (Never shown publicly) */}
            <div>
              <label className="block font-bold text-[#172033] mb-1">
                Phone or Order Number (Optional) / ফোন বা অর্ডার নম্বর (ঐচ্ছিক)
              </label>
              <input
                type="text"
                maxLength={80}
                value={phoneOrOrderNumber}
                onChange={(e) => setPhoneOrOrderNumber(e.target.value)}
                placeholder="e.g. 017XXXXXXXX or #RCK-..."
                className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#FF8A32] outline-none text-xs text-[#172033]"
              />
              <span className="block text-[10px] text-[#64748B] mt-1">
                Never shown publicly (কখনোই প্রকাশ্যে দেখানো হবে না — শুধুমাত্র যাচাইয়ের জন্য)
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-[14px] bg-[#172033] hover:bg-[#FF8A32] text-white font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {submitting
                  ? 'Submitting... / জমা হচ্ছে...'
                  : 'Submit Review / রিভিউ জমা দিন'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
