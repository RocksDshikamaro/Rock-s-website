/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle, X, Send, Sparkles, CheckCheck, Facebook } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

const WHATSAPP_PHONE = '01338329263';
const WHATSAPP_INTL = '8801338329263';

export const FloatingWhatsAppButton: React.FC = () => {
  const { language } = useStore();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [hasPrompted, setHasPrompted] = useState(false);
  const [customMsg, setCustomMsg] = useState('');

  // Hide on admin portal to prevent covering admin action controls
  const isAdminRoute = location.pathname.startsWith('/admin');

  // Show a gentle greeting bubble after 4 seconds once per session
  useEffect(() => {
    const timer = setTimeout(() => {
      setHasPrompted(true);
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  if (isAdminRoute) return null;

  const quickPrompts = language === 'bn'
    ? [
        { label: 'অর্ডার ও ডেলিভারি তথ্য', text: "হ্যালো ROCK'S, আমার অর্ডারের ডেলিভারি স্ট্যাটাস জানতে চাই।" },
        { label: 'পেমেন্ট ও অর্ডার সাহায্য', text: "হ্যালো ROCK'S, পেমেন্ট ও অর্ডার কনফার্মেশন নিয়ে সাহায্য প্রয়োজন।" },
        { label: 'সাইজ ও ফিট পরামর্শ', text: "হ্যালো ROCK'S, আমার জন্য সঠিক সাইজ ও ফিট জানতে চাই।" },
      ]
    : [
        { label: 'Order & Delivery status', text: "Hello ROCK'S, I want to know about order delivery." },
        { label: 'Payment & Order inquiry', text: "Hello ROCK'S, I need help with payment or confirming my order." },
        { label: 'Size & Fit advice', text: "Hello ROCK'S, can you help me choose the right size?" },
      ];

  const handleOpenWhatsApp = (messageText?: string) => {
    const textToSend = messageText || customMsg || (language === 'bn' 
      ? "হ্যালো ROCK'S, আমি ওয়েবসাইট থেকে সাহায্য চাই।" 
      : "Hello ROCK'S, I need some help from your shop.");
    
    const url = `https://wa.me/${WHATSAPP_INTL}?text=${encodeURIComponent(textToSend)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end select-none">
      {/* Expanded WhatsApp Popup Card */}
      {isOpen && (
        <div className="mb-3 w-[calc(100vw-2rem)] sm:w-[350px] bg-white rounded-[20px] shadow-2xl border border-[#E2E8F0] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Card Header */}
          <div className="bg-gradient-to-r from-[#128C7E] to-[#25D366] text-white p-4 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-md">
                  <span className="font-black text-[#128C7E] text-sm tracking-tighter">RCK</span>
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#22C55E] border-2 border-white" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm flex items-center gap-1.5 leading-tight">
                  <span>ROCK'S Official Support</span>
                  <CheckCheck className="w-3.5 h-3.5 text-white/90" />
                </h4>
                <p className="text-[11px] text-white/90">
                  {language === 'bn' ? 'সাধারণত কয়েক মিনিটে রিপ্লাই দেয়' : 'Replies in minutes'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-7 h-7 rounded-full bg-black/15 hover:bg-black/25 flex items-center justify-center transition-colors text-white"
              aria-label="Close WhatsApp chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Card Body */}
          <div className="p-4 bg-[#ECE5DD]/40 space-y-3 max-h-[360px] overflow-y-auto">
            {/* Automated Greeting Bubble */}
            <div className="bg-white rounded-[16px] rounded-tl-xs p-3.5 shadow-xs border border-black/5 text-xs text-[#172033] space-y-1.5 max-w-[90%]">
              <div className="flex items-center gap-1 font-bold text-[#128C7E] text-[11px]">
                <Sparkles className="w-3 h-3" />
                <span>ROCK'S Assistant</span>
              </div>
              <p className="leading-relaxed">
                {language === 'bn'
                  ? 'আসসালামু আলাইকুম! কোনো প্রোডাক্টের সাইজ, ২৫% অগ্রিম বা অর্ডার সংক্রান্ত যেকোনো তথ্য জানতে সরাসরি চ্যাট শুরু করুন।'
                  : 'Hello! Need assistance with sizing, 25% advance, or custom fits? Send us a direct WhatsApp message!'}
              </p>
              <span className="text-[10px] text-[#94A3B8] block text-right">Just now</span>
            </div>

            {/* Quick Starter Chips */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block pl-1">
                {language === 'bn' ? 'দ্রুত প্রশ্ন সিলেক্ট করুন:' : 'Quick Questions:'}
              </span>
              <div className="flex flex-col gap-1.5">
                {quickPrompts.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleOpenWhatsApp(item.text)}
                    className="text-left text-xs bg-white hover:bg-[#F0FDF4] hover:text-[#15803D] border border-[#CBD5E1] hover:border-[#86EFAC] p-2.5 rounded-[12px] font-medium text-[#1E293B] transition-all flex items-center justify-between group shadow-2xs"
                  >
                    <span>{item.label}</span>
                    <Send className="w-3 h-3 text-[#94A3B8] group-hover:text-[#16A34A] shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Card Footer / Custom Message Input */}
          <div className="p-3 bg-white border-t border-[#E2E8F0] space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder={language === 'bn' ? 'মেসেজ লিখুন...' : 'Type a message...'}
                value={customMsg}
                onChange={(e) => setCustomMsg(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleOpenWhatsApp();
                  }
                }}
                className="flex-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] px-3 py-2 text-xs text-[#172033] focus:outline-none focus:border-[#25D366] transition-colors"
              />
              <button
                type="button"
                onClick={() => handleOpenWhatsApp()}
                className="bg-[#25D366] hover:bg-[#20BA5C] text-white p-2 rounded-[12px] shadow-sm transition-all shrink-0 active:scale-95"
                aria-label="Send WhatsApp message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between text-[10px] text-[#64748B] px-1">
              <span>Hotline: <strong className="text-[#172033]">{WHATSAPP_PHONE}</strong></span>
              <span className="text-[#16A34A] font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse" />
                Online
              </span>
            </div>

            <div className="pt-1.5 border-t border-[#F1F5F9] flex items-center justify-between text-[11px] px-1">
              <a
                href="https://www.facebook.com/share/1YyLbooPsc/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1877F2] hover:text-[#166FE5] font-bold hover:underline inline-flex items-center gap-1.5 transition-colors"
              >
                <Facebook className="w-3.5 h-3.5 fill-current" />
                <span>{language === 'bn' ? 'অফিসিয়াল ফেসবুক পেজে ফলো করুন' : 'Follow on Facebook'}</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Floating Prompt Speech Bubble (when collapsed) */}
      {!isOpen && hasPrompted && (
        <div
          onClick={() => setIsOpen(true)}
          className="mb-2 cursor-pointer bg-white text-[#172033] text-xs font-bold px-3.5 py-2 rounded-[16px] rounded-br-xs shadow-xl border border-[#E2E8F0] flex items-center gap-2 animate-bounce hover:scale-105 transition-all max-w-[220px]"
        >
          <span className="w-2 h-2 rounded-full bg-[#25D366] animate-ping shrink-0" />
          <span className="truncate">
            {language === 'bn' ? 'WhatsApp এ সাহায্য চান?' : 'Need Help on WhatsApp?'}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setHasPrompted(false);
            }}
            className="text-[#94A3B8] hover:text-[#172033] ml-1"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Main Floating Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`group relative flex items-center justify-center w-14 h-14 rounded-full shadow-2xl transition-all duration-300 focus:outline-none active:scale-95 ${
          isOpen
            ? 'bg-[#172033] text-white rotate-90'
            : 'bg-[#25D366] hover:bg-[#20BA5C] text-white hover:scale-110'
        }`}
        aria-label="Open WhatsApp live chat"
        title="Chat with ROCK'S on WhatsApp (+8801338329263)"
      >
        {/* Pulsing online ring when closed */}
        {!isOpen && (
          <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-30 animate-ping pointer-events-none" />
        )}

        {isOpen ? (
          <X className="w-6 h-6 transition-transform" />
        ) : (
          <MessageCircle className="w-7 h-7 fill-white stroke-none drop-shadow-sm" />
        )}

        {/* Unread Message Badge */}
        {!isOpen && (
          <span className="absolute -top-1 -right-1 bg-[#EF4444] text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-md border-2 border-white">
            1
          </span>
        )}
      </button>
    </div>
  );
};
