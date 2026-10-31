/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AdminService } from '../../services/adminService';
import { DbCustomer, DbOrder } from '../../server/db/types';
import { formatPrice } from '../../utils/formatters';
import { Search, Users, Phone, Mail, MapPin, ShoppingBag, Edit3, Check, X, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AdminCustomersPage: React.FC = () => {
  const [customers, setCustomers] = useState<DbCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<DbCustomer | null>(null);
  const [customerOrders, setCustomerOrders] = useState<DbOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [notesEdit, setNotesEdit] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const loadCustomers = () => {
    setLoading(true);
    AdminService.getCustomers({ search: search.trim() })
      .then((data) => setCustomers(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadCustomers();
  };

  const openCustomerDetails = async (cust: DbCustomer) => {
    setSelectedCustomer(cust);
    setNotesEdit(cust.adminNotes || '');
    setLoadingOrders(true);
    try {
      const res = await AdminService.getCustomer(cust.id);
      setCustomerOrders(res.orders || []);
    } catch (e) {
      console.error(e);
      setCustomerOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  const [notesSaved, setNotesSaved] = useState(false);

  const handleSaveNotes = async () => {
    if (!selectedCustomer) return;
    setSavingNotes(true);
    setNotesSaved(false);
    try {
      const updated = await AdminService.updateCustomerNotes(selectedCustomer.id, notesEdit);
      setSelectedCustomer(updated);
      setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 2500);
    } catch (err: any) {
      console.error(err);
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#172033] tracking-tight">Customer Directory</h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Manage streetwear enthusiasts, review order histories and internal customer notes.
          </p>
        </div>
      </div>

      {/* Search Toolbar */}
      <div className="p-4 bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers by name, phone (e.g. 01712...), or email..."
              className="w-full pl-10 pr-4 py-2 text-xs rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#FF8A32] transition-colors"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2 rounded-[14px] bg-[#172033] hover:bg-black text-white font-black text-xs transition-colors"
          >
            Search
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="w-7 h-7 border-4 border-[#FF8A32] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : customers.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 text-[#94A3B8] mx-auto mb-2" />
            <p className="text-sm font-bold text-[#172033]">No customers found</p>
            <p className="text-xs text-[#64748B] mt-1">Customers are automatically registered upon placing orders.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B] font-bold border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th>Phone Number</th>
                  <th>Email</th>
                  <th>Total Orders</th>
                  <th>Lifetime Spent</th>
                  <th>Last Active</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-black text-[#172033] flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-[10px] bg-[#FFF0E3] text-[#FF8A32] font-black flex items-center justify-center text-xs">
                        {c.displayName ? c.displayName.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div>
                        <span>{c.displayName}</span>
                        {c.adminNotes && (
                          <span className="block text-[10px] text-[#FF8A32] font-semibold truncate max-w-[150px]">
                            Note: {c.adminNotes}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="font-bold text-[#172033]">{c.phone}</td>
                    <td className="text-[#64748B]">{c.email || '—'}</td>
                    <td className="font-black text-[#172033]">{c.totalOrders}</td>
                    <td className="font-black text-[#FF8A32]">{formatPrice(c.totalSpent, 'en')}</td>
                    <td className="text-[#94A3B8]">
                      {c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleDateString('en-GB') : '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => openCustomerDetails(c)}
                        className="px-3 py-1.5 rounded-[10px] bg-[#E0F2FE] hover:bg-[#bae6fd] text-[#0284C7] font-bold text-xs transition-colors"
                      >
                        View Profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Details Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[14px] bg-[#FF8A32] text-white font-black flex items-center justify-center text-base">
                  {selectedCustomer.displayName ? selectedCustomer.displayName.charAt(0).toUpperCase() : 'U'}
                </div>
                <div>
                  <h2 className="text-lg font-black text-[#172033]">{selectedCustomer.displayName}</h2>
                  <p className="text-xs text-[#64748B]">Customer ID: {selectedCustomer.id}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-[10px] hover:bg-[#F1F5F9] text-[#64748B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-[14px] bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-[11px] text-[#64748B] block">Total Orders</span>
                <span className="text-lg font-black text-[#172033]">{selectedCustomer.totalOrders}</span>
              </div>
              <div className="p-3 rounded-[14px] bg-[#FFF0E3] border border-[#FED7AA]">
                <span className="text-[11px] text-[#C2410C] block">Total Spent</span>
                <span className="text-lg font-black text-[#FF8A32]">
                  {formatPrice(selectedCustomer.totalSpent, 'en')}
                </span>
              </div>
              <div className="p-3 rounded-[14px] bg-[#E0F2FE] border border-[#BAE6FD]">
                <span className="text-[11px] text-[#0369A1] block">Customer Phone</span>
                <span className="text-xs font-black text-[#0284C7] mt-1 block">
                  {selectedCustomer.phone}
                </span>
              </div>
            </div>

            {/* Saved Addresses */}
            <div>
              <h3 className="text-xs font-black text-[#172033] uppercase mb-2 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FF8A32]" />
                Delivery Address on Record
              </h3>
              <div className="space-y-2">
                {selectedCustomer.addressLine ? (
                  <div className="p-3 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                    <p className="font-bold text-[#172033]">{selectedCustomer.addressLine}</p>
                    <p className="text-[#64748B]">{selectedCustomer.city || ''} {selectedCustomer.district || ''}</p>
                  </div>
                ) : (
                  <p className="text-xs text-[#94A3B8]">No shipping address stored yet.</p>
                )}
              </div>
            </div>

            {/* Admin Notes */}
            <div>
              <h3 className="text-xs font-black text-[#172033] uppercase mb-1.5 flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5 text-[#38BDF8]" />
                Internal Admin Notes (VIP status, preferences, courier remarks)
              </h3>
              <div className="flex gap-2">
                <textarea
                  value={notesEdit}
                  onChange={(e) => setNotesEdit(e.target.value)}
                  rows={2}
                  placeholder="e.g. Requested evening delivery, trusted customer, always confirms quickly."
                  className="w-full p-2.5 rounded-[14px] border border-[#E2E8F0] text-xs bg-[#F8FAFC] focus:bg-white focus:border-[#FF8A32]"
                />
              </div>
              <div className="flex justify-end mt-2">
                <button
                  onClick={handleSaveNotes}
                  disabled={savingNotes}
                  className="px-4 py-1.5 rounded-[10px] bg-[#172033] hover:bg-black text-white font-bold text-xs flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  {savingNotes ? 'Saving...' : 'Update Notes'}
                </button>
              </div>
            </div>

            {/* Order History */}
            <div>
              <h3 className="text-xs font-black text-[#172033] uppercase mb-2 flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-[#FF8A32]" />
                Customer Orders ({customerOrders.length})
              </h3>
              {loadingOrders ? (
                <div className="py-4 text-center text-xs text-[#64748B]">Loading orders...</div>
              ) : customerOrders.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">No orders found for this customer.</p>
              ) : (
                <div className="divide-y divide-[#F1F5F9] border border-[#E2E8F0] rounded-[14px] overflow-hidden">
                  {customerOrders.map((ord) => (
                    <div key={ord.id} className="p-3 flex items-center justify-between text-xs hover:bg-[#F8FAFC]">
                      <div>
                        <span className="font-black text-[#172033]">{ord.orderNumber}</span>
                        <span className="text-[10px] text-[#64748B] ml-2">
                          {new Date(ord.createdAt).toLocaleDateString('en-GB')}
                        </span>
                        <span className="block text-[11px] text-[#475569]">
                          {ord.items.length} items • {ord.district}
                        </span>
                      </div>
                      <div className="text-right flex items-center gap-3">
                        <div>
                          <span className="font-black text-[#172033] block">
                            {formatPrice(ord.totalAmount, 'en')}
                          </span>
                          <span className="text-[10px] uppercase font-bold text-[#FF8A32]">
                            {ord.orderStatus}
                          </span>
                        </div>
                        <Link
                          to={`/admin/orders/${ord.id}`}
                          className="px-2 py-1 rounded-[8px] bg-[#E0F2FE] text-[#0284C7] font-bold text-[10px]"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
