/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AdminService } from '../../services/adminService';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Search, AlertTriangle, CheckCircle2, Sliders, RotateCcw } from 'lucide-react';

export const AdminInventoryPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Adjustment Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [delta, setDelta] = useState<number>(0);
  const [reason, setReason] = useState('New Production Batch from Dhaka Factory');
  const [adjusting, setAdjusting] = useState(false);
  const [error, setError] = useState('');

  const loadInventory = () => {
    setLoading(true);
    AdminService.getInventory({ search, lowStockOnly })
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInventory();
  }, [lowStockOnly]);

  const handleOpenAdjust = (item: any) => {
    setSelectedItem(item);
    setDelta(0);
    setReason('New Production Batch / Stock Restock');
    setError('');
    setModalOpen(true);
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!delta || delta === 0) {
      setError('Please specify a positive or negative quantity delta.');
      return;
    }
    if (!reason.trim()) {
      setError('Mandatory adjustment reason is required for audit compliance.');
      return;
    }

    setAdjusting(true);
    try {
      await AdminService.adjustStock(
        selectedItem.productId,
        selectedItem.variantId,
        delta,
        reason.trim()
      );
      setModalOpen(false);
      loadInventory();
    } catch (err: any) {
      setError(err.message || 'Stock adjustment failed');
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FF8A32] bg-[#FFF0E3] px-2.5 py-0.5 rounded-full inline-block mb-1">
            SUPPLY CHAIN
          </span>
          <h1 className="text-2xl font-black text-[#172033] uppercase">Inventory & Stock Tracking</h1>
          <p className="text-xs text-[#64748B]">Real-time variant quantity control and audited adjustments.</p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-bold text-[#172033] cursor-pointer bg-white px-3 py-2 rounded-[12px] border border-[#E2E8F0]">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
              className="accent-[#FF8A32] w-4 h-4"
            />
            <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
            <span>Low / Out of Stock Only</span>
          </label>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-4 shadow-xs flex items-center justify-between gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadInventory();
          }}
          className="relative flex-1 max-w-sm"
        >
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search variant by SKU or product..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] outline-none"
          />
        </form>

        <span className="text-xs font-bold text-[#94A3B8]">
          Total Variant Slots: {items.length}
        </span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[18px] border border-[#E2E8F0] overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center text-xs text-[#94A3B8]">Loading inventory...</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#64748B]">No inventory records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F8FAFC] text-[#94A3B8] uppercase text-[10px] font-black border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4">Item & Variant</th>
                  <th>Variant SKU</th>
                  <th>Size</th>
                  <th>Color</th>
                  <th>Current Stock</th>
                  <th>Threshold</th>
                  <th className="text-right py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((it, i) => (
                  <tr key={`${it.productId}-${it.variantId || i}`} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 flex items-center gap-3">
                      <img
                        src={it.thumbnail}
                        alt={it.productName}
                        className="w-8 h-10 rounded-[6px] object-cover bg-[#F1F5F9]"
                      />
                      <div>
                        <p className="font-bold text-sm text-[#172033]">{it.productName}</p>
                        <span className="text-[10px] text-[#94A3B8]">{it.categoryName}</span>
                      </div>
                    </td>
                    <td className="font-mono text-[#64748B]">{it.variantSku}</td>
                    <td>
                      <span className="font-extrabold px-2 py-0.5 rounded-[6px] bg-[#F1F5F9] text-[#172033]">
                        {it.size}
                      </span>
                    </td>
                    <td>
                      <span className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full inline-block border border-black/10"
                          style={{ backgroundColor: it.colorHex }}
                        />
                        <span>{it.color}</span>
                      </span>
                    </td>
                    <td>
                      <span
                        className={`font-black text-sm ${
                          it.isOutOfStock
                            ? 'text-[#DC2626]'
                            : it.isLowStock
                            ? 'text-[#D97706]'
                            : 'text-[#16A34A]'
                        }`}
                      >
                        {it.stock} units
                      </span>
                    </td>
                    <td className="text-[#94A3B8] font-medium">{it.lowStockThreshold} units</td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenAdjust(it)}
                        className="text-xs h-8"
                        leftIcon={<Sliders className="w-3 h-3 text-[#FF8A32]" />}
                      >
                        Adjust Stock
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Adjust Modal */}
      {selectedItem && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={`Adjust Stock: ${selectedItem.productName} (${selectedItem.size})`}
        >
          <form onSubmit={handleAdjustSubmit} className="space-y-4 pt-2 text-left">
            {error && <div className="p-3 bg-[#FEE2E2] text-[#DC2626] text-xs font-bold rounded-lg">{error}</div>}

            <div className="p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0] text-xs space-y-1">
              <p><strong>Variant:</strong> {selectedItem.size} / {selectedItem.color}</p>
              <p><strong>Current Units in Warehouse:</strong> <span className="font-black text-[#172033]">{selectedItem.stock}</span></p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172033] uppercase mb-1">
                Quantity Change (+ to add, - to deduct) *
              </label>
              <input
                type="number"
                value={delta}
                onChange={(e) => setDelta(parseInt(e.target.value, 10) || 0)}
                placeholder="+20 or -5"
                className="w-full text-sm font-bold p-2.5 bg-white border border-[#E2E8F0] rounded-[12px] outline-none"
                required
              />
              <p className="text-[11px] text-[#94A3B8] mt-1">
                Resulting stock after adjustment: <strong>{selectedItem.stock + delta} units</strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172033] uppercase mb-1">
                Mandatory Audit Reason *
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full text-xs p-2.5 bg-white border border-[#E2E8F0] rounded-[12px] outline-none mb-2"
              >
                <option value="New Production Batch / Factory Restock">New Production Batch / Factory Restock</option>
                <option value="Warehouse Physical Count Audit Correction">Warehouse Physical Count Audit Correction</option>
                <option value="Damaged / Fabric Defect Removal">Damaged / Fabric Defect Removal</option>
                <option value="VIP Influencer Seeding Drop">VIP Influencer Seeding Drop</option>
                <option value="Other / Custom Manual Adjustment">Other / Custom Manual Adjustment</option>
              </select>

              <input
                type="text"
                placeholder="Specific adjustment note..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full text-xs p-2.5 bg-white border border-[#E2E8F0] rounded-[12px] outline-none"
              />
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={adjusting}>
              Save Stock Adjustment & Log Audit
            </Button>
          </form>
        </Modal>
      )}
    </div>
  );
};
