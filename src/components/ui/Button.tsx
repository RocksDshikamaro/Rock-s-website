/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none select-none';

  const sizeStyles = {
    sm: 'text-xs px-3.5 py-1.5 rounded-[12px] gap-1.5 h-8',
    md: 'text-sm px-5 py-2.5 rounded-[14px] gap-2 h-11',
    lg: 'text-base px-6 py-3.5 rounded-[14px] gap-2.5 h-13 font-semibold',
  };

  const variantStyles = {
    primary:
      'bg-[#FF8A32] text-white hover:bg-[#F47720] active:bg-[#E96512] focus:ring-[#FF8A32] shadow-sm',
    secondary:
      'bg-[#E0F2FE] text-[#0284C7] hover:bg-[#bae6fd] active:bg-[#7dd3fc] focus:ring-[#38BDF8]',
    outline:
      'border border-[#E2E8F0] bg-white text-[#172033] hover:border-[#FF8A32] hover:text-[#FF8A32] focus:ring-[#FF8A32]',
    ghost:
      'text-[#172033] hover:bg-[#F1F5F9] active:bg-[#E2E8F0] focus:ring-[#94A3B8]',
    destructive:
      'bg-[#DC2626] text-white hover:bg-[#B91C1C] active:bg-[#991B1B] focus:ring-[#DC2626]',
  };

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current" />
      ) : (
        leftIcon && <span className="inline-flex">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!isLoading && rightIcon && <span className="inline-flex">{rightIcon}</span>}
    </button>
  );
};
