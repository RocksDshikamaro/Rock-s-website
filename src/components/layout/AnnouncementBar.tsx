/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useStore } from '../../context/StoreContext';
import { Flame, Phone, Globe } from 'lucide-react';

export const AnnouncementBar: React.FC = () => {
  const { language, setLanguage, t } = useStore();

  return (
    <div className="bg-[#172033] text-white text-xs py-2 px-4 sm:px-6 border-b border-white/10 select-none">
      <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-4">
        {/* Contact info on desktop */}
        <div className="hidden md:flex items-center gap-2 text-[#94A3B8]">
          <Phone className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>{language === 'bn' ? 'হটলাইন: +8801338329263' : 'Hotline: +8801338329263'}</span>
        </div>

        {/* Central marquee / announcement */}
        <div className="flex-1 flex items-center justify-center text-center gap-2 font-medium">
          <Flame className="w-4 h-4 text-[#FF8A32] shrink-0 animate-pulse" />
          <span className="truncate">{t('announcement.text')}</span>
        </div>

        {/* Language switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <Globe className="w-3.5 h-3.5 text-[#94A3B8]" />
          <div className="inline-flex rounded-full bg-white/10 p-0.5 text-[11px] font-bold">
            <button
              onClick={() => setLanguage('bn')}
              className={`px-2 py-0.5 rounded-full transition-all ${
                language === 'bn'
                  ? 'bg-[#FF8A32] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              বাং
            </button>
            <button
              onClick={() => setLanguage('en')}
              className={`px-2 py-0.5 rounded-full transition-all ${
                language === 'en'
                  ? 'bg-[#FF8A32] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
