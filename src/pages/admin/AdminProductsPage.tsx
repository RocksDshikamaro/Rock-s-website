/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AdminService } from '../../services/adminService';
import { DbProduct, DbCategory } from '../../server/db/types';
import { formatPrice } from '../../utils/formatters';
import { Button } from '../../components/ui/Button';
import { Plus, Search, Edit, Trash2, Eye, AlertTriangle, Filter, FileSpreadsheet, CheckCircle2, AlertCircle } from 'lucide-react';

export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<DbProduct[]>([]);
  const [categories, setCategories] = useState<DbCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, cats] = await Promise.all([
        AdminService.getProducts({
          search: search.trim(),
          category: selectedCategory,
          status: selectedStatus,
        }),
        AdminService.getCategories().catch(() => [] as DbCategory[]),
      ]);
      setProducts(Array.isArray(prodRes?.products) ? prodRes.products : []);
      setCategories(Array.isArray(cats) ? cats : []);
    } catch (err: any) {
      console.error(err);
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to load products from server.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCategory, selectedStatus]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleDelete = async (id: string, name: string) => {
    setDeletingId(id);
    setFeedback(null);
    try {
      await AdminService.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', message: `Deleted "${name}" successfully.` });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete product' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FF8A32] bg-[#FFF0E3] px-2.5 py-0.5 rounded-full inline-block mb-1">
            CATALOG
          </span>
          <h1 className="text-2xl font-black text-[#172033] uppercase">Product Management</h1>
          <p className="text-xs text-[#64748B]">Manage streetwear styles, variants, pricing, and stock.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/sheets-import">
            <Button variant="secondary" size="md" leftIcon={<FileSpreadsheet className="w-4 h-4 text-[#FF8A32]" />}>
              Google Sheets Import
            </Button>
          </Link>
          <Link to="/admin/products/new">
            <Button variant="primary" size="md" leftIcon={<Plus className="w-4 h-4" />}>
              Create Product
            </Button>
          </Link>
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

      {/* Warning Banner for Legacy Base64 Images (needsImageMigration: true) */}
      {products.some((p) => p.needsImageMigration) && (
        <div
          role="alert"
          className="p-4 rounded-[14px] bg-[#FEF3C7] border border-[#F59E0B]/40 text-xs text-[#92400E] flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#D97706] mt-0.5" />
          <div className="space-y-1">
            <p className="font-black uppercase tracking-wide text-[11px] text-[#B45309]">
              Image Migration Needed ({products.filter((p) => p.needsImageMigration).length}{' '}
              product(s) with Base64 data:image URLs)
            </p>
            <p className="font-medium">
              Existing base64 images are preserved and still displayed on the storefront, but new saves require short image URLs. Please edit{' '}
              <strong>
                {products
                  .filter((p) => p.needsImageMigration)
                  .map((p) => `"${p.name}"`)
                  .join(', ')}
              </strong>{' '}
              to replace base64 images with short image URLs.
            </p>
          </div>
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
            placeholder="Search by name, SKU, tags..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] outline-none focus:border-[#FF8A32]"
          />
        </form>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          {/* Category filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] px-3 py-2 outline-none"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] px-3 py-2 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[18px] border border-[#E2E8F0] overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center text-xs text-[#94A3B8]">Loading catalog...</div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#64748B]">No products found matching filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F8FAFC] text-[#94A3B8] uppercase text-[10px] font-black border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4">Item</th>
                  <th>Category</th>
                  <th>Base Price</th>
                  <th>Cost</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th className="text-right py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {products.map((p) => {
                  const images = Array.isArray(p.images) ? p.images : [];
                  const variants = Array.isArray(p.variants) ? p.variants : [];
                  const totalStock = typeof p.totalStock === 'number' ? p.totalStock : 0;
                  const lowStockThreshold = typeof p.lowStockThreshold === 'number' ? p.lowStockThreshold : 5;
                  const isLow = totalStock <= lowStockThreshold;
                  const thumbUrl = p.thumbnail || images[0]?.url || 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=200';
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 flex items-center gap-3">
                        <img
                          src={thumbUrl}
                          alt={p.name || 'Product'}
                          className="w-10 h-12 rounded-[8px] object-cover bg-[#F1F5F9] shrink-0"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-bold text-sm text-[#172033] truncate max-w-xs">{p.name}</p>
                          <span className="text-[10px] text-[#94A3B8] uppercase block">SKU: {p.sku || '—'}</span>
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {p.needsImageMigration && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] text-[9px] font-black uppercase">
                                <AlertTriangle className="w-2.5 h-2.5" />
                                Base64 Image (needsImageMigration)
                              </span>
                            )}
                            {Array.isArray(p.needsManualHexColors) && p.needsManualHexColors.length > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] border border-[#F59E0B]/40 text-[9px] font-black uppercase">
                                Needs Manual Hex: {p.needsManualHexColors.join(', ')}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="font-semibold text-[#64748B]">{p.categoryName || 'Streetwear'}</td>
                      <td>
                        <span className="font-black text-[#172033] block">{formatPrice(p.basePrice || 0, 'en')}</span>
                        {p.advanceAmount && p.advanceAmount > 0 ? (
                          <span className="inline-block text-[10px] font-bold text-[#FF8A32] bg-[#FFF0E3] px-1.5 py-0.5 rounded mt-0.5">
                            Advance: ৳{p.advanceAmount}
                          </span>
                        ) : (
                          <span className="inline-block text-[10px] font-semibold text-[#16A34A] bg-[#DCFCE7] px-1.5 py-0.5 rounded mt-0.5">
                            COD (No Advance)
                          </span>
                        )}
                      </td>
                      <td className="text-[#94A3B8]">
                        {p.costPrice ? formatPrice(p.costPrice, 'en') : '—'}
                      </td>
                      <td>
                        <span
                          className={`font-extrabold ${
                            totalStock === 0
                              ? 'text-[#DC2626]'
                              : isLow
                              ? 'text-[#D97706]'
                              : 'text-[#16A34A]'
                          }`}
                        >
                          {totalStock} units
                        </span>
                        {variants.length > 0 && (
                          <span className="block text-[10px] text-[#94A3B8]">
                            ({variants.length} variants)
                          </span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            (p.status || 'active') === 'active'
                              ? 'bg-[#DCFCE7] text-[#16A34A]'
                              : p.status === 'draft'
                              ? 'bg-[#FEF3C7] text-[#B45309]'
                              : 'bg-[#F1F5F9] text-[#64748B]'
                          }`}
                        >
                          {p.status || 'active'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/product/${encodeURIComponent(p.slug || p.id)}`}
                            target="_blank"
                            title="Preview on Storefront"
                            className="p-1.5 rounded-[8px] hover:bg-[#F1F5F9] text-[#64748B]"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link
                            to={`/admin/products/${p.id}/edit`}
                            title="Edit Product"
                            className="p-1.5 rounded-[8px] hover:bg-[#FFF0E3] text-[#FF8A32]"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                          {confirmDeleteId === p.id ? (
                            <div className="inline-flex items-center gap-1 bg-[#FEE2E2] p-1 rounded-[8px] border border-[#FECACA]">
                              <button
                                type="button"
                                disabled={deletingId === p.id}
                                onClick={() => handleDelete(p.id, p.name)}
                                className="px-2 py-1 rounded-[6px] bg-[#DC2626] hover:bg-[#B91C1C] text-white font-black text-[10px] transition-colors disabled:opacity-50"
                              >
                                {deletingId === p.id ? 'Deleting...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-1 rounded-[6px] bg-white text-[#64748B] hover:text-[#172033] font-bold text-[10px]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(p.id)}
                              title="Delete Product"
                              className="p-1.5 rounded-[8px] hover:bg-[#FEE2E2] text-[#DC2626]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
