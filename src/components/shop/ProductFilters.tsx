/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useStore } from '../../context/StoreContext';
import { Button } from '../ui/Button';
import { RotateCcw, Check } from 'lucide-react';

export interface FilterState {
  category: string;
  size: string;
  color: string;
  minPrice: number;
  maxPrice: number;
  isSale: boolean;
  isNewArrival: boolean;
}

export interface ProductFiltersProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  onReset: () => void;
  isMobileDrawer?: boolean;
}

export const ProductFilters: React.FC<ProductFiltersProps> = ({
  filters,
  onChange,
  onReset,
  isMobileDrawer = false,
}) => {
  const { language } = useStore();

  const categories = [
    { key: 'all', label: 'All Collections', labelBn: 'সকল কালেকশন' },
    { key: 'plus-oversized', label: 'Big Fits & Oversized (2X-10X)', labelBn: 'ওভারসাইজড প্লাস (২X - ১০X)' },
    { key: 'drop-shoulder', label: 'Drop Shoulder', labelBn: 'ড্রপ শোল্ডার' },
    { key: 'hoodies', label: 'Hoodies & Sweatshirts', labelBn: 'হুডি ও সোয়েটশার্ট' },
    { key: 'baggy-pants', label: 'Baggy & Cargo Pants', labelBn: 'ব্যাগি ও কার্গো প্যান্ট' },
    { key: 'anime-streetwear', label: 'Anime Graphic Drops', labelBn: 'অ্যানিমে গ্রাফিক্স' },
    { key: 'oversized-tees', label: 'Oversized Tees', labelBn: 'ওভারসাইজড টি-শার্ট' },
  ];

  const sizes = ['S', 'M', 'L', 'XL', 'XXL', '2X', '3X', '4X', '5X', '6X', '7X', '8X', '9X', '10X'];

  const colors = [
    { name: 'Onyx Black', hex: '#111827' },
    { name: 'Clay Orange', hex: '#FF8A32' },
    { name: 'Sky Electric', hex: '#38BDF8' },
    { name: 'Graphite Grey', hex: '#4B5563' },
    { name: 'Pure White', hex: '#F8FAFC' },
  ];

  const handleCategorySelect = (catKey: string) => {
    onChange({ ...filters, category: catKey });
  };

  const handleSizeSelect = (sz: string) => {
    onChange({ ...filters, size: filters.size === sz ? '' : sz });
  };

  const handleColorSelect = (cName: string) => {
    onChange({ ...filters, color: filters.color === cName ? '' : cName });
  };

  const handlePriceChange = (max: number) => {
    onChange({ ...filters, maxPrice: max });
  };

  return (
    <div className={`space-y-6 text-left ${isMobileDrawer ? 'p-1' : 'sticky top-24'}`}>
      {/* Header with Reset */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
        <h3 className="font-extrabold text-sm uppercase tracking-wider text-[#172033]">
          {language === 'bn' ? 'ফিল্টারসমূহ' : 'Filters'}
        </h3>
        <button
          onClick={onReset}
          className="text-xs font-bold text-[#FF8A32] hover:text-[#F47720] flex items-center gap-1"
        >
          <RotateCcw className="w-3 h-3" />
          <span>{language === 'bn' ? 'রিসেট' : 'Reset'}</span>
        </button>
      </div>

      {/* Category Filter */}
      <div>
        <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider mb-2.5">
          {language === 'bn' ? 'ক্যাটাগরি' : 'Category'}
        </label>
        <div className="space-y-1">
          {categories.map((c) => {
            const isSelected = filters.category === c.key || (!filters.category && c.key === 'all');
            return (
              <button
                key={c.key}
                onClick={() => handleCategorySelect(c.key)}
                className={`w-full text-left px-3 py-2 rounded-[12px] text-xs font-bold transition-all flex items-center justify-between ${
                  isSelected
                    ? 'bg-[#FFF0E3] text-[#FF8A32]'
                    : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]'
                }`}
              >
                <span>{language === 'bn' ? c.labelBn : c.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Size Filter */}
      <div>
        <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider mb-2.5">
          {language === 'bn' ? 'সাইজ' : 'Size'}
        </label>
        <div className="flex flex-wrap gap-2">
          {sizes.map((sz) => {
            const isSelected = filters.size === sz;
            return (
              <button
                key={sz}
                onClick={() => handleSizeSelect(sz)}
                className={`w-10 h-10 rounded-[12px] text-xs font-extrabold border transition-all ${
                  isSelected
                    ? 'border-[#FF8A32] bg-[#FF8A32] text-white shadow-xs'
                    : 'border-[#E2E8F0] bg-white text-[#172033] hover:border-[#FF8A32]'
                }`}
              >
                {sz}
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Filter */}
      <div>
        <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider mb-2.5">
          {language === 'bn' ? 'কালার প্যালেট' : 'Color Palette'}
        </label>
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => {
            const isSelected = filters.color === c.name;
            return (
              <button
                key={c.name}
                onClick={() => handleColorSelect(c.name)}
                title={c.name}
                className={`w-7 h-7 rounded-full border-2 transition-transform ${
                  isSelected ? 'scale-110 ring-2 ring-[#FF8A32] ring-offset-2' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            );
          })}
        </div>
      </div>

      {/* Max Price Filter */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="text-xs font-bold text-[#172033] uppercase tracking-wider">
            {language === 'bn' ? 'সর্বোচ্চ বাজেট' : 'Max Budget'}
          </label>
          <span className="text-xs font-extrabold text-[#FF8A32]">
            ৳ {filters.maxPrice}
          </span>
        </div>
        <input
          type="range"
          min="800"
          max="3500"
          step="50"
          value={filters.maxPrice}
          onChange={(e) => handlePriceChange(Number(e.target.value))}
          className="w-full accent-[#FF8A32] cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-[#94A3B8] font-bold mt-1">
          <span>৳ 800</span>
          <span>৳ 3,500</span>
        </div>
      </div>

      {/* Special Deals Checkboxes */}
      <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
        <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-[#172033]">
          <input
            type="checkbox"
            checked={filters.isSale}
            onChange={(e) => onChange({ ...filters, isSale: e.target.checked })}
            className="rounded accent-[#FF8A32] w-4 h-4"
          />
          <span>{language === 'bn' ? 'শুধুমাত্র ছাড়ে পাওয়া আইটেম' : 'On Sale Only'}</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-[#172033]">
          <input
            type="checkbox"
            checked={filters.isNewArrival}
            onChange={(e) => onChange({ ...filters, isNewArrival: e.target.checked })}
            className="rounded accent-[#FF8A32] w-4 h-4"
          />
          <span>{language === 'bn' ? 'নতুন ড্রপ কালেকশন' : 'New Drops Only'}</span>
        </label>
      </div>
    </div>
  );
};
