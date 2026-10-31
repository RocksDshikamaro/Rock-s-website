/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AdminService } from '../../services/adminService';
import { formatPrice } from '../../utils/formatters';
import {
  ShoppingBag,
  Clock,
  Truck,
  TrendingUp,
  Shirt,
  AlertTriangle,
  PackageX,
  Plus,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AdminService.getMetrics()
      .then((m) => setMetrics(m))
      .catch((err) => console.error('Failed to load metrics:', err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse text-left">
        <div className="h-8 w-48 bg-[#E2E8F0] rounded-md" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-[#E2E8F0] rounded-[18px]" />
          ))}
        </div>
      </div>
    );
  }

  const cards = [
    {
      title: 'Total Gross Revenue',
      value: formatPrice(metrics?.totalRevenue || 0, 'en'),
      subtext: 'From verified orders',
      icon: <TrendingUp className="w-5 h-5 text-[#16A34A]" />,
      bg: 'bg-[#DCFCE7]/50',
    },
    {
      title: 'Total Orders',
      value: metrics?.totalOrders || 0,
      subtext: `${metrics?.pendingOrders || 0} awaiting confirmation`,
      icon: <ShoppingBag className="w-5 h-5 text-[#FF8A32]" />,
      bg: 'bg-[#FFF0E3]',
    },
    {
      title: 'Active Products',
      value: `${metrics?.activeProducts || 0} / ${metrics?.totalProducts || 0}`,
      subtext: 'Catalog items published',
      icon: <Shirt className="w-5 h-5 text-[#0284C7]" />,
      bg: 'bg-[#E0F2FE]',
    },
    {
      title: 'Low Stock Alerts',
      value: metrics?.lowStockProducts || 0,
      subtext: `${metrics?.outOfStockProducts || 0} currently out of stock`,
      icon: <AlertTriangle className="w-5 h-5 text-[#D97706]" />,
      bg: 'bg-[#FEF3C7]',
    },
  ];

  return (
    <div className="space-y-8 text-left">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FF8A32] bg-[#FFF0E3] px-2.5 py-0.5 rounded-full inline-block mb-1">
            CONTROL CENTER
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#172033] uppercase">
            OPERATIONS DASHBOARD
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Real-time Bangladesh store telemetry, sales, and fulfillment state.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/admin/products/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] bg-[#FF8A32] hover:bg-[#F47720] text-white text-xs font-bold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </Link>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] bg-white border border-[#E2E8F0] hover:border-[#172033] text-[#172033] text-xs font-bold transition-all"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Manage Orders</span>
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {cards.map((c, i) => (
          <div
            key={i}
            className="bg-white rounded-[18px] border border-[#E2E8F0] p-5 shadow-xs flex items-start justify-between"
          >
            <div>
              <p className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider">{c.title}</p>
              <h3 className="text-2xl font-black text-[#172033] mt-1">{c.value}</h3>
              <p className="text-xs text-[#64748B] mt-1 font-medium">{c.subtext}</p>
            </div>
            <div className={`p-3 rounded-[14px] ${c.bg} shrink-0`}>{c.icon}</div>
          </div>
        ))}
      </div>

      {/* Middle Section: Recent Order Feed & Inventory Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders List */}
        <div className="lg:col-span-8 bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
            <h3 className="font-extrabold text-sm uppercase text-[#172033]">
              Recent Order Inflow
            </h3>
            <Link
              to="/admin/orders"
              className="text-xs font-bold text-[#FF8A32] hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!metrics?.recentOrders || metrics.recentOrders.length === 0 ? (
            <p className="text-xs text-[#94A3B8] py-8 text-center">No orders registered yet.</p>
          ) : (
            <div className="divide-y divide-[#F1F5F9] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[#94A3B8] uppercase font-bold text-[10px]">
                  <tr>
                    <th className="py-2.5">Order #</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {metrics.recentOrders.map((ord: any) => (
                    <tr key={ord.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 font-bold text-[#172033]">
                        <div>{ord.orderNumber}</div>
                        {ord.transactionId && (
                          <span className="inline-block text-[9px] font-mono font-bold bg-[#FFF0E3] text-[#FF8A32] px-1.5 py-0.2 rounded border border-[#FED7AA]">
                            Trx: {ord.transactionId}
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="font-semibold block">{ord.customerName}</span>
                        <span className="text-[10px] text-[#94A3B8]">{ord.district}</span>
                      </td>
                      <td className="text-[#64748B]">{ord.items.length} fits</td>
                      <td className="font-black text-[#172033]">{formatPrice(ord.totalAmount, 'en')}</td>
                      <td>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            ord.orderStatus === 'shipped'
                              ? 'bg-[#E0F2FE] text-[#0284C7]'
                              : ord.orderStatus === 'confirmed'
                              ? 'bg-[#DCFCE7] text-[#16A34A]'
                              : 'bg-[#FFF0E3] text-[#FF8A32]'
                          }`}
                        >
                          {ord.orderStatus}
                        </span>
                      </td>
                      <td>
                        <Link
                          to={`/admin/orders/${ord.id}`}
                          className="font-bold text-[#38BDF8] hover:underline"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Hub Navigation Cards */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-5 shadow-xs space-y-3">
            <h4 className="font-extrabold text-xs text-[#172033] uppercase">Operational Short-cuts</h4>
            <div className="space-y-2 text-xs">
              <Link
                to="/admin/inventory?lowStockOnly=true"
                className="flex items-center justify-between p-3 rounded-[12px] bg-[#FEF3C7]/40 hover:bg-[#FEF3C7] text-[#92400E] font-bold transition-colors"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                  <span>Check Low Stock Items ({metrics?.lowStockProducts || 0})</span>
                </div>
                <ChevronRight className="w-4 h-4" />
              </Link>

              <Link
                to="/admin/media"
                className="flex items-center justify-between p-3 rounded-[12px] bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#172033] font-bold transition-colors"
              >
                <span>Import Mockups from Google Drive</span>
                <ChevronRight className="w-4 h-4" />
              </Link>

              <Link
                to="/admin/settings"
                className="flex items-center justify-between p-3 rounded-[12px] bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#172033] font-bold transition-colors"
              >
                <span>Configure Delivery Fees & Threshold</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="p-4 rounded-[18px] bg-[#172033] text-white text-xs space-y-2">
            <h4 className="font-extrabold text-[#FF8A32] uppercase">Part 2 Backend Active</h4>
            <p className="text-[#94A3B8] text-[11px] leading-relaxed">
              Express backend & persistent database running with server-authoritative stock, orders, and bcrypt admin sessions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

function ChevronRight(props: any) {
  return (
    <svg {...props} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
