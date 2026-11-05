/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { AdminService } from '../../services/adminService';
import { DbProduct, DbReview, ReviewStatus } from '../../server/db/types';
import {
  Star,
  CheckCircle2,
  EyeOff,
  Eye,
  Trash2,
  Search,
  Filter,
  AlertCircle,
  MessageSquare,
  Clock,
  ShieldCheck,
  Phone,
  RefreshCw,
  Plus,
  X,
  Sparkles,
  Calendar,
} from 'lucide-react';

const REVIEW_TEMPLATES = [
  {
    label: 'Fabric & GSM (ফেব্রিক ও জিএসএম)',
    name: 'শাহরিয়ার আহমেদ',
    rating: 5,
    comment: 'হুদির ফ্যাব্রিক এবং জিএসএম কোয়ালিটি অসাধারণ! উইন্টারে পরার জন্য একদম পারফেক্ট ও কম্ফোর্টেবল।',
  },
  {
    label: 'Fast Delivery (দ্রুত ডেলিভারি)',
    name: 'তানভীর রহমান',
    rating: 5,
    comment: 'অর্ডার করার মাত্র ২ দিনের মধ্যে ডেলিভারি পেয়েছি। প্যাকেজিং এবং স্টিকারগুলো খুব সুন্দর ছিল।',
  },
  {
    label: 'Drop Shoulder Fit (ওভারসাইজড ফিট)',
    name: 'সাদমান ইসলাম',
    rating: 5,
    comment: 'ড্রপ শোল্ডার ওভারসাইজড কাটিংটা সেই লেভেলের হয়েছে। স্লিভ এবং চেস্ট ফিটিং একদম নিখুঁত।',
  },
  {
    label: 'Print Quality (প্রিন্ট কোয়ালিটি)',
    name: 'Farhan Kabir',
    rating: 5,
    comment: 'The graphic print quality is top-notch! Washed twice already, no fading or cracking at all.',
  },
  {
    label: 'Cargo Pants (কার্গো প্যান্ট)',
    name: 'মাহমুদুল হাসান',
    rating: 5,
    comment: 'কার্গোর মেটেরিয়াল এবং পকেট ডিটেইলিং চমৎকার। সাইজ চার্ট মিলিয়ে অর্ডার করেছিলাম, একদম নিখুঁত হয়েছে।',
  },
];

