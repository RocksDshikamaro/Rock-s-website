/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { ProductService, SAMPLE_SIZE_GUIDES } from '../services/productService';
import { Ruler, Info } from 'lucide-react';

export const SizeGuidePage: React.FC = () => {
  const { language } = useStore();
  const [activeCategory, setActiveCategory] = useState<string>('drop-shoulder');

  const categories = [
    { key: 'drop-shoulder', label: 'Drop Shoulder Tees', labelBn: 'ড্রপ শোল্ডার টি-শার্ট' },
    { key: 'hoodies', label: 'Hoodies & Fleeces', labelBn: 'হুডি ও সোয়েটশার্ট' },
    { key: 'baggy-pants', label: 'Baggy & Cargo Pants', labelBn: 'ব্যাগি ও কার্গো প্যান্ট' },
    { key: 'plus-oversized', label: 'Big Fits & Oversized (2X-10X)', labelBn: 'ওভারসাইজড প্লাস (২X - ১০X)' },
  ];

  const currentGuide = ProductService.getSizeGuideForCategory(activeCategory);

  return (
    <PageContainer maxWidth="lg">
      <div className="text-left mb-8 pb-6 border-b border-[#E2E8F0]">
        <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-1">
          FIT MATRIX
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#172033] uppercase">
          {language === 'bn' ? 'অফিসিয়াল সাইজ ও মেজারমেন্ট গাইড' : 'OFFICIAL SIZE & MEASUREMENTS'}
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-1">
          {language === 'bn'
            ? 'আমাদের প্রতিটি ক্যাটাগরির সঠিক পরিমাপ ও ইঞ্চি/সেমি চার্ট দেখে আপনার কাঙ্ক্ষিত ফিট নির্বাচন করুন।'
            : 'Find your intended oversized drape across tees, fleece hoodies, and baggy denim.'}
        </p>
      </div>

      <div className="space-y-8 text-left">
        {/* Category selector pills */}
        <div className="flex flex-wrap gap-2.5">
          {categories.map((cat) => {
            const isSelected = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                onClick={() => setActiveCategory(cat.key)}
                className={`px-5 py-2.5 rounded-[14px] text-xs sm:text-sm font-bold border transition-all ${
                  isSelected
                    ? 'border-[#FF8A32] bg-[#FF8A32] text-white shadow-sm'
                    : 'border-[#E2E8F0] bg-white text-[#172033] hover:border-[#FF8A32]'
                }`}
              >
                {language === 'bn' ? cat.labelBn : cat.label}
              </button>
            );
          })}
        </div>

        {/* Measurement Table Card */}
        <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-[#172033]">
              {language === 'bn' ? currentGuide.titleBn : currentGuide.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">
              {language === 'bn' ? currentGuide.descriptionBn : currentGuide.description}
            </p>
          </div>

          <div className="overflow-x-auto rounded-[16px] border border-[#E2E8F0]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#172033] uppercase text-[11px] font-extrabold tracking-wider">
                <tr>
                  {currentGuide.columns.map((col) => (
                    <th key={col.key} className="py-3.5 px-4">
                      {language === 'bn' ? col.labelBn : col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                {currentGuide.rows.map((row, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F8FAFC]/50'}>
                    {currentGuide.columns.map((col) => (
                      <td
                        key={col.key}
                        className={`py-3.5 px-4 ${
                          col.key === 'size' ? 'font-black text-[#FF8A32]' : 'font-medium'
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

          <div className="p-4 rounded-[16px] bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#64748B] space-y-2">
            <h4 className="font-bold text-[#172033] flex items-center gap-1.5 uppercase text-[11px]">
              <Ruler className="w-3.5 h-3.5 text-[#FF8A32]" />
              <span>{language === 'bn' ? 'সঠিক মাপ নেওয়ার নির্দেশিকা' : 'Measurement Advice'}</span>
            </h4>
            <ul className="list-disc list-inside space-y-1">
              {(language === 'bn' ? currentGuide.tipsBn : currentGuide.tips).map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </PageContainer>
  );
};
