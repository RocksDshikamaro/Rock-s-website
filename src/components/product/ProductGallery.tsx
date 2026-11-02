/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ProductImage } from '../../types';
import { getFallbackImage } from '../../utils/formatters';

export interface ProductGalleryProps {
  images: ProductImage[];
  productName: string;
}

export const ProductGallery: React.FC<ProductGalleryProps> = ({ images, productName }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});

  // Reset gallery index to the first image whenever the selected color's images list changes
  const imageSignature = Array.isArray(images) ? images.map((img) => img.url).join('|') : '';
  useEffect(() => {
    setSelectedIndex(0);
    setImageErrors({});
  }, [imageSignature]);

  const validImages = Array.isArray(images) && images.length > 0
    ? images
    : [{ id: 'fallback', url: getFallbackImage(productName), alt: productName }];
  const currentImage = validImages[selectedIndex] || validImages[0];

  const handleImageError = (index: number) => {
    setImageErrors((prev) => ({ ...prev, [index]: true }));
  };

  return (
    <div className="flex flex-col-reverse md:flex-row gap-4">
      {/* Thumbnail strip */}
      {validImages.length > 1 && (
        <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-y-auto md:max-h-[540px] shrink-0 py-1">
          {validImages.map((img, idx) => {
            const isSelected = selectedIndex === idx;
            const isError = imageErrors[idx];

            return (
              <button
                key={img.id || idx}
                onClick={() => setSelectedIndex(idx)}
                className={`relative w-16 sm:w-20 aspect-[4/5] rounded-[14px] overflow-hidden border-2 transition-all shrink-0 bg-[#F1F5F9] ${
                  isSelected
                    ? 'border-[#FF8A32] shadow-sm'
                    : 'border-transparent hover:border-[#E2E8F0]'
                }`}
              >
                <img
                  src={isError ? getFallbackImage() : img.url}
                  alt={img.alt || `${productName} thumbnail ${idx + 1}`}
                  onError={() => handleImageError(idx)}
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Primary Display with 16px radius */}
      <div className="flex-1 relative aspect-[4/5] rounded-[16px] overflow-hidden bg-[#F1F5F9] border border-[#E2E8F0] shadow-xs">
        <img
          src={imageErrors[selectedIndex] ? getFallbackImage(productName) : currentImage.url}
          alt={currentImage.alt || productName}
          onError={() => handleImageError(selectedIndex)}
          className="w-full h-full object-cover object-center transition-all duration-300"
        />
      </div>
    </div>
  );
};
