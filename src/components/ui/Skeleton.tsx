/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`animate-pulse bg-[#E2E8F0] rounded-[14px] ${className}`}
    />
  );
};

export const ProductCardSkeleton: React.FC = () => {
  return (
    <div className="bg-white rounded-[18px] p-3.5 border border-[#E2E8F0] flex flex-col gap-3">
      <Skeleton className="w-full aspect-[4/5] rounded-[16px]" />
      <div className="space-y-2">
        <Skeleton className="w-1/3 h-3 rounded-md" />
        <Skeleton className="w-4/5 h-4 rounded-md" />
        <Skeleton className="w-1/2 h-5 rounded-md" />
      </div>
    </div>
  );
};
