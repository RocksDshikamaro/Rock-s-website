/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { CartItem, Language, Product } from '../types';
import { getPrimaryImageForColor } from '../utils/colorUtils';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}

interface StoreContextType {
  // Language
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;

  // Cart
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (
    product: Product,
    size: string,
    color: string,
    quantity?: number,
    colorHex?: string,
    silent?: boolean,
    openCart?: boolean
  ) => boolean;
  updateQuantity: (itemId: string, newQty: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;

  // Coupons
  appliedCoupon: {
    code: string;
    discountAmount: number;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    description?: string;
  } | null;
  applyCoupon: (code: string) => Promise<{ success: boolean; message: string; discountAmount?: number }>;
  removeCoupon: () => void;

  // Wishlist
  wishlist: string[]; // product IDs
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;

  // Toasts
  toasts: ToastItem[];
  addToast: (title: string, description?: string, type?: ToastItem['type'], duration?: number) => void;
  removeToast: (id: string) => void;

  // Modals
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  quickAddProduct: Product | null;
  setQuickAddProduct: (prod: Product | null) => void;
  sizeGuideCategory: string | null;
  setSizeGuideCategory: (cat: string | null) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

// Translation dictionary for core bilingual UX
const TRANSLATIONS: Record<string, { bn: string; en: string }> = {
  // Navigation & General
  'nav.shop': { bn: 'শপ', en: 'Shop' },
  'nav.drop_shoulder': { bn: 'ড্রপ শোল্ডার', en: 'Drop Shoulder' },
  'nav.hoodies': { bn: 'হুডি', en: 'Hoodies' },
  'nav.baggy_pants': { bn: 'ব্যাগি প্যান্ট', en: 'Baggy Pants' },
  'nav.anime': { bn: 'অ্যানিমে ড্রপ', en: 'Anime Drops' },
  'nav.plus_oversized': { bn: 'ওভারসাইজড প্লাস (২X - ১০X)', en: 'Plus Fits (2X - 10X)' },
  'nav.sale': { bn: 'সেল', en: 'Sale' },
  'nav.account': { bn: 'অ্যাকাউন্ট', en: 'Account' },
  'nav.wishlist': { bn: 'উইশলিস্ট', en: 'Wishlist' },
  'nav.cart': { bn: 'ব্যাগ', en: 'Cart' },
  'nav.search': { bn: 'খুঁজুন...', en: 'Search...' },

  // Announcements
  'announcement.text': {
    bn: "🔥 নতুন ড্রপ লাইভ! ROCK'S এর এক্সক্লুসিভ স্ট্রিটওয়্যার কালেকশন এখন শপে",
    en: "🔥 NEW STREET DROP LIVE! EXPLORE ROCK'S EXCLUSIVE STREETWEAR COLLECTION",
  },

  // Actions
  'btn.shop_now': { bn: 'এখনই কিনুন', en: 'Shop Now' },
  'btn.add_to_cart': { bn: 'ব্যাগে যোগ করুন', en: 'Add to Cart' },
  'btn.buy_now': { bn: 'ডাইরেক্ট চেকআউট', en: 'Buy Now' },
  'btn.view_all': { bn: 'সব দেখুন', en: 'View All' },
  'btn.checkout': { bn: 'চেকআউটে যান', en: 'Proceed to Checkout' },
  'btn.continue_shopping': { bn: 'শপিং চালিয়ে যান', en: 'Continue Shopping' },
  'btn.filter': { bn: 'ফিল্টার', en: 'Filters' },
  'btn.clear_filters': { bn: 'ফিল্টার মুছুন', en: 'Clear All' },
  'btn.size_guide': { bn: 'সাইজ গাইড দেখুন', en: 'Size Guide' },

  // Cart & Stock
  'cart.empty_title': { bn: 'আপনার শপিং ব্যাগ খালি', en: 'Your Shopping Bag is Empty' },
  'cart.empty_desc': {
    bn: 'আপনার পছন্দের প্রিমিয়াম ড্রপ শোল্ডার বা হুডিগুলো খুঁজে এখনই ব্যাগে নিন।',
    en: 'Explore our latest oversized streetwear drops and add your favorites to cart.',
  },
  'cart.subtotal': { bn: 'মোট সাবটোটাল', en: 'Subtotal' },

  // Badges
  'badge.new': { bn: 'নতুন', en: 'NEW' },
  'badge.sale': { bn: 'ছাড়', en: 'SALE' },
  'badge.sold_out': { bn: 'স্টক শেষ', en: 'SOLD OUT' },
  'badge.limited': { bn: 'লিমিটেড', en: 'LIMITED' },
};

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Default language is English; if customer toggles language, it switches to Bangla and persists
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('rocks_language');
    return (saved === 'en' || saved === 'bn') ? saved : 'en';
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('rocks_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('rocks_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickAddProduct, setQuickAddProduct] = useState<Product | null>(null);
  const [sizeGuideCategory, setSizeGuideCategory] = useState<string | null>(null);

  // Sync cart to local storage
  useEffect(() => {
    try {
      localStorage.setItem('rocks_cart', JSON.stringify(cart));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [cart]);

  // Sync wishlist to local storage
  useEffect(() => {
    try {
      localStorage.setItem('rocks_wishlist', JSON.stringify(wishlist));
    } catch (e) {
      console.error('Failed to save wishlist to localStorage', e);
    }
  }, [wishlist]);

  // Set language
  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('rocks_language', lang);
    document.documentElement.lang = lang;
  };

  const toggleLanguage = () => {
    setLanguage(language === 'bn' ? 'en' : 'bn');
  };

  const t = (key: string): string => {
    const translation = TRANSLATIONS[key];
    if (!translation) return key;
    return translation[language] || translation.en || key;
  };

  // Toast dispatch (auto-dismisses after 3 seconds)
  const addToast = (
    title: string,
    description?: string,
    type: ToastItem['type'] = 'success',
    duration: number = 3000
  ) => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    setToasts((prev) => [...prev, { id, title, description, type }]);
    setTimeout(() => {
      removeToast(id);
    }, duration);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  // Cart operations
  const addToCart = (
    product: Product,
    size: string,
    color: string,
    quantity: number = 1,
    colorHex?: string,
    silent: boolean = false,
    openCart: boolean = true
  ): boolean => {
    if (!size) {
      addToast(
        language === 'bn' ? 'সাইজ সিলেক্ট করুন' : 'Please select a size',
        language === 'bn' ? 'অর্ডার করতে সাইজ সিলেক্ট করা আবশ্যক।' : 'A valid size selection is required.',
        'warning',
        3000
      );
      return false;
    }

    // Find exact variant for selected size & color to check available stock
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const variant =
      variants.length > 0
        ? variants.find(
            (v) =>
              v.size === size &&
              (!color || (v.color && v.color.toLowerCase() === color.toLowerCase()))
          )
        : undefined;

    const availableStock = variants.length > 0 ? (variant ? Number(variant.stock) || 0 : 0) : 10;
    if (availableStock <= 0) {
      addToast(
        language === 'bn' ? 'স্টক শেষ' : 'Out of Stock',
        language === 'bn' ? 'নির্বাচিত সাইজটির স্টক বর্তমানে শেষ।' : 'The selected size is currently out of stock.',
        'error',
        3000
      );
      return false;
    }

    const itemId = `${product.id}-${size}-${color || 'standard'}`;
    const hex =
      colorHex ||
      variant?.colorHex ||
      product.colors?.find((c) => c.name.toLowerCase() === (color || '').toLowerCase())?.hex ||
      '#172033';
    const images = Array.isArray(product.images) ? product.images : [];
    const primaryImg =
      getPrimaryImageForColor(product, color) ||
      images.find((i) => i.isPrimary)?.url ||
      images[0]?.url ||
      '';

    setCart((prev) => {
      const existing = prev.find((item) => item.id === itemId);
      if (existing) {
        const updatedQty = Math.min(existing.quantity + quantity, availableStock);
        return prev.map((item) =>
          item.id === itemId ? { ...item, quantity: updatedQty } : item
        );
      }
      return [
        ...prev,
        {
          id: itemId,
          productId: product.id,
          productName: language === 'bn' && product.nameBn ? product.nameBn : product.name,
          productSlug: product.slug,
          imageUrl: primaryImg,
          price: product.price,
          originalPrice: product.originalPrice,
          advanceAmount: typeof product.advanceAmount === 'number' ? product.advanceAmount : 0,
          size,
          color: color || 'Standard',
          colorHex: hex,
          sku: variant?.sku || product.sku,
          quantity: Math.min(quantity, availableStock),
          maxStock: availableStock,
        },
      ];
    });

    // Only show toast and open cart drawer if not a direct checkout/order
    if (!silent) {
      addToast(
        language === 'bn' ? 'কার্টে যোগ করা হয়েছে!' : 'Added to cart!',
        `${language === 'bn' && product.nameBn ? product.nameBn : product.name} (${size})`,
        'success',
        3000
      );
      if (openCart) {
        setIsCartOpen(true);
      }
    }

    return true;
  };

  const updateQuantity = (itemId: string, newQty: number) => {
    if (newQty <= 0) {
      removeFromCart(itemId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          const qty = Math.min(newQty, item.maxStock);
          return { ...item, quantity: qty };
        }
        return item;
      })
    );
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
    addToast(
      language === 'bn' ? 'আইটেম সরানো হয়েছে' : 'Item removed',
      undefined,
      'info'
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  // Wishlist
  const toggleWishlist = (productId: string) => {
    if (wishlist.includes(productId)) {
      setWishlist((prev) => prev.filter((id) => id !== productId));
      addToast(
        language === 'bn' ? 'উইশলিস্ট থেকে সরানো হয়েছে' : 'Removed from wishlist',
        undefined,
        'info'
      );
    } else {
      setWishlist((prev) => [...prev, productId]);
      addToast(
        language === 'bn' ? 'উইশলিস্টে সেভ করা হয়েছে' : 'Saved to wishlist',
        undefined,
        'success'
      );
    }
  };

  const isInWishlist = (productId: string) => wishlist.includes(productId);

  // Coupon State & Handlers
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    description?: string;
  } | null>(() => {
    try {
      const saved = localStorage.getItem('rocks_applied_coupon');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (appliedCoupon) {
        localStorage.setItem('rocks_applied_coupon', JSON.stringify(appliedCoupon));
      } else {
        localStorage.removeItem('rocks_applied_coupon');
      }
    } catch {}
  }, [appliedCoupon]);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartSubtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);

