/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { Flame, Phone, Globe } from 'lucide-react';

export const AnnouncementBar: React.FC = () => {
  const { language, setLanguage, t } = useStore();
  const [enabled, setEnabled] = useState<boolean>(true);
  const [textEn, setTextEn] = useState<string>('');
  const [textBn, setTextBn] = useState<string>('');

  useEffect(() => {
    let isMounted = true;
    fetch('/api/settings/homepage')
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data.homepage?.announcement && isMounted) {
          setEnabled(data.homepage.announcement.enabled !== false);
          if (data.homepage.announcement.textEn) setTextEn(data.homepage.announcement.textEn);
          if (data.homepage.announcement.textBn) setTextBn(data.homepage.announcement.textBn);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  if (!enabled) return null;

  const announcementText =
    language === 'bn'
      ? textBn || t('announcement.text')
      : textEn || t('announcement.text');

  return (
    <div className="w-full max-w-full overflow-hidden bg-[#172033] text-white text-xs py-2 px-3 sm:px-6 border-b border-white/10 select-none">
      <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-2 sm:gap-4 min-w-0">
        {/* Contact info on desktop */}
        <div className="hidden md:flex items-center gap-2 text-[#94A3B8] shrink-0">
          <Phone className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>{language === 'bn' ? 'হটলাইন: +8801338329263' : 'Hotline: +8801338329263'}</span>
        </div>

        {/* Central marquee / announcement */}
        <div className="flex-1 min-w-0 overflow-hidden flex items-center justify-start sm:justify-center text-left sm:text-center gap-1.5 sm:gap-2 font-medium">
          <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FF8A32] shrink-0 animate-pulse" />
          <span className="text-[11px] sm:text-xs leading-snug line-clamp-2 sm:truncate break-words min-w-0">
            {announcementText}
          </span>
        </div>

        {/* Language switcher */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Globe className="hidden sm:block w-3.5 h-3.5 text-[#94A3B8]" />
          <div className="inline-flex rounded-full bg-white/10 p-0.5 text-[11px] font-bold">
            <button
              type="button"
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
              type="button"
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