export const AdminReviewsPage: React.FC = () => {
  const [reviews, setReviews] = useState<DbReview[]>([]);
  const [products, setProducts] = useState<DbProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [productFilter, setProductFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Counts & Settings
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [publishedCount, setPublishedCount] = useState<number>(0);
  const [hiddenCount, setHiddenCount] = useState<number>(0);
  const [reviewApprovalRequired, setReviewApprovalRequired] = useState<boolean>(true);
  const [togglingSetting, setTogglingSetting] = useState<boolean>(false);

  // Per-review action loading & delete confirmation
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add Review Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [newProductId, setNewProductId] = useState<string>('');
  const [newRating, setNewRating] = useState<number>(5);
  const [newName, setNewName] = useState<string>('');
  const [newComment, setNewComment] = useState<string>('');
  const [newPhoneOrOrderNumber, setNewPhoneOrOrderNumber] = useState<string>('');
  const [newStatus, setNewStatus] = useState<ReviewStatus>('published');
  const [newDate, setNewDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [isSubmittingNewReview, setIsSubmittingNewReview] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [reviewsRes, productsRes] = await Promise.all([
        AdminService.getReviews({
          status: statusFilter,
          productId: productFilter,
          search: searchQuery,
        }),
        AdminService.getProducts({ status: 'all' }).catch(() => ({ products: [] })),
      ]);

      setReviews(Array.isArray(reviewsRes.reviews) ? reviewsRes.reviews : []);
      setPendingCount(reviewsRes.pendingCount ?? 0);
      setPublishedCount(reviewsRes.publishedCount ?? 0);
      setHiddenCount(reviewsRes.hiddenCount ?? 0);
      setReviewApprovalRequired(reviewsRes.reviewApprovalRequired !== false);

      if (productsRes && Array.isArray(productsRes.products)) {
        setProducts(productsRes.products);
      }

      window.dispatchEvent(
        new CustomEvent('rocks:reviews-updated', {
          detail: { pendingCount: reviewsRes.pendingCount ?? 0 },
        })
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to load customer reviews.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, productFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleToggleApprovalSetting = async () => {
    const nextValue = !reviewApprovalRequired;
    setTogglingSetting(true);
    setError(null);
    try {
      const res = await AdminService.updateReviewApprovalSetting(nextValue);
      setReviewApprovalRequired(res.reviewApprovalRequired);
      showNotice(
        res.reviewApprovalRequired
          ? 'Review Approval is now ON: New customer reviews will be saved as Pending until you approve them.'
          : 'Review Approval is now OFF: New customer reviews will be published immediately.'
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to update Review Approval setting.');
    } finally {
      setTogglingSetting(false);
    }
  };

  const handleStatusChange = async (review: DbReview, nextStatus: ReviewStatus) => {
    setActionLoadingId(review.id);
    setError(null);
    try {
      const res = await AdminService.updateReviewStatus(review.id, nextStatus);
      showNotice(
        `Review by "${review.name}" marked as ${nextStatus.toUpperCase()}. Product rating is now ${res.averageRating.toFixed(1)} (${res.reviewCount} published).`
      );
      await loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to update review status.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteReview = async (review: DbReview) => {
    setActionLoadingId(review.id);
    setError(null);
    try {
      const res = await AdminService.deleteReview(review.id);
      setConfirmDeleteId(null);
      showNotice(
        `Deleted review by "${review.name}". Product rating recalculated to ${res.averageRating.toFixed(1)} (${res.reviewCount} published).`
      );
      await loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete review.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleOpenAddModal = (initialProdId?: string) => {
    setNewProductId(initialProdId || (products[0]?.id ?? ''));
    setNewRating(5);
    setNewName('');
    setNewComment('');
    setNewPhoneOrOrderNumber('');
    setNewStatus('published');
    setNewDate(new Date().toISOString().split('T')[0]);
    setModalError(null);
    setIsAddModalOpen(true);
  };

  const handleApplyTemplate = (tmpl: (typeof REVIEW_TEMPLATES)[number]) => {
    setNewName(tmpl.name);
    setNewRating(tmpl.rating);
    setNewComment(tmpl.comment);
  };

  const handleCreateReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductId) {
      setModalError('Please select a product.');
      return;
    }
    if (!newName.trim() || newName.trim().length < 2) {
      setModalError('Reviewer name must be at least 2 characters.');
      return;
    }
    if (!newComment.trim() || newComment.trim().length < 5) {
      setModalError('Review comment must be at least 5 characters.');
      return;
    }

    setIsSubmittingNewReview(true);
    setModalError(null);
    try {
      const isoDate = newDate ? `${newDate}T12:00:00.000Z` : undefined;
      const res = await AdminService.createReviewAsAdmin({
        productId: newProductId,
        rating: newRating,
        name: newName.trim(),
        comment: newComment.trim(),
        phoneOrOrderNumber: newPhoneOrOrderNumber.trim() || undefined,
        status: newStatus,
        createdAt: isoDate,
      });

      setIsAddModalOpen(false);
      showNotice(
        `Review for "${res.review.productName || 'product'}" added successfully (${newStatus.toUpperCase()})! Store rating is now ${res.averageRating.toFixed(1)} (${res.reviewCount} published).`
      );
      await loadData();
    } catch (err: any) {
      setModalError(err?.message || 'Failed to create review.');
    } finally {
      setIsSubmittingNewReview(false);
    }
  };

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return d.toLocaleString('en-GB', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6 max-w-6xl pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FF8A32] bg-[#FFF0E3] px-2.5 py-0.5 rounded-full inline-block mb-1">
            MODERATION &amp; TRUST
          </span>
          <h1 className="text-2xl font-black text-[#172033] tracking-tight uppercase">
            Customer Reviews (কাস্টমার রিভিউ)
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Approve, hide, or delete customer reviews. Product ratings and counts update automatically from published reviews only.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => handleOpenAddModal()}
            className="px-4 py-2 rounded-[12px] bg-[#FF8A32] hover:bg-[#E57622] text-white text-xs font-black flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Review (রিভিউ যোগ করুন)</span>
          </button>

          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="px-4 py-2 rounded-[12px] bg-white border border-[#E2E8F0] hover:bg-slate-50 text-xs font-bold text-[#172033] flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#FF8A32]' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Review Approval Setting Card */}
      <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#FF8A32]" />
            <h2 className="text-sm font-black text-[#172033] uppercase">
              Review Approval (রিভিউ অনুমোদন সেটিং)
            </h2>
            <span
              className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                reviewApprovalRequired
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {reviewApprovalRequired ? 'ON (Default — Hold as Pending)' : 'OFF (Auto-Publish)'}
            </span>
          </div>
          <p className="text-xs text-[#64748B]">
            {reviewApprovalRequired
              ? 'New customer reviews are saved as "pending" and stay hidden from the storefront until you approve them.'
              : 'New customer reviews are published immediately to the storefront without waiting for manual approval.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={reviewApprovalRequired}
            disabled={togglingSetting}
            onClick={handleToggleApprovalSetting}
            className={`relative inline-flex h-7 w-13 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
              reviewApprovalRequired ? 'bg-[#FF8A32]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                reviewApprovalRequired ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
          <span className="text-xs font-extrabold text-[#172033]">
            {reviewApprovalRequired ? 'Approval Required (ON)' : 'Auto-Publish (OFF)'}
          </span>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setStatusFilter('pending')}
          className={`p-4 rounded-[18px] border text-left transition-all cursor-pointer ${
            statusFilter === 'pending'
              ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-200'
              : 'bg-white border-[#E2E8F0] hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between text-amber-600 mb-1">
            <span className="text-[11px] font-extrabold uppercase">Pending Approval</span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-[#172033]">{pendingCount}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('published')}
          className={`p-4 rounded-[18px] border text-left transition-all cursor-pointer ${
            statusFilter === 'published'
              ? 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-200'
              : 'bg-white border-[#E2E8F0] hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between text-emerald-600 mb-1">
            <span className="text-[11px] font-extrabold uppercase">Published</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-[#172033]">{publishedCount}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('hidden')}
          className={`p-4 rounded-[18px] border text-left transition-all cursor-pointer ${
            statusFilter === 'hidden'
              ? 'bg-slate-100 border-slate-300 ring-2 ring-slate-200'
              : 'bg-white border-[#E2E8F0] hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-600 mb-1">
            <span className="text-[11px] font-extrabold uppercase">Hidden</span>
            <EyeOff className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-[#172033]">{hiddenCount}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`p-4 rounded-[18px] border text-left transition-all cursor-pointer ${
            statusFilter === 'all'
              ? 'bg-orange-50 border-[#FF8A32] ring-2 ring-orange-100'
              : 'bg-white border-[#E2E8F0] hover:border-[#FF8A32]'
          }`}
        >
          <div className="flex items-center justify-between text-[#FF8A32] mb-1">
            <span className="text-[11px] font-extrabold uppercase">All Reviews</span>
            <MessageSquare className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-[#172033]">
            {pendingCount + publishedCount + hiddenCount}
          </p>
        </button>
      </div>

      {notice && (
        <div className="p-4 rounded-[16px] bg-[#DCFCE7] border border-[#86EFAC] text-[#15803D] text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-4 rounded-[16px] bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-xs font-bold flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {(['all', 'pending', 'published', 'hidden'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold uppercase transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#172033] text-white'
                  : 'bg-[#F8FAFC] text-[#64748B] hover:bg-slate-200'
              }`}
            >
              {st}
              {st === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 flex-1 md:max-w-xl">
          {/* Product Filter */}
          <div className="relative flex-1">
            <Filter className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              aria-label="Filter by product"
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#172033] outline-none focus:border-[#FF8A32]"
            >
              <option value="all">All Products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, comment, phone/order#..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#172033] outline-none focus:bg-white focus:border-[#FF8A32]"
            />
          </div>
        </div>
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="flex justify-center p-12 bg-white rounded-[20px] border border-[#E2E8F0]">
          <div className="w-8 h-8 border-4 border-[#FF8A32] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-[20px] border border-[#E2E8F0] space-y-2">
          <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-extrabold text-[#172033]">No reviews match the current filter</p>
          <p className="text-xs text-[#64748B]">
            When customers submit reviews on product pages, they will appear here for moderation.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {reviews.map((rev) => {
            const isBusy = actionLoadingId === rev.id;
            const isConfirmingDelete = confirmDeleteId === rev.id;

            return (
              <div
                key={rev.id}
                className="bg-white rounded-[18px] border border-[#E2E8F0] p-5 shadow-2xs flex flex-col lg:flex-row lg:items-start justify-between gap-4"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Status Badge */}
                    {rev.status === 'pending' && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-300">
                        Pending Approval
                      </span>
                    )}
                    {rev.status === 'published' && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-300">
                        Published
                      </span>
                    )}
                    {rev.status === 'hidden' && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-200 text-slate-700 border border-slate-300">
                        Hidden
                      </span>
                    )}

                    {/* Product Name */}
                    <span className="text-xs font-extrabold text-[#FF8A32] bg-[#FFF0E3] px-2.5 py-0.5 rounded-lg">
                      {rev.productName || rev.productId}
                    </span>

                    {/* Date */}
                    <span className="text-[11px] font-medium text-[#94A3B8]">
                      {formatDate(rev.createdAt)}
                    </span>
                  </div>

                  {/* Rating & Customer Info */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= rev.rating
                              ? 'fill-[#FF8A32] text-[#FF8A32]'
                              : 'text-slate-300'
                          }`}
                        />
                      ))}
                      <span className="ml-1 text-xs font-black text-[#172033]">
                        {rev.rating}/5
                      </span>
                    </div>

                    <span className="text-sm font-extrabold text-[#172033]">
                      {rev.name}
                    </span>

                    {rev.phoneOrOrderNumber && (
                      <span
                        title="Private customer phone or order number (never shown publicly)"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0284C7] bg-[#E0F2FE] px-2.5 py-0.5 rounded-md"
                      >
                        <Phone className="w-3 h-3" />
                        <span>Private Phone/Order#: {rev.phoneOrOrderNumber}</span>
                      </span>
                    )}
                  </div>

                  {/* Review Comment */}
                  <p className="text-xs sm:text-sm text-[#334155] leading-relaxed whitespace-pre-line break-words bg-[#F8FAFC] p-3.5 rounded-xl border border-[#F1F5F9]">
                    {rev.comment}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap lg:flex-col items-stretch sm:items-end gap-2 shrink-0">
                  {rev.status !== 'published' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(rev, 'published')}
                      className="px-3.5 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{rev.status === 'hidden' ? 'Unhide & Publish' : 'Approve'}</span>
                    </button>
                  )}

                  {rev.status === 'published' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(rev, 'hidden')}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide</span>
                    </button>
                  )}

                  {rev.status === 'pending' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(rev, 'hidden')}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide</span>
                    </button>
                  )}

                  {!isConfirmingDelete ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(rev.id)}
                      className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-[#DC2626] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 bg-red-50 p-1.5 rounded-xl border border-red-200">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDeleteReview(rev)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white font-extrabold text-[11px] cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 rounded-lg bg-white text-slate-600 hover:bg-slate-100 font-bold text-[11px] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Fake Review Modal */}
      {isAddModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="relative w-full max-w-xl bg-white rounded-[24px] shadow-2xl p-6 sm:p-7 border border-[#E2E8F0] my-8 space-y-5">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#FF8A32] bg-[#FFF0E3] px-2 py-0.5 rounded-full inline-block">
                    MANUAL &amp; TEST REVIEWS
                  </span>
                </div>
                <h3 className="text-xl font-black text-[#172033] tracking-tight uppercase mt-1">
                  Add Review (রিভিউ যোগ করুন)
                </h3>
                <p className="text-xs text-[#64748B]">
                  Create a verified custom review for any product. Ratings and counts update automatically.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Templates */}
            <div className="space-y-1.5 bg-[#F8FAFC] p-3 rounded-2xl border border-[#E2E8F0]">
              <div className="flex items-center gap-1.5 text-xs font-black text-[#172033] uppercase">
                <Sparkles className="w-3.5 h-3.5 text-[#FF8A32]" />
                <span>Quick Templates (১-ক্লিকে রিভিউর নমুনা বসান):</span>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {REVIEW_TEMPLATES.map((tmpl) => (
                  <button
                    key={tmpl.label}
                    type="button"
                    onClick={() => handleApplyTemplate(tmpl)}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-orange-50 border border-[#E2E8F0] hover:border-[#FF8A32] text-[11px] font-bold text-[#334155] hover:text-[#FF8A32] cursor-pointer transition-colors"
                  >
                    + {tmpl.label}
                  </button>
                ))}
              </div>
            </div>

            {modalError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-bold flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleCreateReviewSubmit} className="space-y-4">
              {/* Product Select */}
              <div className="space-y-1">
                <label className="text-xs font-extrabold text-[#172033] uppercase">
                  Select Product (পণ্য নির্বাচন করুন) <span className="text-red-500">*</span>
                </label>
                <select
                  value={newProductId}
                  onChange={(e) => setNewProductId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-xs font-bold text-[#172033] outline-none focus:border-[#FF8A32]"
                >
                  {products.length === 0 && <option value="">No products found</option>}
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.nameBn ? `(${p.nameBn})` : ''} - ৳{p.basePrice}
                    </option>
                  ))}
                </select>
              </div>

              {/* Star Rating Picker */}
              <div className="space-y-1">
                <label className="text-xs font-extrabold text-[#172033] uppercase flex items-center justify-between">
                  <span>
                    Rating (রেটিং) <span className="text-red-500">*</span>
                  </span>
                  <span className="text-[11px] font-black text-[#FF8A32]">
                    {newRating === 5
                      ? '5 Stars — Excellent (অসাধারণ)'
                      : newRating === 4
                      ? '4 Stars — Very Good (খুব ভালো)'
                      : newRating === 3
                      ? '3 Stars — Average (মোটামুটি)'
                      : newRating === 2
                      ? '2 Stars — Below Average'
                      : '1 Star — Poor'}
                  </span>
                </label>
                <div className="flex items-center gap-1.5 p-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setNewRating(s)}
                      className="p-1 rounded-lg hover:scale-110 transition-transform cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          s <= newRating ? 'fill-[#FF8A32] text-[#FF8A32]' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Reviewer Name */}
              <div className="space-y-1">
                <label className="text-xs font-extrabold text-[#172033] uppercase">
                  Reviewer Name (কাস্টমারের নাম) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. শাহরিয়ার আহমেদ / Showrav Islam"
                  maxLength={80}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-xs font-medium text-[#172033] outline-none focus:border-[#FF8A32]"
                />
              </div>

              {/* Review Comment */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-[#172033] uppercase">
                    Review Comment (মন্তব্য / রিভিউ টেক্সট) <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {newComment.length}/1000
                  </span>
                </div>
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={4}
                  maxLength={1000}
                  placeholder="Write customer review text..."
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                />
              </div>

              {/* Date & Optional Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-extrabold text-[#172033] uppercase flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#FF8A32]" />
                    <span>Review Date (তারিখ)</span>
                  </label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-extrabold text-[#172033] uppercase flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-[#FF8A32]" />
                    <span>Phone/Order# (ঐচ্ছিক)</span>
                  </label>
                  <input
                    type="text"
                    value={newPhoneOrOrderNumber}
                    onChange={(e) => setNewPhoneOrOrderNumber(e.target.value)}
                    placeholder="e.g. 01711223344 (গোপন থাকবে)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                  />
                </div>
              </div>

              {/* Status Radio */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-extrabold text-[#172033] uppercase">
                  Initial Status (অবস্থা)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label
                    className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer text-xs font-bold ${
                      newStatus === 'published'
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-[#E2E8F0] bg-white text-[#64748B]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="newReviewStatus"
                      value="published"
                      checked={newStatus === 'published'}
                      onChange={() => setNewStatus('published')}
                      className="accent-emerald-600"
                    />
                    <span>Publish Immediately (সরাসরি প্রকাশ)</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer text-xs font-bold ${
                      newStatus === 'pending'
                        ? 'border-amber-500 bg-amber-50 text-amber-800'
                        : 'border-[#E2E8F0] bg-white text-[#64748B]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="newReviewStatus"
                      value="pending"
                      checked={newStatus === 'pending'}
                      onChange={() => setNewStatus('pending')}
                      className="accent-amber-600"
                    />
                    <span>Save as Pending (পেন্ডিং রাখুন)</span>
                  </label>
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#F1F5F9]">
                <button
                  type="button"
                  disabled={isSubmittingNewReview}
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  Cancel (বাতিল)
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingNewReview}
                  className="px-5 py-2.5 rounded-xl bg-[#FF8A32] hover:bg-[#E57622] text-white text-xs font-black flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-colors shadow-xs"
                >
                  {isSubmittingNewReview ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving Review...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Create Review (রিভিউ যুক্ত করুন)</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
