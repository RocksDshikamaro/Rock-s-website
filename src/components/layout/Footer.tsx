/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { Send, MapPin, Mail, Phone, ShieldCheck, Truck, RefreshCw, Check, Facebook } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';

export const Footer: React.FC = () => {
  const { language, addToast } = useStore();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      addToast(
        language === 'bn' ? 'সঠিক ইমেইল দিন' : 'Enter valid email',
        language === 'bn' ? 'অনুগ্রহ করে সঠিক ইমেইল এড্রেস প্রবেশ করান।' : 'Please enter a valid email address.',
        'warning'
      );
      return;
    }
    setSubscribed(true);
    addToast(
      language === 'bn' ? 'সাবস্ক্রিপশন সফল!' : 'Subscription successful!',
      language === 'bn' ? "ROCK'S ভিআইপি ড্রপ আপডেটে স্বাগতম।" : "Welcome to ROCK'S VIP Drops list.",
      'success'
    );
  };

  return (
    <footer className="w-full max-w-full overflow-hidden bg-[#172033] text-white pt-16 pb-12 border-t border-white/10 select-none">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Brand Trust Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pb-12 mb-12 border-b border-white/10">
          <div className="flex items-center gap-3.5 bg-white/5 p-4 rounded-[16px]">
            <div className="w-10 h-10 rounded-[12px] bg-[#FF8A32]/20 text-[#FF8A32] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm">
                {language === 'bn' ? 'সারা বাংলাদেশে ডেলিভারি' : 'All-Bangladesh Delivery'}
              </h4>
              <p className="text-xs text-[#94A3B8]">
                {language === 'bn' ? 'ঢাকা সিটিতে ২৪-৪৮ ঘণ্টা' : '24-48 hours inside Dhaka'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 bg-white/5 p-4 rounded-[16px]">
            <div className="w-10 h-10 rounded-[12px] bg-[#38BDF8]/20 text-[#38BDF8] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm">
                {language === 'bn' ? 'প্রিমিয়াম ফেব্রিক গ্যারান্টি' : 'Premium Fabric Guarantee'}
              </h4>
              <p className="text-xs text-[#94A3B8]">
                {language === 'bn' ? '২৪০-৩৮০+ জিএসএম কম্বড কটন' : '240-380+ GSM combed cotton'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 bg-white/5 p-4 rounded-[16px]">
            <div className="w-10 h-10 rounded-[12px] bg-[#FF8A32]/20 text-[#FF8A32] flex items-center justify-center shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm">
                {language === 'bn' ? 'সহজ ৭ দিনের এক্সচেঞ্জ' : 'Easy 7-Day Exchange'}
              </h4>
              <p className="text-xs text-[#94A3B8]">
                {language === 'bn' ? 'সাইজ সমস্যায় দ্রুত সমাধান' : 'Hassle-free size replacement'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 bg-white/5 p-4 rounded-[16px]">
            <div className="w-10 h-10 rounded-[12px] bg-[#38BDF8]/20 text-[#38BDF8] flex items-center justify-center shrink-0">
              <span className="font-extrabold text-base">৳</span>
            </div>
            <div>
              <h4 className="font-bold text-sm">
                {language === 'bn' ? 'ক্যাশ অন ডেলিভারি ও সহজ পেমেন্ট' : 'Cash on Delivery & Easy Payment'}
              </h4>
              <p className="text-xs text-[#94A3B8]">
                {language === 'bn' ? 'ক্যাশ অন ডেলিভারি সুবিধা এবং bKash, Nagad, Upay' : 'Standard Cash on Delivery across Bangladesh with bKash, Nagad, Upay'}
              </p>
            </div>
          </div>
        </div>

        {/* Main Footer Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-block focus:outline-none">
              <BrandLogo
                dark={true}
                imageClassName="h-10 sm:h-12 w-auto"
                textClassName="text-2xl font-black text-white"
                subtext="BANGLADESH"
              />
            </Link>
            <p className="text-sm text-[#94A3B8] max-w-sm leading-relaxed">
              {language === 'bn'
                ? "ROCK'S বাংলাদেশের অন্যতম স্বতন্ত্র প্রিমিয়াম স্ট্রিটওয়্যার ব্র্যান্ড। খাঁটি ওভারসাইজড সিলুয়েট, অরিজিনাল ড্রপ শোল্ডার এবং হেভিওয়েট ফেব্রিকের নিখুঁত অভিজ্ঞতা।"
                : "ROCK'S is an independent premium streetwear and urban fashion brand engineered for Bangladesh. Raw fits, oversized silhouettes, and heavy cotton luxury."}
            </p>
            <div className="pt-2 text-xs text-[#94A3B8] space-y-1.5">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#FF8A32]" />
                <span>House 42, Road 11, Banani, Dhaka-1213, Bangladesh</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>support@rocksshop.com</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#FF8A32]" />
                <span>Hotline & WhatsApp: +8801338329263</span>
              </div>
              <div className="pt-2">
                <a
                  href="https://www.facebook.com/share/1YyLbooPsc/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[12px] bg-[#1877F2]/20 hover:bg-[#1877F2] text-[#60A5FA] hover:text-white border border-[#1877F2]/40 transition-all font-bold text-xs group shadow-sm"
                >
                  <Facebook className="w-4 h-4 fill-current group-hover:scale-110 transition-transform" />
                  <span>{language === 'bn' ? 'ফেসবুকে ফলো করুন' : 'Follow on Facebook'}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Shop Links */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold tracking-wider uppercase text-white">
              {language === 'bn' ? 'কালেকশনস' : 'Collections'}
            </h4>
            <ul className="space-y-2 text-xs font-medium text-[#94A3B8]">
              <li>
                <Link to="/category/drop-shoulder" className="hover:text-[#FF8A32] transition-colors">
                  {language === 'bn' ? 'ড্রপ শোল্ডার টি-শার্ট' : 'Drop Shoulder Tees'}
                </Link>
              </li>
              <li>
                <Link to="/category/hoodies" className="hover:text-[#FF8A32] transition-colors">
                  {language === 'bn' ? 'উইন্টার হুডি ও সোয়েট' : 'Winter Hoodies & Fleeces'}
                </Link>
              </li>
              <li>
                <Link to="/category/baggy-pants" className="hover:text-[#FF8A32] transition-colors">
                  {language === 'bn' ? 'কার্গো ও ব্যাগি প্যান্ট' : 'Baggy & Cargo Pants'}
                </Link>
              </li>
              <li>
                <Link to="/category/anime-streetwear" className="hover:text-[#FF8A32] transition-colors">
                  {language === 'bn' ? 'অ্যানিমে স্পেশাল ড্রপ' : 'Anime Graphic Drops'}
                </Link>
              </li>
              <li>
                <Link to="/shop?filter=sale" className="text-[#DC2626] hover:underline">
                  {language === 'bn' ? 'সেল ও বিশেষ অফার' : 'Limited Sale Archive'}
                </Link>
              </li>
            </ul>
          </div>

          {/* Help & Policies */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold tracking-wider uppercase text-white">
              {language === 'bn' ? 'সহায়তা' : 'Support'}
            </h4>
            <ul className="space-y-2 text-xs font-medium text-[#94A3B8]">
              <li>
                <Link to="/track-order" className="hover:text-[#38BDF8] transition-colors">
                  {language === 'bn' ? 'অর্ডার ট্র্যাকিং' : 'Track Your Order'}
                </Link>
              </li>
              <li>
                <Link to="/size-guide" className="hover:text-[#38BDF8] transition-colors">
                  {language === 'bn' ? 'সাইজ ও মেজারমেন্ট গাইড' : 'Size & Measurement Guide'}
                </Link>
              </li>
              <li>
                <Link to="/shipping-policy" className="hover:text-[#38BDF8] transition-colors">
                  {language === 'bn' ? 'শিপিং পলিসি' : 'Shipping Policy'}
                </Link>
              </li>
              <li>
                <Link to="/return-policy" className="hover:text-[#38BDF8] transition-colors">
                  {language === 'bn' ? 'রিটার্ন ও এক্সচেঞ্জ' : 'Return & Exchange Policy'}
                </Link>
              </li>
              <li>
                <Link to="/why-advance" className="text-[#FF8A32] font-bold hover:underline transition-colors">
                  {language === 'bn' ? 'কেন নির্বাচিত প্রোডাক্টে Advance?' : 'Why Advance on Selected Items?'}
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-[#38BDF8] transition-colors">
                  {language === 'bn' ? 'সাধারণ জিজ্ঞাসা (FAQ)' : 'FAQ & Care Guide'}
                </Link>
              </li>
            </ul>
          </div>

          {/* VIP Drop Newsletter */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold tracking-wider uppercase text-white">
              {language === 'bn' ? 'ভিআইপি ড্রপ আপডেট' : 'VIP Drop Alerts'}
            </h4>
            <p className="text-xs text-[#94A3B8]">
              {language === 'bn'
                ? 'পরবর্তী লিমিটেড ড্রপের প্রারম্ভিক অ্যাক্সেস ও স্পেশাল প্রোমোকোড পেতে ইমেইল সাবস্ক্রাইব করুন।'
                : 'Subscribe to get early access to limited edition streetwear drops.'}
            </p>
            {subscribed ? (
              <div className="bg-[#16A34A]/20 text-[#16A34A] p-3 rounded-[14px] text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{language === 'bn' ? 'ধন্যবাদ! আপনি যুক্ত হয়েছেন।' : 'Subscribed to VIP drops!'}</span>
              </div>
            ) : (
              <form onSubmit={handleNewsletter} className="space-y-2">
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full bg-white/10 border border-white/20 text-xs text-white placeholder-white/40 rounded-[14px] px-3.5 py-2.5 h-10 outline-none focus:border-[#FF8A32]"
                  />
                  <button
                    type="submit"
                    className="absolute right-1.5 top-1.5 bottom-1.5 px-3 rounded-[10px] bg-[#FF8A32] hover:bg-[#F47720] text-white flex items-center justify-center transition-colors"
                    aria-label="Subscribe to newsletter"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}

            {/* Facebook Follow Card */}
            <div className="pt-2">
              <a
                href="https://www.facebook.com/share/1YyLbooPsc/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-between p-3 rounded-[14px] bg-[#1877F2]/15 hover:bg-[#1877F2]/25 border border-[#1877F2]/30 text-white transition-all text-xs font-semibold group shadow-xs"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#1877F2] flex items-center justify-center text-white shrink-0 shadow-sm">
                    <Facebook className="w-4 h-4 fill-white" />
                  </div>
                  <div className="text-left">
                    <span className="font-extrabold block text-white text-xs">ROCK'S Facebook</span>
                    <span className="text-[10px] text-[#94A3B8]">
                      {language === 'bn' ? 'অফিসিয়াল পেজ ফলো করুন' : 'Follow our official page'}
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#1877F2] text-white text-[10px] font-black group-hover:scale-105 transition-transform">
                  {language === 'bn' ? 'ফলো করুন' : 'Follow'}
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom bar: Bangladesh payment methods & legal */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-white/70">
              {language === 'bn' ? 'পেমেন্ট মেথড:' : 'Payment Options:'}
            </span>
            <span className="px-2.5 py-1 rounded-[8px] bg-white/10 font-bold text-white text-[11px]">
              Cash on Delivery (COD)
            </span>
            <span className="px-2.5 py-1 rounded-[8px] bg-[#E2136E]/20 text-[#E2136E] border border-[#E2136E]/30 font-bold text-[11px]">
              bKash
            </span>
            <span className="px-2.5 py-1 rounded-[8px] bg-[#F7931E]/20 text-[#F7931E] border border-[#F7931E]/30 font-bold text-[11px]">
              Nagad
            </span>
            <span className="px-2.5 py-1 rounded-[8px] bg-[#0284C7]/20 text-[#38BDF8] border border-[#38BDF8]/30 font-bold text-[11px]">
              SSLCommerz
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-3 gap-y-1.5 text-center md:text-right">
            <Link to="/admin" className="text-[#FF8A32] hover:text-[#FFA35D] font-bold transition-colors">
              mr.showrav
            </Link>
            <span>•</span>
            <Link to="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <span>•</span>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms & Conditions
            </Link>
            <span>•</span>
            <span>© {new Date().getFullYear()} ROCK'S BD. All Rights Reserved.</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
