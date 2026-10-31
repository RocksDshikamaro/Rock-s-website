/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AdminService } from '../../services/adminService';
import { DbOrder } from '../../server/db/types';
import { formatPrice } from '../../utils/formatters';
import {
  ArrowLeft,
  Truck,
  CreditCard,
  User,
  Clock,
  CheckCircle2,
  AlertCircle,
  Package,
  Calendar,
  Save,
  FileText,
  Copy,
  MessageCircle,
  Check,
  Trash2,
} from 'lucide-react';

export const AdminOrderDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<DbOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Status edit state
  const [newStatus, setNewStatus] = useState<string>('');
  const [statusNote, setStatusNote] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedTrx, setCopiedTrx] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchOrder = () => {
    if (!id) return;
    setLoading(true);
    AdminService.getOrder(id)
      .then((ord) => {
        setOrder(ord);
        setNewStatus(ord.orderStatus);
        setPaymentStatus(ord.paymentStatus);
        setTrackingNumber(ord.trackingNumber || '');
      })
      .catch((err) => setError(err.message || 'Order not found'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSavingStatus(true);
    setSaveSuccess(false);
    setActionError(null);
    try {
      if (newStatus !== order.orderStatus || trackingNumber !== order.trackingNumber || statusNote) {
        await AdminService.updateOrderStatus(order.id, newStatus, statusNote, trackingNumber);
      }
      if (paymentStatus !== order.paymentStatus) {
        await AdminService.updatePaymentStatus(order.id, paymentStatus);
      }
      setStatusNote('');
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      fetchOrder();
    } catch (err: any) {
      setActionError(err.message || 'Failed to update order');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleDeleteOrder = async () => {
    if (!order) return;
    setDeleting(true);
    setActionError(null);
    try {
      await AdminService.deleteOrder(order.id);
      navigate('/admin/orders');
    } catch (err: any) {
      setActionError(err.message || 'Failed to delete order');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-[#FF8A32] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="p-8 text-center bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm max-w-lg mx-auto">
        <AlertCircle className="w-12 h-12 text-[#EF4444] mx-auto mb-3" />
        <h2 className="text-xl font-black text-[#172033] mb-2">Order Not Found</h2>
        <p className="text-sm text-[#64748B] mb-6">{error || 'Could not locate order with ID ' + id}</p>
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[14px] bg-[#172033] text-white font-bold text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Orders
        </Link>
      </div>
    );
  }

  const getOrderStatusBadge = (st: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-[#FFF0E3] text-[#FF8A32] border-[#FED7AA]',
      confirmed: 'bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]',
      processing: 'bg-[#E0F2FE] text-[#0284C7] border-[#BAE6FD]',
      shipped: 'bg-[#F3E8FF] text-[#7E22CE] border-[#E9D5FF]',
      delivered: 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]',
      cancelled: 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]',
      returned: 'bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0]',
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-black uppercase border ${styles[st] || 'bg-slate-100'}`}>
        {st}
      </span>
    );
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/orders"
            className="p-2.5 rounded-[14px] border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#64748B] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black text-[#172033] tracking-tight">
                Order {order.orderNumber}
              </h1>
              {getOrderStatusBadge(order.orderStatus)}
            </div>
            <p className="text-xs text-[#64748B] mt-0.5 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5" />
              Placed on {new Date(order.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-[14px] border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#172033] font-bold text-xs flex items-center gap-2 shadow-sm transition-colors"
          >
            <FileText className="w-4 h-4 text-[#64748B]" />
            Print Invoice
          </button>
          {confirmDelete ? (
            <div className="inline-flex items-center gap-1.5 bg-[#FEE2E2] px-2.5 py-1.5 rounded-[14px] border border-[#FECACA]">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteOrder}
                className="px-2.5 py-1 rounded-[8px] bg-[#DC2626] hover:bg-[#B91C1C] text-white font-black text-xs"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2 py-1 rounded-[8px] bg-white text-[#64748B] font-bold text-xs"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="px-3.5 py-2 rounded-[14px] border border-[#FECACA] bg-[#FEE2E2] hover:bg-[#FECACA] text-[#DC2626] font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Delete Order
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="p-4 rounded-[16px] bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-sm font-bold flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          {actionError}
        </div>
      )}

      {saveSuccess && (
        <div className="p-4 rounded-[16px] bg-[#DCFCE7] border border-[#86EFAC] text-[#16A34A] text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          Order status updated and audit logged successfully!
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols): Items & Pricing */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items Table */}
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6 overflow-hidden">
            <h2 className="text-base font-black text-[#172033] mb-4 flex items-center gap-2">
              <Package className="w-4 h-4 text-[#FF8A32]" />
              Ordered Items ({order.items.length})
            </h2>

            <div className="divide-y divide-[#F1F5F9]">
              {order.items.map((item, idx) => (
                <div key={idx} className="py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.imageUrl || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=150&q=80'}
                      alt={item.productName}
                      className="w-16 h-16 rounded-[14px] object-cover bg-[#F8FAFC] border border-[#E2E8F0] flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-black text-sm text-[#172033] truncate">{item.productName}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="px-2 py-0.5 rounded-[6px] bg-[#F1F5F9] text-[#475569] text-[11px] font-bold">
                          Size: {item.size}
                        </span>
                        <span className="px-2 py-0.5 rounded-[6px] bg-[#F1F5F9] text-[#475569] text-[11px] font-bold">
                          Color: {item.color}
                        </span>
                        <span className="text-xs text-[#94A3B8]">x{item.quantity}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <p className="font-black text-sm text-[#172033]">
                      {formatPrice(item.unitPrice * item.quantity, 'en')}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {formatPrice(item.unitPrice, 'en')} each
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Price Calculations */}
            <div className="border-t border-[#E2E8F0] mt-6 pt-4 space-y-2">
              <div className="flex justify-between text-xs text-[#64748B]">
                <span>Items Subtotal</span>
                <span className="font-bold text-[#172033]">{formatPrice(order.subtotal, 'en')}</span>
              </div>
              {order.deliveryCharge > 0 && (
                <div className="flex justify-between text-xs text-[#64748B]">
                  <span>Delivery Charge ({order.district})</span>
                  <span className="font-bold text-[#172033]">{formatPrice(order.deliveryCharge, 'en')}</span>
                </div>
              )}
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-xs text-[#16A34A]">
                  <span>Promo Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span className="font-bold">-{formatPrice(order.discountAmount, 'en')}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-[#172033] border-t border-[#F1F5F9] pt-3">
                <span>Grand Total</span>
                <span className="text-[#FF8A32]">{formatPrice(order.totalAmount, 'en')}</span>
              </div>
            </div>
          </div>

          {/* Timeline / History */}
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6">
            <h2 className="text-base font-black text-[#172033] mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#38BDF8]" />
              Order Status Audit Trail
            </h2>

            {order.statusHistory && order.statusHistory.length > 0 ? (
              <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E2E8F0]">
                {order.statusHistory.map((step, idx) => (
                  <div key={idx} className="relative">
                    <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full border-2 border-white bg-[#FF8A32] shadow-sm"></div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-xs uppercase text-[#172033]">
                          {step.status}
                        </span>
                        <span className="text-[10px] text-[#94A3B8]">
                          {new Date(step.timestamp).toLocaleString('en-GB')}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        By <span className="font-bold text-[#172033]">{step.updatedBy}</span>
                      </p>
                      {step.note && (
                        <p className="text-xs bg-[#F8FAFC] p-2.5 rounded-[10px] border border-[#E2E8F0] text-[#334155] mt-1.5 italic">
                          "{step.note}"
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#94A3B8]">No history recorded yet.</p>
            )}
          </div>
        </div>

        {/* Right Column (1 col): Controls & Customer Info */}
        <div className="space-y-6">
          {/* Action / Status Control */}
          <form onSubmit={handleUpdateStatus} className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6 space-y-4">
            <h2 className="text-base font-black text-[#172033]">Update Order Fulfillment</h2>

            <div>
              <label className="block text-xs font-bold text-[#475569] mb-1">Fulfillment Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] text-sm font-bold bg-[#F8FAFC] focus:border-[#FF8A32] focus:bg-white transition-colors"
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing (Packing)</option>
                <option value="shipped">Shipped (With Courier)</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
                <option value="returned">Returned</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] mb-1">Payment Status</label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] text-sm font-bold bg-[#F8FAFC] focus:border-[#FF8A32] focus:bg-white transition-colors"
              >
                <option value="unpaid">Unpaid (Cash on Delivery)</option>
                <option value="pending">Payment Pending</option>
                <option value="paid">Paid</option>
                <option value="refunded">Refunded</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] mb-1">Courier Tracking ID</label>
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="e.g. STEADFAST-99482 or PATHAO-4821"
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] text-sm bg-[#F8FAFC] focus:border-[#FF8A32] focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] mb-1">Status Note (Optional)</label>
              <textarea
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                rows={2}
                placeholder="Reason or dispatch notes..."
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] text-xs bg-[#F8FAFC] focus:border-[#FF8A32] focus:bg-white transition-colors"
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={savingStatus}
              className="w-full py-2.5 rounded-[14px] bg-[#FF8A32] hover:bg-[#F47720] text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {savingStatus ? 'Updating...' : 'Save Updates'}
            </button>
          </form>

          {/* Customer & Shipping Card */}
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6 space-y-4">
            <h2 className="text-base font-black text-[#172033] flex items-center gap-2">
              <User className="w-4 h-4 text-[#FF8A32]" />
              Customer & Delivery
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[#64748B] block font-medium">Customer Name</span>
                <span className="font-bold text-[#172033] text-sm">{order.customerName}</span>
              </div>

              <div>
                <span className="text-[#64748B] block font-medium">Phone Number</span>
                <a
                  href={`tel:${order.customerPhone}`}
                  className="font-black text-[#0284C7] hover:underline text-sm"
                >
                  {order.customerPhone}
                </a>
              </div>

              {order.customerEmail && (
                <div>
                  <span className="text-[#64748B] block font-medium">Email Address</span>
                  <span className="text-[#172033]">{order.customerEmail}</span>
                </div>
              )}

              <div>
                <span className="text-[#64748B] block font-medium">Delivery Region</span>
                <span className="font-bold text-[#172033]">
                  {order.district} ({order.cityOrArea}) — {order.deliveryCharge > 0 ? formatPrice(order.deliveryCharge, 'en') : 'Free Delivery'}
                </span>
              </div>

              <div>
                <span className="text-[#64748B] block font-medium">Shipping Address</span>
                <p className="bg-[#F8FAFC] p-3 rounded-[12px] border border-[#E2E8F0] text-[#334155] leading-relaxed mt-1">
                  {order.shippingAddress}
                </p>
              </div>

              {order.deliveryNotes && (
                <div>
                  <span className="text-[#64748B] block font-medium">Order Instruction / Note</span>
                  <p className="bg-[#FFF0E3] p-3 rounded-[12px] border border-[#FED7AA] text-[#C2410C] mt-1 font-medium">
                    {order.deliveryNotes}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Payment Card with TrxID & Advance Details */}
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6 space-y-4">
            <h2 className="text-base font-black text-[#172033] flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#38BDF8]" />
              Payment Information
            </h2>

            <div className="text-xs space-y-2.5">
              <div className="flex justify-between items-center py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Method</span>
                <span className="font-black uppercase text-[#172033] bg-[#F1F5F9] px-2.5 py-0.5 rounded-md">
                  {order.paymentMethod}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Payment Status</span>
                <span className={`font-black uppercase px-2.5 py-0.5 rounded-full ${
                  order.paymentStatus === 'paid'
                    ? 'bg-[#DCFCE7] text-[#16A34A]'
                    : 'bg-[#FFF0E3] text-[#FF8A32]'
                }`}>
                  {order.paymentStatus}
                </span>
              </div>

              {/* Advance and Due Amounts */}
              <div className="flex justify-between items-center py-1">
                <span className="text-[#64748B]">
                  {order.paymentType === 'advance_50' ? '50% Advance Paid' : (order.paymentType === 'advance_25' ? '25% Advance Paid' : 'Advance Deposit Paid')}
                </span>
                <span className="font-black text-[#FF8A32]">
                  ৳{order.advanceAmount ?? Math.round(order.totalAmount * (order.paymentType === 'advance_50' ? 0.5 : 0.25))}
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-[#64748B]">Due at Delivery</span>
                <span className="font-bold text-[#172033]">
                  ৳{order.dueAmount ?? (order.totalAmount - (order.advanceAmount ?? Math.round(order.totalAmount * (order.paymentType === 'advance_50' ? 0.5 : 0.25))))}
                </span>
              </div>

              {/* TrxID & Sender Phone */}
              {order.transactionId && (
                <div className="p-3 rounded-[12px] bg-[#FFF0E3]/60 border border-[#FED7AA] space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-[#C2410C]">Transaction ID (TrxID)</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(order.transactionId || '');
                        setCopiedTrx(true);
                        setTimeout(() => setCopiedTrx(false), 2000);
                      }}
                      className="text-[10px] text-[#FF8A32] hover:underline font-bold"
                    >
                      {copiedTrx ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="font-mono font-black text-sm text-[#172033] tracking-wider">
                    {order.transactionId}
                  </p>
                  {order.senderPhone && (
                    <p className="text-[11px] text-[#64748B]">
                      Sender Mobile: <strong className="text-[#172033]">{order.senderPhone}</strong>
                    </p>
                  )}
                </div>
              )}

              {/* Customer Direct WhatsApp Link */}
              <a
                href={`https://wa.me/88${order.customerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                  `Hello ${order.customerName}, regarding your ROCK'S order #${order.orderNumber}...`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 p-2.5 rounded-[12px] bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs transition-colors shadow-xs"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Chat with Customer on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
