/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AdminService } from '../../services/adminService';
import { DbStoreSettings } from '../../server/db/types';
import {
  Settings,
  Save,
  CheckCircle2,
  AlertCircle,
  Truck,
  Phone,
  Bell,
  Shield,
  KeyRound,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Download,
  Code2,
  Copy,
  Check,
  FileCode,
  RefreshCw,
  Send,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  FileText,
} from 'lucide-react';

export const AdminSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<DbStoreSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Google Sheets Order Sync state
  const [orderSyncEnabled, setOrderSyncEnabled] = useState(false);
  const [orderWebhookUrl, setOrderWebhookUrl] = useState('');
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);
  const [webhookTestResult, setWebhookTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncAllResult, setSyncAllResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [showScriptModal, setShowScriptModal] = useState(false);
  const [appsScriptCode, setAppsScriptCode] = useState('');
  const [copiedScript, setCopiedScript] = useState(false);

  // HTML Export state
  const [isDownloadingHtml, setIsDownloadingHtml] = useState(false);
  const [isDownloadingCatalog, setIsDownloadingCatalog] = useState(false);
  const [isDownloadingOrders, setIsDownloadingOrders] = useState(false);
  const [isDownloadingCsv, setIsDownloadingCsv] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  useEffect(() => {
    AdminService.getSettings()
      .then((data) => {
        setSettings(data);
        setOrderSyncEnabled((data as any).googleSheetsOrderSyncEnabled ?? false);
        setOrderWebhookUrl((data as any).googleSheetsOrderWebhookUrl ?? '');
      })
      .catch((err) => setError(err.message || 'Failed to load store settings'))
      .finally(() => setLoading(false));

    // Preload Apps Script template
    AdminService.getGoogleAppsScriptCode()
      .then((code) => setAppsScriptCode(code))
      .catch((err) => console.error(err));
  }, []);

  const handleChange = (field: keyof DbStoreSettings, value: any) => {
    if (!settings) return;
    setSettings({ ...settings, [field]: value });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSuccess(false);
    setError(null);
    try {
      const payload: Partial<DbStoreSettings> = {
        ...settings,
        googleSheetsOrderSyncEnabled: orderSyncEnabled,
        googleSheetsOrderWebhookUrl: orderWebhookUrl.trim(),
      } as any;

      const updated = await AdminService.updateSettings(payload);
      setSettings(updated);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3500);
    } catch (err: any) {
      setError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  // Handle password change
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Please fill in all password fields.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await AdminService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setPasswordSuccess(res.message || 'Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(null), 5000);
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to change password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Test webhook
  const handleTestWebhook = async () => {
    if (!orderWebhookUrl.trim()) {
      setWebhookTestResult({
        success: false,
        message: 'Please enter your Google Apps Script Webhook URL first.',
      });
      return;
    }

    setIsTestingWebhook(true);
    setWebhookTestResult(null);
    try {
      const res = await AdminService.testGoogleSheetsOrderWebhook(orderWebhookUrl.trim());
      setWebhookTestResult(res);
    } catch (err: any) {
      setWebhookTestResult({ success: false, message: err.message || 'Test failed' });
    } finally {
      setIsTestingWebhook(false);
    }
  };

  // Sync all existing orders
  const handleSyncAllOrders = async () => {
    setIsSyncingAll(true);
    setSyncAllResult(null);
    try {
      const res = await AdminService.syncAllOrdersToGoogleSheets(orderWebhookUrl.trim());
      setSyncAllResult(res);
      setTimeout(() => setSyncAllResult(null), 5000);
    } catch (err: any) {
      setSyncAllResult({ success: false, message: err.message || 'Sync failed' });
    } finally {
      setIsSyncingAll(false);
    }
  };

  // HTML & CSV Downloads
  const handleDownloadStorefrontHtml = async () => {
    setIsDownloadingHtml(true);
    try {
      await AdminService.downloadStorefrontHtml();
      setExportNotice('Full Storefront standalone HTML downloaded successfully!');
      setTimeout(() => setExportNotice(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Failed to download HTML');
    } finally {
      setIsDownloadingHtml(false);
    }
  };

  const handleDownloadProductsCatalog = async () => {
    setIsDownloadingCatalog(true);
    try {
      await AdminService.downloadProductsCatalogHtml();
      setExportNotice('Products Catalog printable HTML downloaded successfully!');
      setTimeout(() => setExportNotice(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Failed to download catalog HTML');
    } finally {
      setIsDownloadingCatalog(false);
    }
  };

  const handleDownloadOrdersReport = async () => {
    setIsDownloadingOrders(true);
    try {
      await AdminService.downloadOrdersReportHtml();
      setExportNotice('Orders Ledger report HTML downloaded successfully!');
      setTimeout(() => setExportNotice(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Failed to download orders HTML');
    } finally {
      setIsDownloadingOrders(false);
    }
  };

  const handleDownloadOrdersCsv = async () => {
    setIsDownloadingCsv(true);
    try {
      await AdminService.downloadOrdersCsv();
      setExportNotice('Orders CSV downloaded successfully!');
      setTimeout(() => setExportNotice(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Failed to download orders CSV');
    } finally {
      setIsDownloadingCsv(false);
    }
  };

  const handleCopyScript = () => {
    if (!appsScriptCode) return;
    navigator.clipboard.writeText(appsScriptCode);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 3000);
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <div className="w-8 h-8 border-4 border-[#FF8A32] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="p-8 text-center bg-white rounded-[22px] border border-[#E2E8F0]">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-2" />
        <p className="font-bold text-[#172033]">Failed to load settings</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FF8A32] bg-[#FFF0E3] px-2.5 py-0.5 rounded-full inline-block mb-1">
            CONTROL CENTER
          </span>
          <h1 className="text-2xl font-black text-[#172033] tracking-tight uppercase">
            Store Settings &amp; Integrations
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Admin password security, live Google Sheets order automation, full HTML backup exports, and store configurations.
          </p>
        </div>
      </div>

      {success && (
        <div className="p-4 rounded-[16px] bg-[#DCFCE7] border border-[#86EFAC] text-[#16A34A] text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          Settings successfully updated and saved to persistent database.
        </div>
      )}

      {exportNotice && (
        <div className="p-4 rounded-[16px] bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#38BDF8]" />
          {exportNotice}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-[16px] bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* ============================================================== */}
      {/* FEATURE 1: ADMIN PASSWORD CHANGE (User Request 1) */}
      {/* ============================================================== */}
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-gradient-to-br from-[#FF8A32] to-[#FF6B00] text-white rounded-xl shadow-xs">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-[#172033] uppercase">
                Change Admin Password (এডমিন পাসওয়ার্ড পরিবর্তন)
              </h2>
              <p className="text-[11px] text-[#64748B]">
                Update your administrator credentials with secure bcrypt encryption
              </p>
            </div>
          </div>
        </div>

        {passwordSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{passwordSuccess}</span>
          </div>
        )}

        {passwordError && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{passwordError}</span>
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Current Password */}
            <div>
              <label className="block font-bold text-[#475569] mb-1">
                Current Password <span className="text-[#FF8A32]">*</span>
              </label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full pl-3 pr-9 py-2.5 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-xs outline-none focus:border-[#FF8A32]"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block font-bold text-[#475569] mb-1">
                New Password <span className="text-[#FF8A32]">*</span> (Min 6 chars)
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new strong password"
                  className="w-full pl-3 pr-9 py-2.5 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-xs outline-none focus:border-[#FF8A32]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block font-bold text-[#475569] mb-1">
                Confirm New Password <span className="text-[#FF8A32]">*</span>
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-type new password"
                className="w-full px-3 py-2.5 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-xs outline-none focus:border-[#FF8A32]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isChangingPassword}
              className="px-5 py-2.5 rounded-[14px] bg-[#172033] hover:bg-[#1E293B] text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-xs transition-colors disabled:opacity-50"
            >
              {isChangingPassword ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5 text-[#FF8A32]" />
                  <span>Change Password Now</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* ============================================================== */}
      {/* FEATURE 2: GOOGLE SHEETS LIVE ORDER SYNC (User Request 2) */}
      {/* ============================================================== */}
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-gradient-to-br from-[#10B981] to-[#059669] text-white rounded-xl shadow-xs">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-[#172033] uppercase">
                Google Sheets Live Order Sync (প্রত্যেক অর্ডার অটো সেভ)
              </h2>
              <p className="text-[11px] text-[#64748B]">
                Automatically append every customer order into your Google Sheet the instant it is placed
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowScriptModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
            >
              <Code2 className="w-3.5 h-3.5 text-[#FF8A32]" />
              <span>Get Google Apps Script Code</span>
            </button>
          </div>
        </div>

        {/* Sync Toggle & Webhook URL Input */}
        <div className="space-y-4 text-xs">
          {/* Toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <span className="font-bold text-slate-800 block text-xs">
                Enable Automatic Google Sheet Order Logging
              </span>
              <span className="text-[11px] text-slate-500">
                Whenever a customer places an order via COD or online, a new row will be appended automatically.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={orderSyncEnabled}
                onChange={(e) => setOrderSyncEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#10B981]" />
            </label>
          </div>

          {/* Webhook Input */}
          <div>
            <label className="block font-bold text-[#475569] mb-1">
              Google Apps Script Web App URL <span className="text-[#FF8A32]">*</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={orderWebhookUrl}
                onChange={(e) => setOrderWebhookUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycbx.../exec"
                className="flex-1 px-3.5 py-2.5 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-xs font-mono outline-none focus:border-[#FF8A32]"
              />
              <button
                type="button"
                onClick={handleTestWebhook}
                disabled={isTestingWebhook || !orderWebhookUrl.trim()}
                className="px-4 py-2.5 rounded-[14px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 shrink-0"
              >
                {isTestingWebhook ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5 text-emerald-600" />
                )}
                <span>Test Webhook</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Follow our 1-minute guide below to get your free Web App URL from Google Sheets.
            </p>
          </div>

          {/* Webhook test feedback */}
          {webhookTestResult && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-2 animate-fadeIn ${
                webhookTestResult.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {webhookTestResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{webhookTestResult.message}</span>
            </div>
          )}

          {/* Batch Sync & CSV Export Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSyncAllOrders}
                disabled={isSyncingAll || !orderWebhookUrl.trim()}
                className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingAll ? 'animate-spin' : ''}`} />
                <span>Sync All Backlogged Orders to Sheet</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadOrdersCsv}
                disabled={isDownloadingCsv}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#FF8A32]" />
                <span>Download Orders CSV</span>
              </button>
            </div>

            {(settings as any).googleSheetsLastOrderSyncAt && (
              <span className="text-[11px] text-slate-400">
                Last synced:{' '}
                {new Date((settings as any).googleSheetsLastOrderSyncAt).toLocaleString('en-BD')}
              </span>
            )}
          </div>

          {syncAllResult && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-bold">
              {syncAllResult.message}
            </div>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* FEATURE 3: COMPLETE HTML DOWNLOAD (User Request 3) */}
      {/* ============================================================== */}
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-gradient-to-br from-[#38BDF8] to-[#0284C7] text-white rounded-xl shadow-xs">
              <FileCode className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-[#172033] uppercase">
                Download Complete HTML Webpage (সম্পুর্ণ HTML ডাউনলোড)
              </h2>
              <p className="text-[11px] text-[#64748B]">
                Export self-contained, offline-compatible HTML files of the full website storefront, products catalog, and orders
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Card 1: Full Storefront HTML */}
          <div className="p-4 rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-black text-[#172033] text-sm">Full Storefront HTML</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-[#FF8A32]">
                  Standalone
                </span>
              </div>
              <p className="text-slate-500 text-[11px] leading-relaxed">
                Complete single-file HTML document containing full stylesheets, hero banners, active products grid with images, BDT pricing, and offline search.
              </p>
            </div>

            <button
              type="button"
              onClick={handleDownloadStorefrontHtml}
              disabled={isDownloadingHtml}
              className="w-full py-2.5 rounded-xl bg-[#172033] hover:bg-[#FF8A32] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloadingHtml ? 'Generating HTML...' : 'Download Storefront HTML'}</span>
            </button>
          </div>

          {/* Card 2: Products Catalog HTML */}
          <div className="p-4 rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-black text-[#172033] text-sm">Products Catalog HTML</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-[#0284C7]">
                  Printable
                </span>
              </div>
              <p className="text-slate-500 text-[11px] leading-relaxed">
                Structured HTML catalog of all products with SKUs, retail and wholesale prices, variant stocks, and categories. Print or save as PDF.
              </p>
            </div>

            <button
              type="button"
              onClick={handleDownloadProductsCatalog}
              disabled={isDownloadingCatalog}
              className="w-full py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
            >
              <FileText className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{isDownloadingCatalog ? 'Preparing...' : 'Download Catalog HTML'}</span>
            </button>
          </div>

          {/* Card 3: Orders Ledger HTML */}
          <div className="p-4 rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-black text-[#172033] text-sm">Customer Orders HTML</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Ledger Report
                </span>
              </div>
              <p className="text-slate-500 text-[11px] leading-relaxed">
                Master customer order ledger with phone numbers, delivery addresses, item snapshots, payments, and fulfillment statuses.
              </p>
            </div>

            <button
              type="button"
              onClick={handleDownloadOrdersReport}
              disabled={isDownloadingOrders}
              className="w-full py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isDownloadingOrders ? 'Preparing...' : 'Download Orders HTML'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* STORE CONFIGURATIONS (Delivery, Hotlines, Gateways) */}
      {/* ============================================================== */}
      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* Brand & Support Lines */}
        <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6 space-y-4">
          <h2 className="text-sm font-black text-[#172033] uppercase flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#FF8A32]" />
            Brand Identity & Support Lines
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-[#475569] mb-1">Store Name</label>
              <input
                type="text"
                value={settings.storeName}
                onChange={(e) => handleChange('storeName', e.target.value)}
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-[#475569] mb-1">Tagline</label>
              <input
                type="text"
                value={settings.storeTagline}
                onChange={(e) => handleChange('storeTagline', e.target.value)}
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-[#475569] mb-1">Bangladesh Hotline</label>
              <input
                type="text"
                value={settings.hotline}
                onChange={(e) => handleChange('hotline', e.target.value)}
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-[#475569] mb-1">Support Email</label>
              <input
                type="email"
                value={settings.supportEmail}
                onChange={(e) => handleChange('supportEmail', e.target.value)}
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-bold text-[#475569] mb-1">Official Facebook Page URL</label>
              <input
                type="text"
                value={settings.socialFacebook || ''}
                onChange={(e) => handleChange('socialFacebook', e.target.value)}
                placeholder="https://www.facebook.com/share/..."
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-xs font-mono"
              />
            </div>
          </div>
        </div>

        {/* Delivery Charges */}
        <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6 space-y-4">
          <h2 className="text-sm font-black text-[#172033] uppercase flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#10B981]" />
            Delivery Rates (BDT ৳)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-[#475569] mb-1">Inside Dhaka Fee (৳)</label>
              <input
                type="number"
                value={settings.deliveryChargeInsideDhaka}
                onChange={(e) => handleChange('deliveryChargeInsideDhaka', parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-[#475569] mb-1">Outside Dhaka Fee (৳)</label>
              <input
                type="number"
                value={settings.deliveryChargeOutsideDhaka}
                onChange={(e) => handleChange('deliveryChargeOutsideDhaka', parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-[#475569] mb-1">Free Delivery Min (৳)</label>
              <input
                type="number"
                value={settings.freeDeliveryThreshold}
                onChange={(e) => handleChange('freeDeliveryThreshold', parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Announcement Tickers */}
        <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6 space-y-4">
          <h2 className="text-sm font-black text-[#172033] uppercase flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#38BDF8]" />
            Header Announcement Ticker
          </h2>

          <div className="space-y-3">
            <div>
              <label className="block font-bold text-[#475569] mb-1">Bangla Ticker (বাংলা)</label>
              <input
                type="text"
                value={settings.announcementTickerBn}
                onChange={(e) => handleChange('announcementTickerBn', e.target.value)}
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-[#475569] mb-1">English Ticker</label>
              <input
                type="text"
                value={settings.announcementTickerEn}
                onChange={(e) => handleChange('announcementTickerEn', e.target.value)}
                className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Customer Review Approval Setting */}
        <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6 space-y-4">
          <h2 className="text-sm font-black text-[#172033] uppercase flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#FF8A32]" />
            Customer Reviews Moderation (রিভিউ অনুমোদন সেটিং)
          </h2>

          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <span className="font-bold text-slate-800 block text-xs">
                Review approval required (ON by default)
              </span>
              <span className="text-[11px] text-slate-500">
                When ON, new customer reviews are saved as &ldquo;pending&rdquo; and stay hidden until you approve them in Admin &gt; Reviews. When OFF, new reviews are published immediately.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
              <input
                type="checkbox"
                checked={settings.reviewApprovalRequired !== false}
                onChange={(e) => handleChange('reviewApprovalRequired', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#10B981]" />
            </label>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-[14px] bg-[#FF8A32] hover:bg-[#F47720] text-white font-black text-sm flex items-center gap-2 shadow-sm transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving Configurations...' : 'Save All Settings'}
          </button>
        </div>
      </form>

      {/* MODAL: Google Apps Script Code */}
      {showScriptModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-fadeIn text-xs">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <Code2 className="w-5 h-5 text-[#10B981]" />
                <div>
                  <h3 className="text-base font-black text-[#172033]">
                    Google Sheets Order Receiver Script
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Paste this script into Google Sheets to automatically record all live orders
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowScriptModal(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-500"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200 text-emerald-900 space-y-1 text-xs">
                <p className="font-bold">Quick 30-Second Setup:</p>
                <ol className="list-decimal list-inside space-y-1 text-[11px]">
                  <li>Open your Google Sheet &gt; Click <strong>Extensions &gt; Apps Script</strong></li>
                  <li>Delete any existing text and paste the code below</li>
                  <li>Click <strong>Deploy &gt; New deployment</strong></li>
                  <li>Select type <strong>Web app</strong>, set Who has access to <strong>Anyone</strong></li>
                  <li>Click <strong>Deploy</strong> and copy the resulting Web App URL into the setting above!</li>
                </ol>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                    Apps Script Code
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="flex items-center gap-1 text-xs font-bold text-[#FF8A32] hover:underline"
                  >
                    {copiedScript ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-600">Copied to Clipboard!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 bg-slate-900 text-slate-100 rounded-xl font-mono text-[11px] overflow-x-auto max-h-64">
                  {appsScriptCode}
                </pre>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleCopyScript}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedScript ? 'Copied!' : 'Copy Code'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowScriptModal(false)}
                className="px-4 py-2 rounded-xl bg-[#172033] text-white font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
