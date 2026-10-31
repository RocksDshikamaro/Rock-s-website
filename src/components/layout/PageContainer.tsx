/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}

export const PageContainer: React.FC<PageContainerProps> = ({
  children,
  className = '',
  maxWidth = 'xl',
}) => {
  const maxW = {
    sm: 'max-w-2xl',
    md: 'max-w-4xl',
    lg: 'max-w-5xl',
    xl: 'max-w-[1280px]',
    full: 'max-w-full',
  };

  return (
    <main className={`mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 ${maxW[maxWidth]} ${className}`}>
      {children}
    </main>
  );
};
