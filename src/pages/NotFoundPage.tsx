/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { PageContainer } from '../components/layout/PageContainer';
import { Button } from '../components/ui/Button';
import { ArrowLeft, Compass } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  const { language } = useStore();

  return (
    <PageContainer maxWidth="sm">
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-8 sm:p-12 text-center shadow-xs space-y-5 my-12">
        <div className="w-16 h-16 rounded-[20px] bg-[#FFF0E3] text-[#FF8A32] mx-auto flex items-center justify-center">
          <Compass className="w-8 h-8" />
        </div>

        <div>
          <span className="text-4xl sm:text-6xl font-black text-[#172033] tracking-tighter block mb-1">
            404
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-[#172033] uppercase">
            {language === 'bn' ? 'পেজটি খুঁজে পাওয়া যায়নি' : 'PAGE NOT FOUND'}
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-2 leading-relaxed">
            {language === 'bn'
              ? 'আপনি যে পেজটিতে প্রবেশের চেষ্টা করছেন তা সরানো হয়েছে অথবা লিংকটি ভুল।'
              : 'The link you navigated to might be broken or the drop has retired.'}
          </p>
        </div>

        <div className="pt-2">
          <Link to="/">
            <Button variant="primary" size="lg" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              {language === 'bn' ? 'হোমপেজে ফিরে যান' : 'Back to Home'}
            </Button>
          </Link>
        </div>
      </div>
    </PageContainer>
  );
};
