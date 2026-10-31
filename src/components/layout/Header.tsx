/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { Search, ShoppingBag, Heart, User, Menu, X } from 'lucide-react';
import { MobileNavigation } from './MobileNavigation';
import { BrandLogo } from '../ui/BrandLogo';

export const Header: React.FC = () => {
  const { cartCount, wishlist, setIsCartOpen, setIsSearchOpen, t } = useStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { label: t('nav.shop'), path: '/shop' },
    { label: t('nav.drop_shoulder'), path: '/category/drop-shoulder' },
    { label: t('nav.hoodies'), path: '/category/hoodies' },
    { label: t('nav.baggy_pants'), path: '/category/baggy-pants' },
    { label: t('nav.anime'), path: '/category/anime-streetwear' },
    { label: t('nav.plus_oversized'), path: '/category/plus-oversized', badge: '2X-10X' },
    { label: t('nav.sale'), path: '/shop?filter=sale', isSale: true },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full max-w-full overflow-hidden bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] transition-shadow">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4 min-w-0">
            {/* Mobile menu trigger */}
            <div className="flex items-center lg:hidden shrink-0">
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="p-2 -ml-1 rounded-xl text-[#172033] hover:bg-[#F1F5F9] focus:outline-none"
                aria-label="Open mobile navigation"
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>

            {/* Brand Logo */}
            <div className="flex items-center min-w-0">
              <Link to="/" className="group flex items-center gap-2 focus:outline-none min-w-0">
                <BrandLogo
                  imageClassName="h-9 sm:h-12 w-auto"
                  textClassName="text-lg sm:text-2xl font-black"
                  subtext="STREETWEAR BD"
                />
              </Link>
            </div>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-7">
              {navItems.map((item) => {
                const isActive =
                  location.pathname === item.path ||
                  (item.path.startsWith('/shop') && location.pathname === '/shop');

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`text-sm font-semibold tracking-wide transition-colors py-1 relative ${
                      item.isSale
                        ? 'text-[#DC2626] hover:text-[#B91C1C]'
                        : isActive
                        ? 'text-[#FF8A32]'
                        : 'text-[#172033] hover:text-[#FF8A32]'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF8A32] rounded-full" />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Actions: Search, Wishlist, Account, Cart */}
            <div className="flex items-center gap-1 sm:gap-3 shrink-0">
              {/* Quick Search */}
              <button
                onClick={() => setIsSearchOpen(true)}
                className="p-2 sm:p-2.5 rounded-full text-[#172033] hover:bg-[#F1F5F9] hover:text-[#FF8A32] transition-colors focus:outline-none"
                aria-label="Search products"
              >
                <Search className="w-5 h-5" />
              </button>

              {/* Wishlist */}
              <Link
                to="/wishlist"
                className="p-2 sm:p-2.5 rounded-full text-[#172033] hover:bg-[#F1F5F9] hover:text-[#FF8A32] transition-colors relative focus:outline-none"
                aria-label="View wishlist"
              >
                <Heart className="w-5 h-5" />
                {wishlist.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#38BDF8] text-white text-[10px] font-bold flex items-center justify-center">
                    {wishlist.length}
                  </span>
                )}
              </Link>

              {/* Account */}
              <Link
                to="/account"
                className="hidden sm:flex p-2.5 rounded-full text-[#172033] hover:bg-[#F1F5F9] hover:text-[#FF8A32] transition-colors focus:outline-none"
                aria-label="Customer account"
              >
                <User className="w-5 h-5" />
              </Link>

              {/* Cart Bag */}
              <button
                onClick={() => setIsCartOpen(true)}
                className="flex items-center gap-1.5 sm:gap-2 bg-[#FF8A32] hover:bg-[#F47720] active:bg-[#E96512] text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-[14px] font-bold text-sm transition-all shadow-sm focus:outline-none"
                aria-label={`Open shopping cart (${cartCount} items)`}
              >
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span className="hidden sm:inline">{t('nav.cart')}</span>
                <span className="w-5 h-5 rounded-full bg-white text-[#FF8A32] text-xs font-black flex items-center justify-center shrink-0">
                  {cartCount}
                </span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      <MobileNavigation
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
    </>
  );
};
