/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileSpreadsheet,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  ExternalLink,
  HelpCircle,
  Eye,
  Clock,
  Settings,
  UploadCloud,
  Copy,
  FileText,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Sparkles,
  Check,
  ArrowRight,
  Filter,
  Trash2,
  Edit2,
  Tag,
  DollarSign,
  Package,
} from 'lucide-react';
import { AdminService } from '../../services/adminService';
import { AnalyzedSheetRow } from '../../server/services/sheetImportService';
import { DbSheetImportHistoryItem } from '../../server/db/types';

export const AdminSheetsImportPage: React.FC = () => {
  // State: Tab & Mode
  const [activeTab, setActiveTab] = useState<'import' | 'history' | 'settings'>('import');
  const [inputMode, setInputMode] = useState<'url' | 'csv'>('url');

  // Input states
  const [spreadsheetUrl, setSpreadsheetUrl] = useState('');
  const [gid, setGid] = useState('0');
  const [csvText, setCsvText] = useState('');

  // Fetching & Analysis states
  const [isFetching, setIsFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [analyzedData, setAnalyzedData] = useState<{
    spreadsheetId?: string;
    totalRows: number;
    readyCount: number;
    updateCount: number;
    warningCount: number;
    errorCount: number;
    rows: AnalyzedSheetRow[];
  } | null>(null);

  // Filter & Search states
  const [statusFilter, setStatusFilter] = useState<'all' | 'ready' | 'update_existing' | 'warning' | 'errors'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRowIndices, setSelectedRowIndices] = useState<Set<number>>(new Set());

  // Import configuration
  const [importPolicy, setImportPolicy] = useState<'update_existing' | 'skip_duplicates' | 'import_all'>('update_existing');
  const [defaultStatus, setDefaultStatus] = useState<'active' | 'draft'>('active');

  // Execution states
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<{
    importedCount: number;
    updatedCount: number;
    skippedCount: number;
    errorsCount: number;
    log: string[];
  } | null>(null);

  // History & Sync Settings states
  const [history, setHistory] = useState<DbSheetImportHistoryItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [syncSettings, setSyncSettings] = useState({
    enabled: false,
    spreadsheetUrl: '',
    frequencyHours: 24,
    importPolicy: 'update_existing',
    defaultStatus: 'active',
    lastSyncAt: null as string | null,
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSuccessMessage, setSettingsSuccessMessage] = useState<string | null>(null);

  // UI Accordion
  const [showInstructions, setShowInstructions] = useState(false);
  const [showColumnsModal, setShowColumnsModal] = useState(false);
  const [previewModalRow, setPreviewModalRow] = useState<AnalyzedSheetRow | null>(null);

  // Load History on tab switch
  useEffect(() => {
    if (activeTab === 'history') {
      loadHistory();
    } else if (activeTab === 'settings') {
      loadSettings();
    }
  }, [activeTab]);

  const loadHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const items = await AdminService.getSheetImportHistory();
      setHistory(items || []);
    } catch (err: any) {
      console.error('Failed to load history:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const loadSettings = async () => {
    try {
      const data = await AdminService.getSheetsSyncSettings();
      if (data) {
        setSyncSettings(data);
      }
    } catch (err: any) {
      console.error('Failed to load sync settings:', err);
    }
  };

  // Helper: Load Sample Google Sheet
  const handleLoadSample = () => {
    setInputMode('url');
    // Pre-populate with our verified Google Drive / Google Sheets format
    setSpreadsheetUrl('https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit?usp=sharing');
    setGid('0');
    setFetchError(null);
  };

  // Helper: Load Sample Raw CSV
  const handleLoadSampleCsv = () => {
    setInputMode('csv');
    setCsvText(`product_id,product_name,slug,description,category,subcategory,product_type,brand,price,sale_price,cost_price,sku,stock_quantity,stock_status,sizes,colors,material,fit,weight,tags,featured,new_arrival,status,main_image,image_2,image_3,image_4,image_5,front_mockup,back_mockup,sleeve_mockup,seo_title,seo_description
RCK-TS-01,Tokyo Cyber Kanji Drop Shoulder Tee,tokyo-cyber-kanji-drop-shoulder-tee,"Premium 240 GSM combed cotton drop shoulder t-shirt featuring high-density Japanese cyberpunk typography and relaxed oversized silhouette.",Anime & Graphics Drops,Graphic Tees,T-Shirt,ROCK'S,1250,1450,550,RCK-TS01-BLK,45,in_stock,"S, M, L, XL","Pitch Black, Bone White",240 GSM Combed Cotton,Drop Shoulder / Oversized,240,"anime, cyber, kanji, oversized, streetwear",TRUE,TRUE,active,https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800,https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800,,,,https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800,,,Tokyo Cyber Kanji Streetwear Tee | ROCK'S Bangladesh,"Buy Tokyo Cyber Kanji Drop Shoulder Streetwear Tee in Bangladesh with fast Cash on Delivery."
RCK-CG-02,Acid Wash Baggy Utility Cargo Pants,acid-wash-baggy-cargo-pants,"Heavyweight relaxed utility cargo pants with 6 tactical bellows pockets and elasticized ankle toggles for customizable streetwear stacking.",Baggy & Cargo Pants,Cargos,Pants,ROCK'S,2150,2650,950,RCK-CG02-OLV,30,in_stock,"M, L, XL","Olive Green, Washed Grey",320 GSM Cotton Twill,Baggy Relaxed Fit,320,"cargo, baggy, tactical, pants, streetwear",TRUE,FALSE,active,https://images.unsplash.com/photo-1517445312882-bc9910d016b7?w=800,,,,,,,,Acid Wash Baggy Cargo Pants | ROCK'S,"Heavyweight relaxed streetwear cargo pants with tactical utility pockets."
RCK-HD-03,Neon Ghost Heavyweight French Terry Hoodie,neon-ghost-heavyweight-hoodie,"380 GSM ultra-dense French Terry winter hoodie with thermal fleece hood, double-stitched kangaroo pocket, and reflective back graphic.",Hoodies & Sweatshirts,Winter Drops,Hoodie,ROCK'S,2450,2950,1100,RCK-HD03-BLK,25,in_stock,"M, L, XL, XXL",Onyx Black,380 GSM French Terry Cotton,Oversized Winter Fit,380,"hoodie, winter, streetwear, heavyweight, terry",TRUE,TRUE,active,https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800,,,,,,,,Neon Ghost Oversized Hoodie | ROCK'S,"Premium 380 GSM heavyweight French Terry streetwear hoodie in Dhaka."`);
    setFetchError(null);
  };

  // Download Sample CSV
  const handleDownloadTemplate = () => {
    window.open('/api/admin/sheets/template', '_blank');
  };

  // Fetch & Parse
  const handleFetchSheet = async () => {
    setFetchError(null);
    setImportResult(null);

    if (inputMode === 'url' && !spreadsheetUrl.trim()) {
      setFetchError('Please enter a valid Google Sheets URL.');
      return;
    }

    if (inputMode === 'csv' && !csvText.trim()) {
      setFetchError('Please paste CSV text or load sample data.');
      return;
    }

    setIsFetching(true);
    try {
      const data = await AdminService.fetchSheetProducts({
        spreadsheetUrl: inputMode === 'url' ? spreadsheetUrl.trim() : undefined,
        gid: inputMode === 'url' ? gid.trim() : undefined,
        csvText: inputMode === 'csv' ? csvText.trim() : undefined,
      });

      setAnalyzedData(data);
      // By default select all rows that are not hard errors
      const validIndices = new Set<number>();
      data.rows.forEach((r: AnalyzedSheetRow, idx: number) => {
        if (r.validationStatus !== 'missing_required' && r.validationStatus !== 'invalid_price') {
          validIndices.add(idx);
        }
      });
      setSelectedRowIndices(validIndices);
    } catch (err: any) {
      setFetchError(err.message || 'Failed to connect and parse Google Sheet.');
    } finally {
      setIsFetching(false);
    }
  };

  // Row selection toggle
  const toggleRowSelection = (idx: number) => {
    setSelectedRowIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  const toggleSelectAll = (filteredRows: { row: AnalyzedSheetRow; originalIndex: number }[]) => {
    const allFilteredSelected = filteredRows.every((item) => selectedRowIndices.has(item.originalIndex));
    setSelectedRowIndices((prev) => {
      const next = new Set(prev);
      filteredRows.forEach((item) => {
        if (allFilteredSelected) {
          next.delete(item.originalIndex);
        } else {
          next.add(item.originalIndex);
        }
      });
      return next;
    });
  };

  // Execute Import
  const handleExecuteImport = async () => {
    if (!analyzedData || selectedRowIndices.size === 0) return;

    setIsImporting(true);
    setImportProgress(20);

    try {
      // Mark excluded rows based on checkboxes
      const preparedRows = analyzedData.rows.map((row, idx) => ({
        ...row,
        isExcluded: !selectedRowIndices.has(idx),
      }));

      setImportProgress(50);

      const res = await AdminService.importSheetProducts({
        rows: preparedRows,
        importPolicy,
        defaultStatus,
        spreadsheetUrl: inputMode === 'url' ? spreadsheetUrl : 'CSV Direct Input',
      });

      setImportProgress(100);
      setImportResult(res.result);
      // Reload history if currently active
      loadHistory();
    } catch (err: any) {
      setFetchError(err.message || 'Import execution failed.');
    } finally {
      setIsImporting(false);
    }
  };

  // Save Sync Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    setSettingsSuccessMessage(null);
    try {
      const updated = await AdminService.updateSheetsSyncSettings(syncSettings);
      setSyncSettings(updated);
      setSettingsSuccessMessage('Google Sheets automated sync settings saved successfully!');
      setTimeout(() => setSettingsSuccessMessage(null), 4000);
    } catch (err: any) {
      setFetchError(err.message || 'Failed to save sync settings.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Filtered rows for the preview table
  const filteredRowsWithIndex = (analyzedData?.rows || [])
    .map((row, originalIndex) => ({ row, originalIndex }))
    .filter(({ row }) => {
      // Status filter
      if (statusFilter === 'ready' && row.validationStatus !== 'ready') return false;
      if (statusFilter === 'update_existing' && row.validationStatus !== 'update_existing') return false;
      if (statusFilter === 'warning' && row.validationStatus !== 'warning') return false;
      if (statusFilter === 'errors' && row.validationStatus !== 'missing_required' && row.validationStatus !== 'invalid_price') return false;

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = row.product.name?.toLowerCase().includes(q);
        const matchesSku = row.product.sku?.toLowerCase().includes(q);
        const matchesCategory = (row.product.categoryName || row.rawData.category || '')?.toLowerCase().includes(q);
        return Boolean(matchesName || matchesSku || matchesCategory);
      }
      return true;
    });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-[#FF8A32] to-[#FF6B00] text-white rounded-xl shadow-md shadow-[#FF8A32]/20">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-[#172033] tracking-tight">
                Google Sheets Product Import
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Sync live products, convert Google Drive images, and auto-organize catalog in seconds
              </p>
            </div>
          </div>
        </div>

        {/* Tab Switcher & Template Download */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setActiveTab('import')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'import'
                  ? 'bg-white text-[#172033] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Import Tool
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'history'
                  ? 'bg-white text-[#172033] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              History & Logs
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'settings'
                  ? 'bg-white text-[#172033] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Auto-Sync Settings
            </button>
          </div>

          <button
            onClick={handleDownloadTemplate}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
            title="Download standard 32-column CSV template"
          >
            <Download className="w-3.5 h-3.5 text-[#FF8A32]" />
            <span>CSV Template</span>
          </button>
        </div>
      </div>

      {/* TAB 1: IMPORT TOOL */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          {/* Instructions Accordion */}
          <div className="bg-gradient-to-r from-blue-50/70 via-sky-50/50 to-orange-50/40 rounded-2xl border border-blue-200/60 p-4 transition-all">
            <div className="flex items-center justify-between cursor-pointer" onClick={() => setShowInstructions(!showInstructions)}>
              <div className="flex items-center gap-2.5">
                <HelpCircle className="w-5 h-5 text-[#38BDF8]" />
                <span className="text-sm font-bold text-[#172033]">
                  How to prepare and connect your Google Sheet (Permissions & Google Drive images)
                </span>
              </div>
              <button className="text-slate-500 hover:text-slate-700">
                {showInstructions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {showInstructions && (
              <div className="mt-4 pt-3 border-t border-blue-200/50 text-xs text-slate-700 space-y-2.5 leading-relaxed">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white/80 p-3 rounded-xl border border-blue-100">
                    <p className="font-bold text-[#172033] flex items-center gap-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-blue-100 text-[#38BDF8] flex items-center justify-center text-[11px] font-black">1</span>
                      Share Permission
                    </p>
                    <p className="text-slate-600">
                      In Google Sheets, click <strong>Share</strong> &gt; set General Access to <strong>"Anyone with the link can view"</strong>. No API credentials or OAuth logins required!
                    </p>
                  </div>
                  <div className="bg-white/80 p-3 rounded-xl border border-blue-100">
                    <p className="font-bold text-[#172033] flex items-center gap-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-blue-100 text-[#38BDF8] flex items-center justify-center text-[11px] font-black">2</span>
                      Google Drive Images
                    </p>
                    <p className="text-slate-600">
                      Paste normal Google Drive share links (<code className="bg-slate-100 px-1 py-0.5 rounded text-[10px]">drive.google.com/file/d/ID/view</code>). The system automatically converts them into high-speed CDN image URLs.
                    </p>
                  </div>
                  <div className="bg-white/80 p-3 rounded-xl border border-blue-100">
                    <p className="font-bold text-[#172033] flex items-center gap-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-blue-100 text-[#38BDF8] flex items-center justify-center text-[11px] font-black">3</span>
                      Auto-Organization
                    </p>
                    <p className="text-slate-600">
                      Missing categories, slugs, sizes matrix, colors hex, mockups, and SEO meta tags are automatically generated and previewed before saving.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => setShowColumnsModal(true)}
                    className="text-xs font-bold text-[#FF8A32] hover:underline flex items-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    View all 32 Supported Spreadsheet Columns
                  </button>
                  <span className="text-[11px] text-slate-500">
                    Supports English &amp; Bengali descriptions seamlessly
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Connection Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-[#172033]">1. Connect Spreadsheet Source</h2>
                <p className="text-xs text-slate-500">
                  Choose Google Sheets URL (recommended) or paste raw CSV spreadsheet content
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInputMode('url')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    inputMode === 'url' ? 'bg-[#172033] text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Google Sheet URL
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('csv')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    inputMode === 'csv' ? 'bg-[#172033] text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Raw CSV Text
                </button>
              </div>
            </div>

            {/* URL Mode */}
            {inputMode === 'url' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="md:col-span-3">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Google Sheets Web URL <span className="text-[#FF8A32]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="url"
                        value={spreadsheetUrl}
                        onChange={(e) => setSpreadsheetUrl(e.target.value)}
                        placeholder="https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs.../edit"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF8A32]/20 focus:border-[#FF8A32] font-mono text-xs placeholder:font-sans placeholder:text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Tab Sheet ID (gid)
                    </label>
                    <input
                      type="text"
                      value={gid}
                      onChange={(e) => setGid(e.target.value)}
                      placeholder="0"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF8A32]/20 focus:border-[#FF8A32] font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleLoadSample}
                      className="text-xs font-bold text-[#38BDF8] hover:text-[#0ea5e9] flex items-center gap-1 hover:underline"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Try Sample Google Sheet URL
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleFetchSheet}
                    disabled={isFetching}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#172033] hover:bg-[#1E293B] text-white font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-50 shadow-md shadow-slate-900/10"
                  >
                    {isFetching ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Fetching &amp; Analyzing...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-4 h-4" />
                        <span>Fetch &amp; Analyze Products</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              /* CSV Mode */
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Paste Comma-Separated Values (CSV) <span className="text-[#FF8A32]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleLoadSampleCsv}
                      className="text-xs font-bold text-[#38BDF8] hover:underline flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Insert Sample 3-Row CSV Data
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder="product_id,product_name,slug,description,category,price,sku,stock_quantity,sizes,colors,main_image..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#FF8A32]/20 focus:border-[#FF8A32]"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleFetchSheet}
                    disabled={isFetching}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#172033] hover:bg-[#1E293B] text-white font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-50 shadow-md"
                  >
                    {isFetching ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Analyzing CSV...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-4 h-4" />
                        <span>Analyze CSV Products</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Error Message */}
            {fetchError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                <div className="flex-1">
                  <p className="font-bold">Sheet Access Error</p>
                  <p>{fetchError}</p>
                </div>
              </div>
            )}
          </div>

          {/* Analysis Summary Cards & Preview */}
          {analyzedData && (
            <div className="space-y-6 animate-fadeIn">
              {/* Summary Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
                  <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Total Rows</span>
                  <div className="text-2xl font-black text-[#172033] mt-1">{analyzedData.totalRows}</div>
                </div>

                <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 shadow-xs">
                  <span className="text-[11px] font-bold uppercase text-emerald-700 tracking-wider flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Ready as New
                  </span>
                  <div className="text-2xl font-black text-emerald-800 mt-1">{analyzedData.readyCount}</div>
                </div>

                <div className="bg-sky-50/60 p-4 rounded-xl border border-sky-200 shadow-xs">
                  <span className="text-[11px] font-bold uppercase text-sky-700 tracking-wider flex items-center gap-1">
                    <RefreshCw className="w-3.5 h-3.5 text-[#38BDF8]" />
                    Update Existing
                  </span>
                  <div className="text-2xl font-black text-sky-800 mt-1">{analyzedData.updateCount}</div>
                </div>

                <div className="bg-amber-50/60 p-4 rounded-xl border border-amber-200 shadow-xs">
                  <span className="text-[11px] font-bold uppercase text-amber-700 tracking-wider flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    Warnings
                  </span>
                  <div className="text-2xl font-black text-amber-800 mt-1">{analyzedData.warningCount}</div>
                </div>

                <div className="bg-red-50/60 p-4 rounded-xl border border-red-200 shadow-xs">
                  <span className="text-[11px] font-bold uppercase text-red-700 tracking-wider flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5 text-red-600" />
                    Validation Errors
                  </span>
                  <div className="text-2xl font-black text-red-800 mt-1">{analyzedData.errorCount}</div>
                </div>
              </div>

              {/* Import Configuration & Action Bar */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  {/* Duplicate Policy */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Duplicate SKU Policy
                    </label>
                    <select
                      value={importPolicy}
                      onChange={(e: any) => setImportPolicy(e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF8A32]/20"
                    >
                      <option value="update_existing">Update Existing Products (Recommended)</option>
                      <option value="skip_duplicates">Skip Existing Products</option>
                      <option value="import_all">Import All (Generate New SKUs)</option>
                    </select>
                  </div>

                  {/* Status Selection */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Default Catalog Status
                    </label>
                    <select
                      value={defaultStatus}
                      onChange={(e: any) => setDefaultStatus(e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF8A32]/20"
                    >
                      <option value="active">Active (Published to Storefront)</option>
                      <option value="draft">Draft (Private until reviewed)</option>
                    </select>
                  </div>
                </div>

                {/* Import Action Button */}
                <div className="flex items-center gap-3">
                  <div className="text-right hidden sm:block">
                    <div className="text-xs font-bold text-slate-800">
                      {selectedRowIndices.size} of {analyzedData.rows.length} products selected
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Ready to write safely to rocks store
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleExecuteImport}
                    disabled={isImporting || selectedRowIndices.size === 0}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF8A32] to-[#FF6B00] hover:from-[#FF7A1A] hover:to-[#e65c00] text-white font-black text-xs uppercase tracking-wider shadow-md shadow-[#FF8A32]/25 transition-all disabled:opacity-50"
                  >
                    {isImporting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Importing ({importProgress}%)...</span>
                      </>
                    ) : (
                      <>
                        <UploadCloud className="w-4 h-4" />
                        <span>Import {selectedRowIndices.size} Products</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Progress Bar (while importing) */}
              {isImporting && (
                <div className="bg-white p-4 rounded-2xl border border-[#FF8A32]/30 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Importing selected rows into ROCK'S catalog...</span>
                    <span>{importProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-[#FF8A32] to-[#38BDF8] h-full transition-all duration-300 rounded-full"
                      style={{ width: `${importProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Post-Import Results Banner */}
              {importResult && (
                <div className="bg-emerald-50 rounded-2xl border border-emerald-300 p-5 shadow-sm space-y-3 animate-fadeIn">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-sm">
                        <Check className="w-6 h-6 stroke-[3]" />
                      </div>
                      <div>
                        <h3 className="text-base font-black text-emerald-950">
                          Import Finished Successfully!
                        </h3>
                        <p className="text-xs text-emerald-800">
                          <strong>{importResult.importedCount}</strong> new products added,{' '}
                          <strong>{importResult.updatedCount}</strong> updated,{' '}
                          <strong>{importResult.skippedCount}</strong> skipped.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        to="/admin/products"
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-xs"
                      >
                        View in Products Table
                      </Link>
                      <Link
                        to="/shop"
                        target="_blank"
                        className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 text-xs font-bold hover:bg-emerald-100 transition-colors flex items-center gap-1"
                      >
                        <span>View Storefront</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>

                  {/* Logs accordion */}
                  {importResult.log.length > 0 && (
                    <details className="text-xs text-emerald-900 bg-white/70 p-3 rounded-xl border border-emerald-200">
                      <summary className="font-bold cursor-pointer hover:underline">
                        View Detailed Import Log ({importResult.log.length} records)
                      </summary>
                      <ul className="mt-2 space-y-1 font-mono text-[11px] max-h-48 overflow-y-auto">
                        {importResult.log.map((entry, idx) => (
                          <li key={idx} className="border-b border-emerald-100/60 pb-0.5">
                            {entry}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )}

              {/* Preview Table Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                {/* Search & Status Filter Header */}
                <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setStatusFilter('all')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        statusFilter === 'all'
                          ? 'bg-[#172033] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      All ({analyzedData.rows.length})
                    </button>
                    <button
                      onClick={() => setStatusFilter('ready')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        statusFilter === 'ready'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      Ready ({analyzedData.readyCount})
                    </button>
                    <button
                      onClick={() => setStatusFilter('update_existing')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        statusFilter === 'update_existing'
                          ? 'bg-sky-600 text-white shadow-xs'
                          : 'bg-sky-50 text-sky-700 hover:bg-sky-100'
                      }`}
                    >
                      Updates ({analyzedData.updateCount})
                    </button>
                    <button
                      onClick={() => setStatusFilter('warning')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        statusFilter === 'warning'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                      }`}
                    >
                      Warnings ({analyzedData.warningCount})
                    </button>
                    <button
                      onClick={() => setStatusFilter('errors')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        statusFilter === 'errors'
                          ? 'bg-red-600 text-white shadow-xs'
                          : 'bg-red-50 text-red-700 hover:bg-red-100'
                      }`}
                    >
                      Errors ({analyzedData.errorCount})
                    </button>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search preview rows..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-[#FF8A32]"
                    />
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="p-3 w-10 text-center">
                          <input
                            type="checkbox"
                            checked={
                              filteredRowsWithIndex.length > 0 &&
                              filteredRowsWithIndex.every((item) => selectedRowIndices.has(item.originalIndex))
                            }
                            onChange={() => toggleSelectAll(filteredRowsWithIndex)}
                            className="rounded border-slate-300 text-[#FF8A32] focus:ring-[#FF8A32]"
                          />
                        </th>
                        <th className="p-3 w-12 text-center">Row</th>
                        <th className="p-3 w-14">Image</th>
                        <th className="p-3 min-w-[220px]">Product Title &amp; Slug</th>
                        <th className="p-3 min-w-[140px]">Category</th>
                        <th className="p-3 min-w-[110px]">Price (BDT)</th>
                        <th className="p-3 min-w-[120px]">SKU &amp; Stock</th>
                        <th className="p-3 min-w-[140px]">Sizes &amp; Colors</th>
                        <th className="p-3 min-w-[130px]">Validation Status</th>
                        <th className="p-3 w-16 text-center">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRowsWithIndex.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="p-8 text-center text-slate-400 text-xs">
                            No products match your active filter.
                          </td>
                        </tr>
                      ) : (
                        filteredRowsWithIndex.map(({ row, originalIndex }) => {
                          const isSelected = selectedRowIndices.has(originalIndex);
                          const isBlocked =
                            row.validationStatus === 'missing_required' ||
                            row.validationStatus === 'invalid_price';

                          return (
                            <tr
                              key={originalIndex}
                              className={`hover:bg-slate-50/80 transition-colors ${
                                !isSelected ? 'opacity-50 bg-slate-50/40' : ''
                              }`}
                            >
                              {/* Checkbox */}
                              <td className="p-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  disabled={isBlocked}
                                  onChange={() => toggleRowSelection(originalIndex)}
                                  className="rounded border-slate-300 text-[#FF8A32] focus:ring-[#FF8A32] disabled:opacity-30"
                                />
                              </td>

                              {/* Row # */}
                              <td className="p-3 text-center font-mono text-[11px] text-slate-400">
                                {row.rowNumber}
                              </td>

                              {/* Thumbnail */}
                              <td className="p-3">
                                <div className="w-10 h-12 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 shrink-0 relative group">
                                  <img
                                    src={row.product.thumbnail}
                                    alt={row.product.name}
                                    className="w-full h-full object-cover"
                                    onError={(e: any) => {
                                      e.target.src =
                                        'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=400';
                                    }}
                                  />
                                  {row.product.images && row.product.images.length > 1 && (
                                    <span className="absolute bottom-0.5 right-0.5 bg-black/70 text-white text-[9px] font-bold px-1 rounded">
                                      +{row.product.images.length - 1}
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* Product Title */}
                              <td className="p-3">
                                <div className="font-bold text-[#172033] line-clamp-1">
                                  {row.product.name}
                                </div>
                                <div className="text-[11px] font-mono text-slate-400 line-clamp-1">
                                  /{row.product.slug}
                                </div>
                                {row.autoChanges.length > 0 && (
                                  <div className="flex items-center gap-1 mt-1 text-[10px] text-sky-600 font-semibold">
                                    <Sparkles className="w-2.5 h-2.5" />
                                    <span>{row.autoChanges.length} auto-organized attributes</span>
                                  </div>
                                )}
                              </td>

                              {/* Category */}
                              <td className="p-3">
                                <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 text-[#172033] font-semibold text-[11px]">
                                  {row.product.categoryName || row.rawData.category || 'Anime & Graphic Tees'}
                                </span>
                                {row.rawData.subcategory && (
                                  <div className="text-[10px] text-slate-400 mt-0.5">
                                    {row.rawData.subcategory}
                                  </div>
                                )}
                              </td>

                              {/* Price */}
                              <td className="p-3 font-semibold">
                                <div className="text-slate-900 font-bold">
                                  ৳{row.product.basePrice?.toLocaleString('en-BD')}
                                </div>
                                {row.product.compareAtPrice && (
                                  <div className="text-[10px] text-slate-400 line-through">
                                    ৳{row.product.compareAtPrice?.toLocaleString('en-BD')}
                                  </div>
                                )}
                              </td>

                              {/* SKU & Stock */}
                              <td className="p-3">
                                <div className="font-mono text-[11px] font-bold text-slate-800">
                                  {row.product.sku}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {row.product.totalStock} in stock
                                </div>
                              </td>

                              {/* Sizes & Colors */}
                              <td className="p-3">
                                <div className="flex flex-wrap gap-1">
                                  {row.product.sizes?.slice(0, 3).map((sz, i) => (
                                    <span
                                      key={i}
                                      className="px-1.5 py-0.2 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold"
                                    >
                                      {sz}
                                    </span>
                                  ))}
                                  {(row.product.sizes?.length || 0) > 3 && (
                                    <span className="text-[10px] text-slate-400">
                                      +{(row.product.sizes?.length || 0) - 3}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 mt-1">
                                  {row.product.colors?.slice(0, 4).map((c, i) => (
                                    <span
                                      key={i}
                                      className="w-3 h-3 rounded-full border border-slate-300 shadow-2xs"
                                      style={{ backgroundColor: c.hex }}
                                      title={c.name}
                                    />
                                  ))}
                                </div>
                              </td>

                              {/* Validation Status */}
                              <td className="p-3">
                                {row.validationStatus === 'ready' && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Ready
                                  </span>
                                )}
                                {row.validationStatus === 'update_existing' && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold text-[10px]">
                                    <RefreshCw className="w-3 h-3" />
                                    Update SKU
                                  </span>
                                )}
                                {row.validationStatus === 'warning' && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                                    <AlertTriangle className="w-3 h-3" />
                                    Warning
                                  </span>
                                )}
                                {(row.validationStatus === 'missing_required' ||
                                  row.validationStatus === 'invalid_price') && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-bold text-[10px]">
                                    <XCircle className="w-3 h-3" />
                                    Invalid
                                  </span>
                                )}

                                {row.validationMessages.length > 0 && (
                                  <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1" title={row.validationMessages.join(', ')}>
                                    {row.validationMessages[0]}
                                  </div>
                                )}
                              </td>

                              {/* Details button */}
                              <td className="p-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => setPreviewModalRow(row)}
                                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                  title="View full row details & raw data"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: IMPORT HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-[#172033]">Google Sheets Import History</h2>
              <p className="text-xs text-slate-500">
                Audit trail of past spreadsheet imports, executed by administrators
              </p>
            </div>
            <button
              onClick={loadHistory}
              disabled={isLoadingHistory}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHistory ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {isLoadingHistory ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-[#FF8A32]" />
              Loading import history...
            </div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <FileSpreadsheet className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              No Google Sheets imports recorded yet. Run your first import above!
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {history.map((item) => (
                <div key={item.id} className="py-4 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#172033] font-mono">
                        #{item.id.slice(-6)}
                      </span>
                      <span className="text-xs font-semibold text-slate-600">
                        by {item.importedBy || item.adminName || 'Admin'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(item.importedAt).toLocaleString('en-BD')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                        +{item.importedCount} new
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold text-[10px]">
                        ↻ {item.updatedCount} updated
                      </span>
                      {item.skippedCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[10px]">
                          {item.skippedCount} skipped
                        </span>
                      )}
                    </div>
                  </div>

                  {item.spreadsheetUrl && (
                    <div className="text-[11px] font-mono text-slate-500 truncate max-w-xl">
                      Source: {item.spreadsheetUrl}
                    </div>
                  )}

                  {((item.log || item.logSummary) && (item.log || item.logSummary).length > 0) && (
                    <details className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200/60">
                      <summary className="font-semibold cursor-pointer">
                        View {(item.log || item.logSummary).length} actions in this import
                      </summary>
                      <ul className="mt-1.5 space-y-1 font-mono text-[10px] max-h-32 overflow-y-auto">
                        {(item.log || item.logSummary).map((logMsg: string, idx: number) => (
                          <li key={idx}>{logMsg}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AUTO-SYNC SETTINGS */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-[#172033]">Scheduled Background Sync</h2>
            <p className="text-xs text-slate-500">
              Configure background polling to periodically inspect connected Google Sheets for catalog updates
            </p>
          </div>

          {settingsSuccessMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{settingsSuccessMessage}</span>
            </div>
          )}

          <div className="space-y-4">
            {/* Enable Toggle */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-xs font-bold text-slate-800 block">
                  Enable Periodic Background Sync
                </span>
                <span className="text-[11px] text-slate-500">
                  When enabled, the server job checks your Google Sheet URL automatically
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncSettings.enabled}
                  onChange={(e) => setSyncSettings({ ...syncSettings, enabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#FF8A32]" />
              </label>
            </div>

            {/* Sync Spreadsheet URL */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Target Google Sheet URL
              </label>
              <input
                type="url"
                value={syncSettings.spreadsheetUrl}
                onChange={(e) => setSyncSettings({ ...syncSettings, spreadsheetUrl: e.target.value })}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#FF8A32]/20"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Sync Frequency
                </label>
                <select
                  value={syncSettings.frequencyHours}
                  onChange={(e) => setSyncSettings({ ...syncSettings, frequencyHours: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold"
                >
                  <option value={6}>Every 6 Hours</option>
                  <option value={12}>Every 12 Hours</option>
                  <option value={24}>Daily (Every 24 Hours)</option>
                  <option value={48}>Every 2 Days</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Import Policy on Conflict
                </label>
                <select
                  value={syncSettings.importPolicy}
                  onChange={(e) => setSyncSettings({ ...syncSettings, importPolicy: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold"
                >
                  <option value="update_existing">Update Existing Products</option>
                  <option value="skip_duplicates">Skip Existing Products</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  New Product Status
                </label>
                <select
                  value={syncSettings.defaultStatus}
                  onChange={(e) => setSyncSettings({ ...syncSettings, defaultStatus: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold"
                >
                  <option value="active">Active (Published Immediately)</option>
                  <option value="draft">Draft (Requires Review)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-3">
            <button
              type="submit"
              disabled={isSavingSettings}
              className="px-6 py-2.5 rounded-xl bg-[#172033] hover:bg-[#1E293B] text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-all disabled:opacity-50"
            >
              {isSavingSettings ? 'Saving Settings...' : 'Save Sync Settings'}
            </button>
          </div>
        </form>
      )}

      {/* MODAL: 32 Column Reference Guide */}
      {showColumnsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-fadeIn">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-base font-black text-[#172033]">
                  32 Supported Spreadsheet Columns
                </h3>
                <p className="text-xs text-slate-500">
                  Copy or match these header names in row 1 of your Google Sheet
                </p>
              </div>
              <button
                onClick={() => setShowColumnsModal(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-500"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { name: 'product_id', req: false, desc: 'Optional unique external ID' },
                  { name: 'product_name', req: true, desc: 'Product title in English or Bangla' },
                  { name: 'slug', req: false, desc: 'URL slug (auto-generated if omitted)' },
                  { name: 'description', req: false, desc: 'Full product details / story' },
                  { name: 'category', req: false, desc: 'E.g. Anime Drops, Oversized Tees, Hoodies' },
                  { name: 'subcategory', req: false, desc: 'E.g. Graphic Tees, Cargos' },
                  { name: 'product_type', req: false, desc: 'T-Shirt, Hoodie, Pants' },
                  { name: 'brand', req: false, desc: "Brand name (defaults to ROCK'S)" },
                  { name: 'price', req: true, desc: 'Regular retail price in BDT (numbers)' },
                  { name: 'sale_price', req: false, desc: 'Discounted sale price in BDT' },
                  { name: 'cost_price', req: false, desc: 'Internal production cost (admin only)' },
                  { name: 'sku', req: false, desc: 'Stock keeping unit (auto-generated if blank)' },
                  { name: 'stock_quantity', req: false, desc: 'Total inventory count (default: 20)' },
                  { name: 'stock_status', req: false, desc: 'in_stock, out_of_stock, preorder' },
                  { name: 'sizes', req: false, desc: 'Comma-separated (e.g. S, M, L, XL, XXL)' },
                  { name: 'colors', req: false, desc: 'Comma-separated (e.g. Black, White, Olive)' },
                  { name: 'material', req: false, desc: 'Fabric spec, e.g. 240 GSM Combed Cotton' },
                  { name: 'fit', req: false, desc: 'Fit style, e.g. Drop Shoulder / Baggy' },
                  { name: 'weight', req: false, desc: 'GSM weight, e.g. 240' },
                  { name: 'tags', req: false, desc: 'Comma-separated search tags' },
                  { name: 'featured', req: false, desc: 'TRUE or FALSE' },
                  { name: 'new_arrival', req: false, desc: 'TRUE or FALSE' },
                  { name: 'status', req: false, desc: 'active or draft' },
                  { name: 'main_image', req: true, desc: 'Direct URL or Google Drive view link' },
                  { name: 'image_2', req: false, desc: 'Additional gallery image 2' },
                  { name: 'image_3', req: false, desc: 'Additional gallery image 3' },
                  { name: 'image_4', req: false, desc: 'Additional gallery image 4' },
                  { name: 'image_5', req: false, desc: 'Additional gallery image 5' },
                  { name: 'front_mockup', req: false, desc: 'Isolated front garment graphic mockup' },
                  { name: 'back_mockup', req: false, desc: 'Isolated back graphic mockup' },
                  { name: 'sleeve_mockup', req: false, desc: 'Isolated sleeve graphic mockup' },
                  { name: 'seo_title', req: false, desc: 'Google SEO meta title (auto-generated)' },
                  { name: 'seo_description', req: false, desc: 'Google SEO meta description' },
                ].map((col) => (
                  <div key={col.name} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/50">
                    <div className="flex items-center justify-between mb-1">
                      <code className="font-mono font-bold text-[#FF8A32] text-xs">{col.name}</code>
                      {col.req ? (
                        <span className="text-[10px] font-black px-1.5 py-0.2 bg-red-100 text-red-700 rounded">Required</span>
                      ) : (
                        <span className="text-[10px] font-medium px-1.5 py-0.2 bg-slate-200 text-slate-600 rounded">Optional</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600">{col.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                onClick={handleDownloadTemplate}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#FF8A32]" />
                <span>Download Sample CSV Template</span>
              </button>
              <button
                onClick={() => setShowColumnsModal(false)}
                className="px-4 py-2 rounded-xl bg-[#172033] text-white font-bold text-xs"
              >
                Close Reference
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Row Detail Inspector */}
      {previewModalRow && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-fadeIn">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Row {previewModalRow.rowNumber} Inspector
                </span>
                <h3 className="text-base font-black text-[#172033] line-clamp-1">
                  {previewModalRow.product.name}
                </h3>
              </div>
              <button
                onClick={() => setPreviewModalRow(null)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-500"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="flex gap-4">
                <div className="w-24 h-32 rounded-xl bg-slate-100 overflow-hidden border border-slate-200 shrink-0">
                  <img
                    src={previewModalRow.product.thumbnail}
                    alt={previewModalRow.product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1.5 flex-1">
                  <div className="font-bold text-sm text-[#172033]">
                    {previewModalRow.product.name}
                  </div>
                  <div className="font-mono text-xs text-slate-500">
                    SKU: {previewModalRow.product.sku}
                  </div>
                  <div className="font-bold text-emerald-700 text-sm">
                    Price: ৳{previewModalRow.product.basePrice}
                  </div>
                  <div className="text-slate-600">
                    Category: {previewModalRow.product.categoryName || previewModalRow.rawData.category || 'Anime & Graphic Tees'}
                  </div>
                  <div className="text-slate-600">
                    Stock: {previewModalRow.product.totalStock} units
                  </div>
                </div>
              </div>

              {/* Auto Changes */}
              {previewModalRow.autoChanges.length > 0 && (
                <div className="bg-sky-50 p-3 rounded-xl border border-sky-200">
                  <span className="font-bold text-sky-900 block mb-1">
                    Auto-Organized Changes:
                  </span>
                  <ul className="list-disc list-inside space-y-0.5 text-sky-800">
                    {previewModalRow.autoChanges.map((change, i) => (
                      <li key={i}>{change}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Validation Messages */}
              {previewModalRow.validationMessages.length > 0 && (
                <div className="bg-amber-50 p-3 rounded-xl border border-amber-200">
                  <span className="font-bold text-amber-900 block mb-1">
                    Validation Notes:
                  </span>
                  <ul className="list-disc list-inside space-y-0.5 text-amber-800">
                    {previewModalRow.validationMessages.map((msg, i) => (
                      <li key={i}>{msg}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Raw CSV Row Data */}
              <div>
                <span className="font-bold text-slate-700 block mb-1 uppercase tracking-wider text-[10px]">
                  Raw Row Fields
                </span>
                <pre className="p-3 bg-slate-900 text-slate-100 rounded-xl font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(previewModalRow.rawData, null, 2)}
                </pre>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={() => setPreviewModalRow(null)}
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
