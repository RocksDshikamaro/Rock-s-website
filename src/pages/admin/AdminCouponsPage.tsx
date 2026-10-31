/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AdminService } from '../../services/adminService';
import { DbCoupon } from '../../server/db/types';
import { formatPrice } from '../../utils/formatters';
import { Tag, Plus, Edit2, Trash2, CheckCircle2, XCircle, AlertCircle, Calendar } from 'lucide-react';

export const AdminCouponsPage: React.FC = () => {
  const [coupons, setCoupons] = useState<DbCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<DbCoupon | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form fields
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState<number>(10);
  const [minimumOrderAmount, setMinimumOrderAmount] = useState<number>(1000);
  const [maxDiscountAmount, setMaxDiscountAmount] = useState<number | undefined>(500);
  const [usageLimit, setUsageLimit] = useState<number>(100);
  const [active, setActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCoupons = () => {
    setLoading(true);
    AdminService.getCoupons()
      .then((data) => setCoupons(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const openCreateModal = () => {
    setEditingCoupon(null);
    setCode('');
    setDiscountType('percentage');
    setDiscountValue(10);
    setMinimumOrderAmount(1000);
    setMaxDiscountAmount(500);
    setUsageLimit(100);
    setActive(true);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (c: DbCoupon) => {
    setEditingCoupon(c);
    setCode(c.code);
    setDiscountType(c.discountType);
    setDiscountValue(c.discountValue);
    setMinimumOrderAmount(c.minimumOrderAmount);
    setMaxDiscountAmount(c.maximumDiscount);
    setUsageLimit(c.usageLimit || 100);
    setActive(c.active);
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!code.trim()) {
      setError('Promo code is required');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Partial<DbCoupon> = {
        code: code.trim().toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
        minimumOrderAmount: Number(minimumOrderAmount),
        maximumDiscount: maxDiscountAmount ? Number(maxDiscountAmount) : undefined,
        usageLimit: Number(usageLimit),
        active,
      };

      if (editingCoupon) {
        await AdminService.updateCoupon(editingCoupon.id, payload);
      } else {
        await AdminService.createCoupon(payload);
      }

      setModalOpen(false);
      loadCoupons();
    } catch (err: any) {
      setError(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (c: DbCoupon) => {
    setDeletingId(c.id);
    setFeedback(null);
    try {
      await AdminService.deleteCoupon(c.id);
      setCoupons((prev) => prev.filter((item) => item.id !== c.id));
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', message: `Coupon "${c.code}" deleted.` });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete coupon' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#172033] tracking-tight">Coupons & Campaigns</h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Create promotional discount codes with minimum spend thresholds and usage limits.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-[14px] bg-[#FF8A32] hover:bg-[#F47720] text-white font-black text-xs flex items-center gap-2 shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Create Coupon</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-[14px] border text-xs font-bold flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
              : 'bg-[#FEE2E2] border-[#FECACA] text-[#DC2626]'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {feedback.message}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Coupons Table */}
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="w-7 h-7 border-4 border-[#FF8A32] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : coupons.length === 0 ? (
          <div className="p-12 text-center">
            <Tag className="w-10 h-10 text-[#94A3B8] mx-auto mb-2" />
            <p className="text-sm font-bold text-[#172033]">No coupons created yet</p>
            <p className="text-xs text-[#64748B] mt-1">Click the button above to launch your first promotional drop campaign.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B] font-bold border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4">Coupon Code</th>
                  <th>Discount Value</th>
                  <th>Min Order</th>
                  <th>Usage (Used / Limit)</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-[8px] bg-[#FFF0E3] text-[#FF8A32] font-black text-xs uppercase tracking-wider font-mono border border-[#FED7AA]">
                          {c.code}
                        </span>
                      </div>
                    </td>
                    <td className="font-black text-[#172033]">
                      {c.discountType === 'percentage'
                        ? `${c.discountValue}% OFF`
                        : `${formatPrice(c.discountValue, 'en')} OFF`}
                      {c.maximumDiscount && (
                        <span className="block text-[10px] text-[#64748B] font-normal">
                          Max: {formatPrice(c.maximumDiscount, 'en')}
                        </span>
                      )}
                    </td>
                    <td className="font-bold text-[#172033]">
                      {formatPrice(c.minimumOrderAmount, 'en')}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#172033]">{c.usageCount}</span>
                        <span className="text-[#94A3B8]">/</span>
                        <span className="text-[#64748B]">{c.usageLimit}</span>
                      </div>
                      <div className="w-24 h-1.5 bg-[#F1F5F9] rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full bg-[#FF8A32] rounded-full"
                          style={{ width: `${Math.min(100, (c.usageCount / (c.usageLimit || 1)) * 100)}%` }}
                        />
                      </div>
                    </td>
                    <td>
                      {c.active ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#DCFCE7] text-[#16A34A]">
                          <CheckCircle2 className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#F1F5F9] text-[#64748B]">
                          <XCircle className="w-3 h-3" /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="text-[#94A3B8] whitespace-nowrap">
                      {new Date(c.createdAt).toLocaleDateString('en-GB')}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          className="p-1.5 rounded-[10px] hover:bg-[#F1F5F9] text-[#64748B] transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === c.id ? (
                          <div className="inline-flex items-center gap-1 bg-[#FEE2E2] p-1 rounded-[8px] border border-[#FECACA]">
                            <button
                              type="button"
                              disabled={deletingId === c.id}
                              onClick={() => handleDelete(c)}
                              className="px-2 py-1 rounded-[6px] bg-[#DC2626] hover:bg-[#B91C1C] text-white font-black text-[10px]"
                            >
                              {deletingId === c.id ? '...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-1.5 py-1 rounded-[6px] bg-white text-[#64748B] font-bold text-[10px]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(c.id)}
                            className="p-1.5 rounded-[10px] hover:bg-[#FEE2E2] text-[#EF4444] transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-black text-[#172033]">
              {editingCoupon ? 'Edit Coupon' : 'Create New Coupon'}
            </h2>

            {error && (
              <div className="p-3 rounded-[12px] bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#475569] mb-1">Coupon Code (Uppercase)</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. STREET15"
                  className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] uppercase font-mono font-bold bg-[#F8FAFC] focus:bg-white focus:border-[#FF8A32]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#475569] mb-1">Discount Type</label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] font-bold bg-[#F8FAFC]"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (৳)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#475569] mb-1">
                    Value {discountType === 'percentage' ? '(%)' : '(৳)'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] font-bold bg-[#F8FAFC] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#475569] mb-1">Min Order Amount (৳)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={minimumOrderAmount}
                    onChange={(e) => setMinimumOrderAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] font-bold bg-[#F8FAFC] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#475569] mb-1">Max Discount Cap (৳)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    value={maxDiscountAmount ?? ''}
                    onChange={(e) => setMaxDiscountAmount(e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] font-bold bg-[#F8FAFC] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#475569] mb-1">Usage Limit (Global uses)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] font-bold bg-[#F8FAFC] focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="couponActive"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="w-4 h-4 rounded text-[#FF8A32] accent-[#FF8A32]"
                />
                <label htmlFor="couponActive" className="font-bold text-[#172033]">
                  Active (Can be applied by customers at checkout)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-[14px] border border-[#E2E8F0] text-[#64748B] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-[14px] bg-[#FF8A32] hover:bg-[#F47720] text-white font-black"
                >
                  {submitting ? 'Saving...' : editingCoupon ? 'Update Coupon' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
