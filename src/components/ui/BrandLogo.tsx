/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export const OFFICIAL_BRAND_NAME = "ROCK'S";
export const OFFICIAL_BRAND_LOGO_PATH = '/assets/aistudio/Picsart_26-10-29_00-05-20-652_856cc2a9.jpg';
export const OFFICIAL_BRAND_BANNER_PATH = '/assets/aistudio/Picsart_26-10-29_00-10-09-397_69d22304.jpg';

interface BrandLogoProps {
  className?: string;
  imageClassName?: string;
  showText?: boolean;
  textClassName?: string;
  dark?: boolean; // For dark backgrounds like the footer
  subtext?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  imageClassName = 'h-9 sm:h-11 w-auto',
  showText = true,
  textClassName = '',
  dark = false,
  subtext,
}) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Uploaded Logo Artwork */}
      <div className={`relative flex items-center justify-center shrink-0 overflow-hidden rounded-lg transition-transform hover:scale-102 ${dark ? 'bg-white/95 p-1 shadow-sm' : ''}`}>
        <img
          src={OFFICIAL_BRAND_LOGO_PATH}
          alt={OFFICIAL_BRAND_NAME}
          className={`${imageClassName} object-contain transition-opacity duration-200`}
          loading="eager"
        />
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-black tracking-tight uppercase ${
              dark ? 'text-white' : 'text-[#172033]'
            } ${textClassName || 'text-xl sm:text-2xl'}`}
          >
            {OFFICIAL_BRAND_NAME}
          </span>
          {subtext && (
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#FF8A32] mt-0.5">
              {subtext}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
