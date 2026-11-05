/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { AdminAuthProvider } from './context/AdminAuthContext';

// Layout Components (Customer Facing)
import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { testFirestoreConnection } from './lib/firebase';

// Drawers & Modals (Customer Facing)
import { CartDrawer } from './components/cart/CartDrawer';
import { QuickAddModal } from './components/product/QuickAddModal';
import { SizeGuideModal } from './components/product/SizeGuideModal';
import { QuickSearchModal } from './components/common/QuickSearchModal';
import { FloatingWhatsAppButton } from './components/common/FloatingWhatsAppButton';
import { ToastContainer } from './components/ui/ToastContainer';

// Storefront Pages
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { CategoryPage } from './pages/CategoryPage';
import { ProductPage } from './pages/ProductPage';
import { SearchPage } from './pages/SearchPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { AccountPage } from './pages/AccountPage';
import { AccountOrdersPage } from './pages/AccountOrdersPage';
import { AccountAddressesPage } from './pages/AccountAddressesPage';
import { WishlistPage } from './pages/WishlistPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { FAQPage } from './pages/FAQPage';
import { SizeGuidePage } from './pages/SizeGuidePage';
import {
  ShippingPolicyPage,
  ReturnPolicyPage,
  RefundPolicyPage,
  PrivacyPolicyPage,
  TermsPage,
} from './pages/PolicyPages';
import { WhyAdvancePage } from './pages/WhyAdvancePage';
import { NotFoundPage } from './pages/NotFoundPage';

// Admin Components & Lazy-Loaded Pages
import { AdminLayout } from './components/admin/AdminLayout';
import { ProtectedAdminRoute } from './components/admin/ProtectedAdminRoute';
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage })));
const AdminProductEditPage = lazy(() => import('./pages/admin/AdminProductEditPage').then((m) => ({ default: m.AdminProductEditPage })));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage })));
const AdminInventoryPage = lazy(() => import('./pages/admin/AdminInventoryPage').then((m) => ({ default: m.AdminInventoryPage })));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage })));
const AdminOrderDetailsPage = lazy(() => import('./pages/admin/AdminOrderDetailsPage').then((m) => ({ default: m.AdminOrderDetailsPage })));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage })));
const AdminCouponsPage = lazy(() => import('./pages/admin/AdminCouponsPage').then((m) => ({ default: m.AdminCouponsPage })));
const AdminMediaPage = lazy(() => import('./pages/admin/AdminMediaPage').then((m) => ({ default: m.AdminMediaPage })));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })));
const AdminAuditLogsPage = lazy(() => import('./pages/admin/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage })));
const AdminSheetsImportPage = lazy(() => import('./pages/admin/AdminSheetsImportPage').then((m) => ({ default: m.AdminSheetsImportPage })));
const AdminReviewsPage = lazy(() => import('./pages/admin/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage })));
const AdminHomepagePage = lazy(() => import('./pages/admin/AdminHomepagePage').then((m) => ({ default: m.AdminHomepagePage })));

// Scroll to top helper
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    testFirestoreConnection();
  }, []);

  return null;
}

// App Layout Controller
function MainLayout() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-xs font-bold text-[#64748B]">
            Loading Admin Operations...
          </div>
        }
      >
        <Routes>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin/*"
            element={
              <ProtectedAdminRoute>
                <AdminLayout>
                  <Routes>
                    <Route path="/" element={<AdminDashboardPage />} />
                    <Route path="products" element={<AdminProductsPage />} />
                    <Route path="products/new" element={<AdminProductEditPage />} />
                    <Route path="products/:id/edit" element={<AdminProductEditPage />} />
                    <Route path="sheets-import" element={<AdminSheetsImportPage />} />
                    <Route path="categories" element={<AdminCategoriesPage />} />
                    <Route path="inventory" element={<AdminInventoryPage />} />
                    <Route path="orders" element={<AdminOrdersPage />} />
                    <Route path="orders/:id" element={<AdminOrderDetailsPage />} />
                    <Route path="reviews" element={<AdminReviewsPage />} />
                    <Route path="customers" element={<AdminCustomersPage />} />
                    <Route path="coupons" element={<AdminCouponsPage />} />
                    <Route path="media" element={<AdminMediaPage />} />
                    <Route path="homepage" element={<AdminHomepagePage />} />
                    <Route path="settings" element={<AdminSettingsPage />} />
                    <Route path="audit-logs" element={<AdminAuditLogsPage />} />
                  </Routes>
                </AdminLayout>
              </ProtectedAdminRoute>
            }
          />
        </Routes>
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col bg-[#F8FAFC] text-[#172033]">
      {/* Top Announcement Bar with Bangladesh Hotline & Language Toggle */}
      <AnnouncementBar />

      {/* Sticky Storefront Header */}
      <Header />

      {/* Customer Facing Routes */}
      <div className="flex-1 w-full max-w-full overflow-x-hidden">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/category/:slug" element={<CategoryPage />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/account/orders" element={<AccountOrdersPage />} />
          <Route path="/account/addresses" element={<AccountAddressesPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/track-order" element={<OrderTrackingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/size-guide" element={<SizeGuidePage />} />
          <Route path="/shipping-policy" element={<ShippingPolicyPage />} />
          <Route path="/return-policy" element={<ReturnPolicyPage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/why-advance" element={<WhyAdvancePage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>

      {/* Global Storefront Footer with Bangladesh Payment Methods */}
      <Footer />

      {/* Global Interactive Modals & Drawers */}
      <CartDrawer />
      <QuickAddModal />
      <SizeGuideModal />
      <QuickSearchModal />
      <FloatingWhatsAppButton />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AdminAuthProvider>
        <StoreProvider>
          <ScrollToTop />
          <MainLayout />
        </StoreProvider>
      </AdminAuthProvider>
    </Router>
  );
}
