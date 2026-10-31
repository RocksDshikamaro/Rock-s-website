/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'new' | 'sale' | 'out_of_stock' | 'limited' | 'info' | 'default';
  className?: string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  className = '',
  size = 'md',
}) => {
  const sizeStyles = {
    sm: 'text-[10px] px-2 py-0.5 font-bold tracking-wider',
    md: 'text-xs px-2.5 py-1 font-bold tracking-wider',
  };

  const variantStyles = {
    new: 'bg-[#FF8A32] text-white',
    sale: 'bg-[#DC2626] text-white',
    out_of_stock: 'bg-[#64748B] text-white',
    limited: 'bg-[#172033] text-[#38BDF8] border border-[#38BDF8]/40',
    info: 'bg-[#E0F2FE] text-[#0284C7]',
    default: 'bg-[#F1F5F9] text-[#172033]',
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full uppercase select-none ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
