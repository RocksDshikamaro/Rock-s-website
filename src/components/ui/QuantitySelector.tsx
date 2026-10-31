/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Minus, Plus } from 'lucide-react';

export interface QuantitySelectorProps {
  quantity: number;
  maxStock?: number;
  onChange: (qty: number) => void;
  size?: 'sm' | 'md';
  disabled?: boolean;
}

export const QuantitySelector: React.FC<QuantitySelectorProps> = ({
  quantity,
  maxStock = 99,
  onChange,
  size = 'md',
  disabled = false,
}) => {
  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (quantity > 1 && !disabled) {
      onChange(quantity - 1);
    }
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (quantity < maxStock && !disabled) {
      onChange(quantity + 1);
    }
  };

  const isAtMin = quantity <= 1;
  const isAtMax = quantity >= maxStock;

  const heightClasses = size === 'sm' ? 'h-8 px-1.5' : 'h-10 px-2';
  const btnClasses = size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';
  const textClasses = size === 'sm' ? 'text-xs w-6' : 'text-sm w-8';

  return (
    <div
      className={`inline-flex items-center justify-between border border-[#E2E8F0] bg-white rounded-[14px] ${heightClasses} select-none ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
    >
      <button
        type="button"
        onClick={handleDecrement}
        disabled={isAtMin || disabled}
        aria-label="Decrease quantity"
        className={`flex items-center justify-center rounded-[8px] text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9] transition-colors disabled:opacity-30 disabled:pointer-events-none ${btnClasses}`}
      >
        <Minus className="w-3.5 h-3.5" />
      </button>

      <span className={`text-center font-bold text-[#172033] ${textClasses}`}>
        {quantity}
      </span>

      <button
        type="button"
        onClick={handleIncrement}
        disabled={isAtMax || disabled}
        aria-label="Increase quantity"
        className={`flex items-center justify-center rounded-[8px] text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9] transition-colors disabled:opacity-30 disabled:pointer-events-none ${btnClasses}`}
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
