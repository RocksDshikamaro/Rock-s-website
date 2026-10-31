/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Language } from '../types';

/**
 * Formats a number to Bangladeshi Taka (৳).
 * e.g., 1450 -> "৳ 1,450"
 */
export function formatPrice(amount: number, language: Language = 'bn'): string {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return '৳ 0';
  }
  
  // Convert to Bengali numerals if language is 'bn'
  const formattedNumber = new Intl.NumberFormat('en-BD', {
    maximumFractionDigits: 0,
  }).format(amount);

  if (language === 'bn') {
    const bengaliDigits: Record<string, string> = {
      '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
      '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯', ',': ','
    };
    const bnNum = formattedNumber.replace(/[0-9,]/g, (match) => bengaliDigits[match] || match);
    return `৳ ${bnNum}`;
  }

  return `৳ ${formattedNumber}`;
}

/**
 * Calculates discount percentage between original price and current sale price.
 */
export function calculateDiscount(currentPrice: number, originalPrice?: number): number {
  if (!originalPrice || originalPrice <= currentPrice || originalPrice <= 0) {
    return 0;
  }
  return Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
}

/**
 * Fallback image data URI SVG with streetwear aesthetic
 */
export function getFallbackImage(text: string = "ROCK'S"): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="750" viewBox="0 0 600 750" fill="none">
    <rect width="600" height="750" fill="#F1F5F9"/>
    <circle cx="300" cy="350" r="80" fill="#FFF0E3"/>
    <path d="M260 350L340 350M300 310L300 390" stroke="#FF8A32" stroke-width="6" stroke-linecap="round"/>
    <text x="300" y="480" fill="#172033" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle" letter-spacing="2">ROCK&apos;S</text>
    <text x="300" y="515" fill="#64748B" font-family="sans-serif" font-size="14" text-anchor="middle">${text}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
