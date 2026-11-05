/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import {
  LayoutDashboard,
  Shirt,
  Layers,
  Boxes,
  ShoppingBag,
  Users,
  Tag,
  Image as ImageIcon,
  Settings,
  ShieldAlert,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Bell,
  ChevronRight,
  FileSpreadsheet,
  Download,
  Star,
  Home,
} from 'lucide-react';
import { AdminService } from '../../services/adminService';
import { BrandLogo } from '../ui/BrandLogo';

export const AdminLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { adminUser, logout } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [pendingReviewsCount, setPendingReviewsCount] = useState(0);

  useEffect(() => {
    let active = true;
    AdminService.getPendingReviewsCount()
      .then((res) => {
        if (active) setPendingReviewsCount(res.pendingCount || 0);
      })
      .catch(() => {});

    const handleReviewsUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<{ pendingCount?: number }>;
      if (typeof customEvent.detail?.pendingCount === 'number') {
        setPendingReviewsCount(customEvent.detail.pendingCount);
      } else {
        AdminService.getPendingReviewsCount()
          .then((res) => {
            if (active) setPendingReviewsCount(res.pendingCount || 0);
          })
          .catch(() => {});
      }
    };

    window.addEventListener('rocks:reviews-updated', handleReviewsUpdated);
    return () => {
      active = false;
      window.removeEventListener('rocks:reviews-updated', handleReviewsUpdated);
    };
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const navItems: Array<{ label: string; path: string; icon: React.ReactNode; badge?: number }> = [
    { label: 'Overview', path: '/admin', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'Products', path: '/admin/products', icon: <Shirt className="w-4 h-4" /> },
    { label: 'Sheets Import', path: '/admin/sheets-import', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { label: 'Categories', path: '/admin/categories', icon: <Layers className="w-4 h-4" /> },
    { label: 'Inventory', path: '/admin/inventory', icon: <Boxes className="w-4 h-4" /> },
    { label: 'Orders', path: '/admin/orders', icon: <ShoppingBag className="w-4 h-4" /> },
    { label: 'Reviews', path: '/admin/reviews', icon: <Star className="w-4 h-4" />, badge: pendingReviewsCount },
    { label: 'Customers', path: '/admin/customers', icon: <Users className="w-4 h-4" /> },
    { label: 'Coupons', path: '/admin/coupons', icon: <Tag className="w-4 h-4" /> },
    { label: 'Media Library', path: '/admin/media', icon: <ImageIcon className="w-4 h-4" /> },
    { label: 'Homepage', path: '/admin/homepage', icon: <Home className="w-4 h-4" /> },
    { label: 'Store Settings', path: '/admin/settings', icon: <Settings className="w-4 h-4" /> },
    { label: 'Audit Logs', path: '/admin/audit-logs', icon: <ShieldAlert className="w-4 h-4" /> },
  ];

  const roleLabels: Record<string, { label: string; color: string }> = {
    super_admin: { label: 'SUPER ADMIN', color: 'bg-[#FF8A32] text-white' },
    admin: { label: 'ADMIN', color: 'bg-[#38BDF8] text-white' },
    product_manager: { label: 'PRODUCT MGR', color: 'bg-[#818CF8] text-white' },
    order_manager: { label: 'ORDER MGR', color: 'bg-[#34D399] text-[#064E3B]' },
    viewer: { label: 'VIEWER', color: 'bg-[#94A3B8] text-white' },
  };

  const roleInfo = adminUser?.role ? roleLabels[adminUser.role] : { label: 'STAFF', color: 'bg-[#94A3B8] text-white' };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row text-left antialiased">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-[#172033] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40 border-b border-white/10">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMobileSidebarOpen(true)}
            className="p-1.5 rounded-lg bg-white/10 text-white"
          >
            <Menu className="w-5 h-5" />
          </button>
          <BrandLogo
            dark={true}
            imageClassName="h-7 w-auto"
            textClassName="text-sm font-black text-white"
            subtext="ADMIN"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${roleInfo.color}`}>
            {roleInfo.label}
          </span>
        </div>
      </div>

      {/* Sidebar (Desktop & Mobile Drawer) */}
      <aside
        className={`fixed md:sticky top-0 inset-y-0 left-0 z-50 w-64 bg-[#172033] text-white flex flex-col justify-between border-r border-white/10 transition-transform duration-300 md:translate-x-0 ${
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Brand header */}
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <Link to="/admin" className="block focus:outline-none">
              <BrandLogo
                dark={true}
                imageClassName="h-9 w-auto"
                textClassName="text-lg font-black text-white"
                subtext="ADMIN HUB • ASIA/DHAKA"
              />
            </Link>
            <button
              onClick={() => setIsMobileSidebarOpen(false)}
              className="md:hidden text-[#94A3B8] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-220px)]">
            {navItems.map((item) => {
              const isActive =
                item.path === '/admin'
                  ? location.pathname === '/admin'
                  : location.pathname.startsWith(item.path);

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[12px] text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-[#FF8A32] text-white shadow-xs'
                      : 'text-[#94A3B8] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={isActive ? 'text-white' : 'text-[#38BDF8]'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black leading-none ${
                        isActive
                          ? 'bg-white text-[#FF8A32]'
                          : 'bg-[#FF8A32] text-white'
                      }`}
                      title={`${item.badge} pending review${item.badge > 1 ? 's' : ''}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Card & Logout */}
        <div className="p-4 border-t border-white/10 bg-black/20 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#FFF0E3] text-[#FF8A32] font-black text-xs flex items-center justify-center shrink-0">
              {adminUser?.name?.charAt(0) || 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{adminUser?.name}</p>
              <span className={`inline-block text-[9px] font-extrabold px-2 py-0.2 rounded-full uppercase mt-0.5 ${roleInfo.color}`}>
                {roleInfo.label}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <Link
              to="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#38BDF8] hover:underline"
            >
              <span>View Storefront</span>
              <ExternalLink className="w-3 h-3" />
            </Link>

            <button
              onClick={handleLogout}
              className="text-xs font-bold text-[#DC2626] hover:text-[#EF4444] flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Desktop Top Header Bar */}
        <header className="hidden md:flex h-16 bg-white border-b border-[#E2E8F0] px-6 items-center justify-between sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#64748B]">
            <span>ROCK'S Operations</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#172033] font-bold capitalize">
              {location.pathname.replace('/admin', '').replace('/', '') || 'Dashboard Overview'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                try {
                  await AdminService.downloadStorefrontHtml();
                } catch (e: any) {
                  alert(e.message || 'Failed to download HTML');
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
              title="Download Complete Standalone Storefront HTML"
            >
              <Download className="w-3.5 h-3.5 text-[#FF8A32]" />
              <span>Download Full HTML</span>
            </button>

            <Link
              to="/"
              target="_blank"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#E0F2FE] text-[#0284C7] hover:bg-[#bae6fd] text-xs font-bold transition-colors"
            >
              <span>Public Storefront</span>
              <ExternalLink className="w-3 h-3" />
            </Link>

            <div className="flex items-center gap-2 pl-2 border-l border-[#E2E8F0]">
              <div className="text-right">
                <span className="block text-xs font-bold text-[#172033]">{adminUser?.name}</span>
                <span className="block text-[10px] text-[#94A3B8] uppercase">{adminUser?.email}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic page container */}
        <div className="p-4 sm:p-6 lg:p-8 flex-1">
          {children || <Outlet />}
        </div>
      </main>

      {/* Mobile backdrop */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
        />
      )}
    </div>
  );
};
