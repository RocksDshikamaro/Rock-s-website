/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Modal } from '../ui/Modal';
import { ProductService, SAMPLE_SIZE_GUIDES } from '../../services/productService';
import { Ruler, Info } from 'lucide-react';

export const SizeGuideModal: React.FC = () => {
  const { sizeGuideCategory, setSizeGuideCategory, language } = useStore();
  const [activeTab, setActiveTab] = useState<string>(sizeGuideCategory || 'drop-shoulder');

  if (!sizeGuideCategory) return null;

  const currentGuide = ProductService.getSizeGuideForCategory(activeTab);

  const tabs = [
    { key: 'drop-shoulder', label: 'Drop Shoulder', labelBn: 'ড্রপ শোল্ডার' },
    { key: 'hoodies', label: 'Hoodies', labelBn: 'হুডি' },
    { key: 'baggy-pants', label: 'Baggy Pants', labelBn: 'ব্যাগি প্যান্ট' },
    { key: 'plus-oversized', label: 'Big Fits (2X-10X)', labelBn: 'প্লাস সাইজ (২X - ১০X)' },
  ];

  return (
    <Modal
      isOpen={!!sizeGuideCategory}
      onClose={() => setSizeGuideCategory(null)}
      title={language === 'bn' ? 'অফিসিয়াল সাইজ ও মেজারমেন্ট গাইড' : 'Official Size & Fit Guide'}
      maxWidth="xl"
    >
      <div className="space-y-6 pt-2">
        {/* Category Tabs */}
        <div className="flex border-b border-[#E2E8F0] gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-t-[12px] whitespace-nowrap transition-all border-b-2 ${
                  isActive
                    ? 'border-[#FF8A32] text-[#FF8A32] bg-[#FFF0E3]/60'
                    : 'border-transparent text-[#64748B] hover:text-[#172033]'
                }`}
              >
                {language === 'bn' ? tab.labelBn : tab.label}
              </button>
            );
          })}
        </div>

        {/* Description */}
        <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-[#E0F2FE]/50 text-xs text-[#0284C7] border border-[#38BDF8]/30">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <p>
            {language === 'bn' && currentGuide.descriptionBn
              ? currentGuide.descriptionBn
              : currentGuide.description}
          </p>
        </div>

        {/* Measurement Table */}
        <div className="overflow-x-auto rounded-[16px] border border-[#E2E8F0]">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#172033] uppercase text-[11px] font-extrabold tracking-wider">
              <tr>
                {currentGuide.columns.map((col) => (
                  <th key={col.key} className="py-3 px-3.5 sm:px-4">
                    {language === 'bn' ? col.labelBn : col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {currentGuide.rows.map((row, idx) => (
                <tr
                  key={idx}
                  className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F8FAFC]/50'}
                >
                  {currentGuide.columns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-3 px-3.5 sm:px-4 ${
                        col.key === 'size' ? 'font-extrabold text-[#FF8A32]' : 'font-medium'
                      }`}
                    >
                      {row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Measuring Tips */}
        <div className="p-4 rounded-[16px] bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#64748B] space-y-2">
          <h5 className="font-bold text-[#172033] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
            <Ruler className="w-3.5 h-3.5 text-[#FF8A32]" />
            <span>{language === 'bn' ? 'সঠিক মাপ নেওয়ার নিয়ম' : 'How to Measure'}</span>
          </h5>
          <ul className="list-disc list-inside space-y-1">
            {(language === 'bn' ? currentGuide.tipsBn : currentGuide.tips).map(
              (tip, i) => (
                <li key={i}>{tip}</li>
              )
            )}
          </ul>
        </div>
      </div>
    </Modal>
  );
};