  // Auto-recalculate percentage discount if subtotal changes
  useEffect(() => {
    if (appliedCoupon && cartSubtotal > 0) {
      if (appliedCoupon.discountType === 'percentage') {
        const disc = Math.round((cartSubtotal * appliedCoupon.discountValue) / 100);
        setAppliedCoupon((prev) => (prev ? { ...prev, discountAmount: disc } : null));
      }
    } else if (cartSubtotal === 0 && appliedCoupon) {
      setAppliedCoupon(null);
    }
  }, [cartSubtotal]);

  const applyCoupon = async (
    code: string
  ): Promise<{ success: boolean; message: string; discountAmount?: number }> => {
    const clean = (code || '').trim().toUpperCase();
    if (!clean) {
      return {
        success: false,
        message: language === 'bn' ? 'কুপন কোড লিখুন' : 'Please enter a coupon code',
      };
    }
    if (cartSubtotal <= 0) {
      return {
        success: false,
        message: language === 'bn' ? 'কুপন ব্যবহারের জন্য কার্টে পণ্য যোগ করুন' : 'Add items to cart before applying coupon',
      };
    }

    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: clean, subtotal: cartSubtotal }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAppliedCoupon({
          code: data.code,
          discountAmount: data.discountAmount,
          discountType: data.discountType,
          discountValue: data.discountValue,
          description: data.description,
        });
        return {
          success: true,
          message:
            language === 'bn'
              ? `প্রোমোকোড ${data.code} সফলভাবে প্রয়োগ করা হয়েছে! (৳${data.discountAmount} ছাড়)`
              : `Coupon ${data.code} applied successfully! (৳${data.discountAmount} off)`,
          discountAmount: data.discountAmount,
        };
      } else {
        return {
          success: false,
          message: data.error || (language === 'bn' ? 'ভুল বা মেয়াদোত্তীর্ণ কুপন কোড।' : 'Invalid or expired coupon code.'),
        };
      }
    } catch {
      return {
        success: false,
        message: language === 'bn' ? 'কুপন যাচাই করতে সমস্যা হয়েছে।' : 'Failed to validate coupon.',
      };
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
  };

  return (
    <StoreContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t,
        cart,
        cartCount,
        cartSubtotal,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        wishlist,
        toggleWishlist,
        isInWishlist,
        toasts,
        addToast,
        removeToast,
        isSearchOpen,
        setIsSearchOpen,
        quickAddProduct,
        setQuickAddProduct,
        sizeGuideCategory,
        setSizeGuideCategory,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
