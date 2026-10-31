/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { X, ChevronRight, User, Heart, ShoppingBag, Globe, Phone, MapPin, Facebook } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileNavigation: React.FC<MobileNavigationProps> = ({ isOpen, onClose }) => {
  const { language, setLanguage, t, cartCount, wishlist } = useStore();

  if (!isOpen) return null;

  const categories = [
    { label: t('nav.shop'), path: '/shop' },
    { label: 'Drop Shoulder T-Shirts', labelBn: 'ড্রপ শোল্ডার টি-শার্ট', path: '/category/drop-shoulder' },
    { label: 'Hoodies & Sweatshirts', labelBn: 'হুডি ও সোয়েটশার্ট', path: '/category/hoodies' },
    { label: 'Baggy & Cargo Pants', labelBn: 'ব্যাগি ও কার্গো প্যান্ট', path: '/category/baggy-pants' },
    { label: 'Anime Streetwear', labelBn: 'অ্যানিমে গ্রাফিক ড্রপ', path: '/category/anime-streetwear' },
    { label: 'Big Fits & Oversized (2X-10X)', labelBn: 'ওভারসাইজড প্লাস (২X - ১০X)', path: '/category/plus-oversized' },
    { label: 'Sale Collection', labelBn: 'সেল কালেকশন', path: '/shop?filter=sale', isSale: true },
  ];

  const quickLinks = [
    { label: 'Track Order', labelBn: 'অর্ডার ট্র্যাক করুন', path: '/track-order' },
    { label: 'Size Guide', labelBn: 'সাইজ গাইড', path: '/size-guide' },
    { label: "About ROCK'S", labelBn: 'আমাদের সম্পর্কে', path: '/about' },
    { label: 'Contact Us', labelBn: 'যোগাযোগ', path: '/contact' },
    { label: 'FAQs', labelBn: 'সাধারণ জিজ্ঞাসা', path: '/faq' },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden lg:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#172033]/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 left-0 max-w-[320px] w-full bg-white shadow-2xl flex flex-col z-10 rounded-r-[22px] overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
          <Link to="/" onClick={onClose} className="focus:outline-none">
            <BrandLogo
              imageClassName="h-9 w-auto"
              textClassName="text-xl font-black"
              subtext="STREETWEAR BD"
            />
          </Link>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-[#64748B] hover:text-[#172033] hover:bg-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Language Switch */}
          <div className="flex items-center justify-between p-3 rounded-[14px] bg-[#F1F5F9]">
            <span className="text-xs font-bold text-[#172033] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#FF8A32]" />
              {language === 'bn' ? 'ভাষা নির্বাচন' : 'Language'}
            </span>
            <div className="inline-flex rounded-full bg-white p-0.5 text-xs font-bold shadow-xs">
              <button
                onClick={() => setLanguage('bn')}
                className={`px-3 py-1 rounded-full ${
                  language === 'bn' ? 'bg-[#FF8A32] text-white' : 'text-[#64748B]'
                }`}
              >
                বাংলা
              </button>
              <button
                onClick={() => setLanguage('en')}
                className={`px-3 py-1 rounded-full ${
                  language === 'en' ? 'bg-[#FF8A32] text-white' : 'text-[#64748B]'
                }`}
              >
                ENG
              </button>
            </div>
          </div>

          {/* Customer Navigation */}
          <div>
            <h4 className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider mb-2">
              {language === 'bn' ? 'ক্যাটাগরি' : 'Categories'}
            </h4>
            <div className="space-y-1">
              {categories.map((cat) => (
                <Link
                  key={cat.path}
                  to={cat.path}
                  onClick={onClose}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-[12px] text-sm font-semibold transition-colors ${
                    cat.isSale
                      ? 'text-[#DC2626] hover:bg-[#FEE2E2]'
                      : 'text-[#172033] hover:bg-[#FFF0E3] hover:text-[#FF8A32]'
                  }`}
                >
                  <span>{language === 'bn' && cat.labelBn ? cat.labelBn : cat.label}</span>
                  <ChevronRight className="w-4 h-4 opacity-40" />
                </Link>
              ))}
            </div>
          </div>

          {/* Customer Service Links */}
          <div>
            <h4 className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider mb-2">
              {language === 'bn' ? 'সহায়তা ও তথ্য' : 'Help & Support'}
            </h4>
            <div className="space-y-1">
              {quickLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={onClose}
                  className="block px-3.5 py-2 rounded-[12px] text-xs font-medium text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]"
                >
                  {language === 'bn' ? link.labelBn : link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Quick Account Links */}
          <div className="pt-4 border-t border-[#E2E8F0] space-y-2">
            <Link
              to="/account"
              onClick={onClose}
              className="flex items-center gap-3 px-3 py-2 text-sm font-semibold text-[#172033] rounded-[12px] hover:bg-[#F8FAFC]"
            >
              <User className="w-4 h-4 text-[#38BDF8]" />
              <span>{t('nav.account')}</span>
            </Link>
            <Link
              to="/wishlist"
              onClick={onClose}
              className="flex items-center justify-between px-3 py-2 text-sm font-semibold text-[#172033] rounded-[12px] hover:bg-[#F8FAFC]"
            >
              <div className="flex items-center gap-3">
                <Heart className="w-4 h-4 text-[#FF8A32]" />
                <span>{t('nav.wishlist')}</span>
              </div>
              {wishlist.length > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#E0F2FE] text-[#0284C7] font-bold">
                  {wishlist.length}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Footer info */}
        <div className="p-4 bg-[#F8FAFC] border-t border-[#E2E8F0] text-xs text-[#64748B] space-y-1">
          <div className="flex items-center gap-1.5 font-medium text-[#172033]">
            <MapPin className="w-3.5 h-3.5 text-[#FF8A32]" />
            <span>Dhaka, Bangladesh</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Hotline & WhatsApp: +8801338329263</span>
          </div>
          <a
            href="https://www.facebook.com/share/1YyLbooPsc/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-[#1877F2] font-bold hover:underline pt-1.5"
          >
            <Facebook className="w-3.5 h-3.5 fill-current" />
            <span>{language === 'bn' ? 'অফিসিয়াল ফেসবুক পেজ ফলো করুন' : 'Follow our Facebook Page'}</span>
          </a>
        </div>
      </div>
    </div>
  );
};
