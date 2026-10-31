/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AdminService } from '../../services/adminService';
import { DbOrder } from '../../server/db/types';
import { formatPrice } from '../../utils/formatters';
import { Search, ShoppingBag, Eye, Truck, CheckCircle2, Clock, AlertCircle, Trash2 } from 'lucide-react';

export const AdminOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<DbOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadOrders = () => {
    setLoading(true);
    AdminService.getOrders({
      search: search.trim(),
      status: statusFilter,
      paymentStatus: paymentFilter,
    })
      .then((res) => setOrders(res.orders))
      .catch((err) => setFeedback({ type: 'error', message: err.message || 'Failed to load orders' }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter, paymentFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadOrders();
  };

  const handleDeleteOrder = async (o: DbOrder) => {
    setDeletingId(o.id);
    setFeedback(null);
    try {
      await AdminService.deleteOrder(o.id);
      setOrders((prev) => prev.filter((item) => item.id !== o.id));
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', message: `Order ${o.orderNumber} deleted.` });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete order' });
    } finally {
      setDeletingId(null);
    }
  };

  const getOrderStatusBadge = (st: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-[#FFF0E3] text-[#FF8A32]',
      confirmed: 'bg-[#DCFCE7] text-[#16A34A]',
      processing: 'bg-[#E0F2FE] text-[#0284C7]',
      shipped: 'bg-[#F3E8FF] text-[#7E22CE]',
      delivered: 'bg-[#DCFCE7] text-[#15803D]',
      cancelled: 'bg-[#FEE2E2] text-[#DC2626]',
      returned: 'bg-[#F1F5F9] text-[#64748B]',
    };
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${styles[st] || 'bg-[#F1F5F9]'}`}>
        {st}
      </span>
    );
  };

  const getPaymentStatusBadge = (st: string) => {
    const styles: Record<string, string> = {
      unpaid: 'text-[#D97706] bg-[#FEF3C7]',
      pending: 'text-[#0284C7] bg-[#E0F2FE]',
      paid: 'text-[#16A34A] bg-[#DCFCE7]',
      failed: 'text-[#DC2626] bg-[#FEE2E2]',
      refunded: 'text-[#64748B] bg-[#F1F5F9]',
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${styles[st] || 'bg-[#F1F5F9]'}`}>
        {st}
      </span>
    );
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FF8A32] bg-[#FFF0E3] px-2.5 py-0.5 rounded-full inline-block mb-1">
            FULFILLMENT
          </span>
          <h1 className="text-2xl font-black text-[#172033] uppercase">Order Management</h1>
          <p className="text-xs text-[#64748B]">Process customer orders, update tracking numbers, and manage cash on delivery.</p>
        </div>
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

      {/* Filter / Search Bar */}
      <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-4 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:max-w-xs">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order #, phone, customer..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] outline-none"
          />
        </form>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] px-3 py-2 outline-none"
          >
            <option value="all">All Order Statuses</option>
            <option value="pending">Pending Confirmation</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] px-3 py-2 outline-none"
          >
            <option value="all">All Payment Statuses</option>
            <option value="unpaid">Unpaid (COD)</option>
            <option value="pending">Pending Gateway</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[18px] border border-[#E2E8F0] overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center text-xs text-[#94A3B8]">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#64748B]">No orders found matching filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F8FAFC] text-[#94A3B8] uppercase text-[10px] font-black border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4">Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Order Status</th>
                  <th>Date</th>
                  <th className="text-right py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-black text-[#172033]">{o.orderNumber}</td>
                    <td>
                      <p className="font-bold text-sm text-[#172033]">{o.customerName}</p>
                      <span className="text-[10px] text-[#64748B]">{o.customerPhone} ({o.district})</span>
                    </td>
                    <td className="text-[#64748B]">
                      {o.items.length} fits
                    </td>
                    <td className="font-black text-[#172033]">
                      {formatPrice(o.totalAmount, 'en')}
                    </td>
                    <td>
                      <div className="space-y-0.5">
                        <span className="block text-[10px] font-bold text-[#172033] uppercase">
                          {o.paymentMethod.toUpperCase()}
                        </span>
                        {getPaymentStatusBadge(o.paymentStatus)}
                        {o.transactionId && (
                          <div className="pt-0.5">
                            <span className="inline-block text-[10px] font-mono font-bold bg-[#FFF0E3] text-[#FF8A32] px-1.5 py-0.5 rounded border border-[#FED7AA]">
                              Trx: {o.transactionId}
                            </span>
                            {o.advanceAmount !== undefined && (
                              <span className="block text-[9px] text-[#64748B]">
                                Adv: ৳{o.advanceAmount} • Due: ৳{o.dueAmount}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>{getOrderStatusBadge(o.orderStatus)}</td>
                    <td className="text-[#94A3B8] whitespace-nowrap">
                      {new Date(o.createdAt).toLocaleDateString('en-GB')}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Link
                          to={`/admin/orders/${o.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[10px] bg-[#E0F2FE] hover:bg-[#bae6fd] text-[#0284C7] font-bold text-xs transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Manage</span>
                        </Link>
                        {confirmDeleteId === o.id ? (
                          <div className="inline-flex items-center gap-1 bg-[#FEE2E2] p-1 rounded-[8px] border border-[#FECACA]">
                            <button
                              type="button"
                              disabled={deletingId === o.id}
                              onClick={() => handleDeleteOrder(o)}
                              className="px-2 py-1 rounded-[6px] bg-[#DC2626] hover:bg-[#B91C1C] text-white font-black text-[10px]"
                            >
                              {deletingId === o.id ? '...' : 'Confirm'}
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
                            onClick={() => setConfirmDeleteId(o.id)}
                            className="p-1.5 rounded-[10px] hover:bg-[#FEE2E2] text-[#EF4444] transition-colors"
                            title="Delete Order"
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
    </div>
  );
};
