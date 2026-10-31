/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Truck, CheckCircle2, Clock, MapPin, PackageCheck, Search } from 'lucide-react';

export const OrderTrackingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';
  const [orderId, setOrderId] = useState(initialId);
  const [phone, setPhone] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<any>(null);

  const { language } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTrack = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!orderId.trim() || !phone.trim()) {
      setError(
        language === 'bn'
          ? 'অর্ডার ট্র্যাক করতে অর্ডার আইডি এবং চেকআউটে ব্যবহৃত মোবাইল নম্বর দুটিই প্রদান করুন।'
          : 'Both Order ID and checkout phone number are required to track your order.'
      );
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const q = encodeURIComponent(orderId.trim().toUpperCase());
      const p = `?phone=${encodeURIComponent(phone.trim())}`;
      const res = await fetch(`/api/orders/track/${q}${p}`);
      const data = await res.json();

      if (res.status === 400 || res.status === 403) {
        setError(data.error || (language === 'bn' ? 'নিরাপত্তার স্বার্থে চেকআউটে ব্যবহৃত সঠিক ফোন নম্বর প্রদান করুন।' : 'Phone number verification failed. Please enter the number used at checkout.'));
        setTrackedOrder(null);
        return;
      }

      if (res.ok && data.success && data.order) {
        const ord = data.order;
        const statusStepMap: Record<string, number> = {
          pending: 1,
          confirmed: 2,
          processing: 2,
          shipped: 3,
          delivered: 5,
          cancelled: 0,
        };
        setTrackedOrder({
          id: ord.orderNumber,
          phone: phone.trim(),
          status: ord.orderStatus,
          paymentStatus: ord.paymentStatus,
          step: statusStepMap[ord.orderStatus] || 2,
          courier: ord.courierName || 'Steadfast / Pathao Logistics',
          trackingCode: ord.trackingNumber || 'Pending Dispatch',
          expectedDelivery: ord.district?.toLowerCase().includes('dhaka')
            ? 'Within 24-48 hours (Dhaka)'
            : 'Within 3-5 days (Outside Dhaka)',
          items: ord.items?.map((i: any) => `${i.productName || 'Streetwear Fit'} (${i.size || 'M'})`) || [],
        });
      } else {
        setError(data.error || (language === 'bn' ? 'অর্ডারটি পাওয়া যায়নি। সঠিক আইডি দিন।' : 'Order not found. Please verify the order ID.'));
        setTrackedOrder(null);
      }
    } catch {
      setError(language === 'bn' ? 'ট্র্যাকিং সার্ভারে সংযোগ ব্যর্থ হয়েছে।' : 'Could not connect to tracking server. Please try again.');
      setTrackedOrder(null);
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { title: 'Order Placed', titleBn: 'অর্ডার গৃহীত', desc: 'Received & Queued' },
    { title: 'Confirmed & Packed', titleBn: 'প্যাক সম্পন্ন', desc: 'Quality inspected in Dhaka' },
    { title: 'Handed to Courier', titleBn: 'কুরিয়ারে হস্তান্তর', desc: 'On transit to hub' },
    { title: 'Out for Delivery', titleBn: 'ডেলিভারিতে বের হয়েছে', desc: 'Rider assigned' },
    { title: 'Delivered', titleBn: 'ডেলিভার্ড', desc: 'Received by customer' },
  ];

  return (
    <PageContainer maxWidth="md">
      <div className="text-left mb-8 pb-4 border-b border-[#E2E8F0]">
        <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF8A32] bg-[#FFF0E3] px-3 py-1 rounded-full inline-block mb-1">
          LOGISTICS
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#172033] uppercase">
          {language === 'bn' ? 'লাইভ অর্ডার ট্র্যাকিং' : 'TRACK YOUR ORDER'}
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-1">
          {language === 'bn'
            ? 'আপনার অর্ডার আইডি এবং ফোন নম্বর দিয়ে রিয়েল-টাইম ডেলিভারি আপডেট দেখুন।'
            : "Enter your ROCK'S order ID and checkout phone number to check real-time courier status."}
        </p>
      </div>

      {/* Tracking Form */}
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 shadow-xs mb-8 text-left">
        <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
          <div className="sm:col-span-5">
            <Input
              label={language === 'bn' ? 'অর্ডার আইডি *' : 'Order ID *'}
              placeholder="RCK-123456"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              required
            />
          </div>
          <div className="sm:col-span-4">
            <Input
              label={language === 'bn' ? 'মোবাইল নম্বর *' : 'Phone Number *'}
              placeholder="017XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
          <div className="sm:col-span-3">
            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full font-bold h-11"
              isLoading={loading}
              leftIcon={<Search className="w-4 h-4" />}
            >
              {language === 'bn' ? 'ট্র্যাক করুন' : 'Track'}
            </Button>
          </div>
        </form>
        {error && (
          <div className="mt-4 p-3.5 rounded-[12px] bg-[#FEE2E2] border border-[#DC2626]/20 text-xs font-bold text-[#DC2626]">
            {error}
          </div>
        )}
      </div>

      {/* Tracking Progress Timeline */}
      {trackedOrder && (
        <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 sm:p-8 shadow-sm text-left space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
            <div>
              <span className="text-xs text-[#94A3B8]">Active Shipment:</span>
              <h3 className="font-extrabold text-base text-[#172033]">{trackedOrder.id}</h3>
            </div>
            <div className="text-right">
              <span className="text-xs text-[#94A3B8]">Courier Partner:</span>
              <p className="font-bold text-xs text-[#0284C7]">{trackedOrder.courier}</p>
            </div>
          </div>

          {/* Stepper */}
          <div className="relative pl-6 space-y-8 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-[#E2E8F0]">
            {steps.map((st, idx) => {
              const isCompleted = idx + 1 <= trackedOrder.step;
              const isCurrent = idx + 1 === trackedOrder.step;

              return (
                <div key={idx} className="relative flex items-start gap-4">
                  {/* Dot */}
                  <div
                    className={`absolute -left-6 mt-1 w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold z-10 ${
                      isCompleted
                        ? 'bg-[#16A34A] ring-4 ring-[#DCFCE7]'
                        : isCurrent
                        ? 'bg-[#FF8A32] ring-4 ring-[#FFF0E3]'
                        : 'bg-[#CBD5E1]'
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                  </div>

                  <div>
                    <h4
                      className={`text-sm font-bold ${
                        isCurrent
                          ? 'text-[#FF8A32]'
                          : isCompleted
                          ? 'text-[#172033]'
                          : 'text-[#94A3B8]'
                      }`}
                    >
                      {language === 'bn' ? st.titleBn : st.title}
                    </h4>
                    <p className="text-xs text-[#64748B] mt-0.5">{st.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-[16px] bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#64748B] space-y-1">
            <p><strong>Tracking Consignment:</strong> {trackedOrder.trackingCode}</p>
            <p><strong>Estimated Arrival:</strong> {trackedOrder.expectedDelivery}</p>
          </div>
        </div>
      )}
    </PageContainer>
  );
};
