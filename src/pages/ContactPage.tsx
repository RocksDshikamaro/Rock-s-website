/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2, Facebook, MessageCircle } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const { language, addToast } = useStore();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    subject: '',
    message: '',
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const whatsappUrl = `https://wa.me/8801338329263?text=${encodeURIComponent(
    `*New Customer Inquiry (ROCK'S)*\nName: ${formData.name}\nPhone: ${formData.phone}\nEmail: ${formData.email || 'N/A'}\nSubject: ${formData.subject || 'General'}\nMessage: ${formData.message}`
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim() || !formData.message.trim()) {
      addToast(
        language === 'bn' ? 'প্রয়োজনীয় তথ্য পূরণ করুন' : 'Please fill required fields',
        undefined,
        'warning'
      );
      return;
    }

    setLoading(true);
    try {
      await fetch('/api/customers/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      setSubmitted(true);
      addToast(
        language === 'bn' ? 'বার্তা পাঠানো হয়েছে!' : 'Message Dispatched!',
        language === 'bn' ? 'আমাদের টিম শীঘ্রই আপনার সাথে যোগাযোগ করবে।' : 'Our team has received your inquiry.',
        'success'
      );
    } catch {
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer maxWidth="lg">
      <div className="text-left mb-8 pb-6 border-b border-[#E2E8F0]">
        <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-1">
          HELP & SUPPORT
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#172033] uppercase">
          {language === 'bn' ? 'যোগাযোগ ও সাপোর্ট' : 'CONTACT US'}
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-1">
          {language === 'bn'
            ? 'অর্ডার সংক্রান্ত যেকোনো জিজ্ঞাসা, সাইজ সহায়তা বা ফিডব্যাকের জন্য আমাদের সাথে যোগাযোগ করুন।'
            : "Get in touch with the ROCK'S team for order assistance, custom drops, or size queries."}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
        {/* Contact Info Cards */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-4">
            <h3 className="font-extrabold text-base text-[#172033] uppercase">
              {language === 'bn' ? 'সরাসরি তথ্য' : 'DIRECT CHANNELS'}
            </h3>

            <div className="space-y-4 text-xs text-[#64748B]">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-[10px] bg-[#FFF0E3] text-[#FF8A32] flex items-center justify-center shrink-0 mt-0.5">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[#172033]">Hotline & WhatsApp:</h4>
                  <p className="text-sm font-black text-[#FF8A32] mt-0.5">+8801338329263</p>
                  <p className="text-[11px] text-[#94A3B8]">WhatsApp active for quick sizing advice</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-[10px] bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0 mt-0.5">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[#172033]">Customer Care Email:</h4>
                  <p className="text-sm font-bold text-[#172033] mt-0.5">support@rocksshop.com</p>
                  <p className="text-[11px] text-[#94A3B8]">Responses within 2 to 4 hours</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-[10px] bg-[#F1F5F9] text-[#172033] flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[#172033]">Dhaka Flagship Studio:</h4>
                  <p className="mt-0.5 leading-relaxed">
                    House 42, Road 11, Block D, Banani, Dhaka-1213, Bangladesh
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-[10px] bg-[#EFF6FF] text-[#1877F2] flex items-center justify-center shrink-0 mt-0.5">
                  <Facebook className="w-4 h-4 fill-current" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-[#172033]">Official Facebook Page:</h4>
                    <span className="text-[10px] bg-[#1877F2] text-white px-2 py-0.5 rounded-full font-bold">
                      Verified
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    {language === 'bn' ? 'নতুন কালেকশন ও স্পেশাল ড্রপের আপডেট পেতে পেজটি ফলো করুন' : 'Follow our official page for upcoming drops & updates'}
                  </p>
                  <a
                    href="https://www.facebook.com/share/1YyLbooPsc/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold transition-all shadow-xs"
                  >
                    <Facebook className="w-3.5 h-3.5 fill-white" />
                    <span>{language === 'bn' ? 'ফেসবুকে ফলো করুন' : 'Follow on Facebook'}</span>
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-[10px] bg-[#F1F5F9] text-[#172033] flex items-center justify-center shrink-0 mt-0.5">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[#172033]">Operating Hours:</h4>
                  <p className="mt-0.5">10:00 AM – 10:00 PM (Asia/Dhaka)</p>
                  <p className="text-[11px] text-[#94A3B8]">Saturday to Friday (7 Days Active)</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 sm:p-8 shadow-xs">
            {submitted ? (
              <div className="text-center py-8 space-y-4">
                <div className="w-14 h-14 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-extrabold text-[#172033]">
                  {language === 'bn' ? 'বার্তা সফলভাবে পাঠানো হয়েছে!' : 'Message Dispatched!'}
                </h3>
                <p className="text-xs text-[#64748B] max-w-sm mx-auto">
                  {language === 'bn'
                    ? 'আমাদের কাস্টমার কেয়ার প্রতিনিধি শীঘ্রই আপনার সাথে যোগাযোগ করবেন। দ্রুত উত্তরের জন্য সরাসরি হোয়াটসঅ্যাপেও পাঠাতে পারেন:'
                    : "Thank you for reaching out. A ROCK'S support specialist will respond shortly. For instant reply, also send via WhatsApp:"}
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold transition-all shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{language === 'bn' ? 'হোয়াটসঅ্যাপে মেসেজ ওপেন করুন' : 'Open in WhatsApp'}</span>
                  </a>
                  <Button variant="outline" size="sm" onClick={() => setSubmitted(false)}>
                    {language === 'bn' ? 'আরেকটি বার্তা পাঠান' : 'Send Another Note'}
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label={language === 'bn' ? 'আপনার নাম *' : 'Your Name *'}
                    placeholder={language === 'bn' ? 'যেমন: সৌরভ ইসলাম' : 'e.g. Showrav Islam'}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                  <Input
                    label={language === 'bn' ? 'মোবাইল নম্বর *' : 'Phone Number *'}
                    placeholder="01712345678"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label={language === 'bn' ? 'ইমেইল' : 'Email Address'}
                    type="email"
                    placeholder="showrav@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                  <Input
                    label={language === 'bn' ? 'বিষয় (যেমন: সাইজ এক্সচেঞ্জ / অর্ডার)' : 'Subject'}
                    placeholder="Order query / Size inquiry"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1.5 uppercase tracking-wider">
                    {language === 'bn' ? 'আপনার বার্তা *' : 'Message *'}
                  </label>
                  <textarea
                    rows={4}
                    placeholder={language === 'bn' ? 'আপনার বিস্তারিত মতামত বা জিজ্ঞাসা লিখুন...' : 'Describe how we can help with your order or sizing...'}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    required
                    className="w-full bg-white border border-[#E2E8F0] text-sm text-[#172033] rounded-[14px] p-3 outline-none focus:border-[#FF8A32]"
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full font-bold shadow-md"
                  isLoading={loading}
                  rightIcon={<Send className="w-4 h-4" />}
                >
                  {language === 'bn' ? 'বার্তা পাঠান' : 'SEND MESSAGE'}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </PageContainer>
  );
};
