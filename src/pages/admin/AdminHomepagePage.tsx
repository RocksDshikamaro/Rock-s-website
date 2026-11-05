/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { AdminService } from '../../services/adminService';
import {
  DbHomepageSettings,
  DbProduct,
  EnrichedCategory,
  HeroStatConfig,
} from '../../server/db/types';
import {
  Save,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Image as ImageIcon,
  ShoppingBag,
  Sliders,
  Type,
  Bell,
  Layers,
  Plus,
  Trash2,
  Edit,
  ArrowUp,
  ArrowDown,
  ArrowUpRight,
  Tag,
  X,
} from 'lucide-react';
import { formatPrice } from '../../utils/formatters';

type BadgeMode = 'auto' | 'custom' | 'none';

function toBanglaDigitsLocal(num: number): string {
  return String(Math.max(0, Math.floor(num))).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
}

function validateHttpsImageInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^data:/i.test(trimmed) || trimmed.toLowerCase().includes('base64')) {
    return 'Base64 images are not allowed. Please paste a short https:// image URL (such as Cloudinary).';
  }
  if (!/^https:\/\//i.test(trimmed)) {
    return 'Image URL must start with https://';
  }
  if (trimmed.length > 2048) {
    return 'Image URL is too long (max 2048 characters).';
  }
  return null;
}

export const AdminHomepagePage: React.FC = () => {
  const [settings, setSettings] = useState<DbHomepageSettings | null>(null);
  const [products, setProducts] = useState<DbProduct[]>([]);
  const [categories, setCategories] = useState<EnrichedCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Live preview language switcher (for testing Bangla and English display)
  const [previewLanguage, setPreviewLanguage] = useState<'bn' | 'en'>('bn');

  // Image load error indicator for custom hero image URL
  const [imageLoadError, setImageLoadError] = useState<boolean>(false);
  const [catImgErrors, setCatImgErrors] = useState<Record<string, boolean>>({});

  // Category Card Inline Edit State
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);
  const [catDraftName, setCatDraftName] = useState('');
  const [catDraftNameBn, setCatDraftNameBn] = useState('');
  const [catDraftSlug, setCatDraftSlug] = useState('');
  const [catDraftDesc, setCatDraftDesc] = useState('');
  const [catDraftDescBn, setCatDraftDescBn] = useState('');
  const [catDraftImage, setCatDraftImage] = useState('');
  const [catDraftBadgeMode, setCatDraftBadgeMode] = useState<BadgeMode>('auto');
  const [catDraftCustomBadgeEn, setCatDraftCustomBadgeEn] = useState('');
  const [catDraftCustomBadgeBn, setCatDraftCustomBadgeBn] = useState('');
  const [catDraftShowOnHome, setCatDraftShowOnHome] = useState(true);
  const [catDraftShowWhenEmpty, setCatDraftShowWhenEmpty] = useState(true);
  const [savingCatId, setSavingCatId] = useState<string | null>(null);
  const [reorderingCats, setReorderingCats] = useState(false);

  // Delete confirmation state
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);
  const [deletingCatId, setDeletingCatId] = useState<string | null>(null);

  // Add New Category Card state
  const [showAddCatForm, setShowAddCatForm] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatNameBn, setNewCatNameBn] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatDescBn, setNewCatDescBn] = useState('');
  const [newCatImage, setNewCatImage] = useState('');
  const [newCatBadgeMode, setNewCatBadgeMode] = useState<BadgeMode>('auto');
  const [newCatCustomBadgeEn, setNewCatCustomBadgeEn] = useState('');
  const [newCatCustomBadgeBn, setNewCatCustomBadgeBn] = useState('');
  const [newCatShowOnHome, setNewCatShowOnHome] = useState(true);
  const [newCatShowWhenEmpty, setNewCatShowWhenEmpty] = useState(true);
  const [creatingCat, setCreatingCat] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [homeRes, prodsRes, catsRes] = await Promise.all([
        AdminService.getHomepageSettings(),
        AdminService.getProducts({ status: 'all' }).catch(() => ({ products: [] })),
        AdminService.getCategories().catch(() => [] as EnrichedCategory[]),
      ]);

      setSettings(homeRes.homepage);
      setProducts(Array.isArray(prodsRes.products) ? prodsRes.products : []);
      setCategories(Array.isArray(catsRes) ? catsRes : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load homepage settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showSuccessNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  // Start editing a category card inline
  const handleStartEditCategory = (cat: EnrichedCategory) => {
    if (expandedCatId === cat.id) {
      setExpandedCatId(null);
      return;
    }
    setExpandedCatId(cat.id);
    setCatDraftName(cat.name || '');
    setCatDraftNameBn(cat.nameBn || '');
    setCatDraftSlug(cat.slug || '');
    setCatDraftDesc(cat.description || '');
    setCatDraftDescBn(cat.descriptionBn || '');
    setCatDraftImage(cat.image || '');
    setCatDraftShowOnHome(cat.showOnHomePage !== false);
    setCatDraftShowWhenEmpty(cat.showWhenEmpty === true);

    const rawEn = (cat.customBadgeText || '').trim();
    const rawBn = (cat.customBadgeTextBn || '').trim();
    if (rawEn.toLowerCase() === 'none' || rawBn.toLowerCase() === 'none') {
      setCatDraftBadgeMode('none');
      setCatDraftCustomBadgeEn('none');
      setCatDraftCustomBadgeBn('none');
    } else if (rawEn || rawBn) {
      setCatDraftBadgeMode('custom');
      setCatDraftCustomBadgeEn(rawEn);
      setCatDraftCustomBadgeBn(rawBn);
    } else {
      setCatDraftBadgeMode('auto');
      setCatDraftCustomBadgeEn('');
      setCatDraftCustomBadgeBn('');
    }
  };

  // Save edited category card to Firestore immediately
  const handleSaveCategoryCard = async (catId: string) => {
    if (!catDraftName.trim()) {
      setError('Category card title (English) cannot be empty.');
      return;
    }
    const imgErr = validateHttpsImageInput(catDraftImage);
    if (imgErr) {
      setError(imgErr);
      return;
    }

    const finalBadgeEn =
      catDraftBadgeMode === 'none'
        ? 'none'
        : catDraftBadgeMode === 'custom'
        ? catDraftCustomBadgeEn.trim()
        : '';
    const finalBadgeBn =
      catDraftBadgeMode === 'none'
        ? 'none'
        : catDraftBadgeMode === 'custom'
        ? catDraftCustomBadgeBn.trim()
        : '';

    setSavingCatId(catId);
    setError(null);
    try {
      const updated = await AdminService.updateCategory(catId, {
        name: catDraftName.trim(),
        nameBn: catDraftNameBn.trim(),
        slug: catDraftSlug.trim(),
        description: catDraftDesc.trim(),
        descriptionBn: catDraftDescBn.trim(),
        image: catDraftImage.trim(),
        showOnHomePage: catDraftShowOnHome,
        showWhenEmpty: catDraftShowWhenEmpty,
        customBadgeText: finalBadgeEn,
        customBadgeTextBn: finalBadgeBn,
      });

      setCategories((prev) =>
        prev
          .map((c) => (c.id === updated.id ? updated : c))
          .sort((a, b) => a.displayOrder - b.displayOrder)
      );
      setCatImgErrors((prev) => ({ ...prev, [catId]: false }));
      setExpandedCatId(null);
      showSuccessNotice(`Category card "${updated.name}" saved to Firestore!`);
    } catch (err: any) {
      setError(err?.message || 'Failed to update category card');
    } finally {
      setSavingCatId(null);
    }
  };

  // Quick toggle showOnHomePage or showWhenEmpty on a category card
  const handleQuickToggleCategory = async (
    cat: EnrichedCategory,
    field: 'showOnHomePage' | 'showWhenEmpty',
    nextVal: boolean
  ) => {
    setSavingCatId(cat.id);
    setError(null);
    try {
      const updated = await AdminService.updateCategory(cat.id, {
        [field]: nextVal,
      });
      setCategories((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      if (expandedCatId === cat.id) {
        if (field === 'showOnHomePage') setCatDraftShowOnHome(nextVal);
        if (field === 'showWhenEmpty') setCatDraftShowWhenEmpty(nextVal);
      }
      showSuccessNotice(`Updated "${updated.name}" visibility on Home Page.`);
    } catch (err: any) {
      setError(err?.message || 'Failed to update category visibility');
    } finally {
      setSavingCatId(null);
    }
  };

  // Move category card Up / Down
  const handleMoveCategory = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    const orderedIds = reordered.map((c) => c.id);

    setReorderingCats(true);
    setError(null);
    try {
      const updatedList = await AdminService.reorderCategories(orderedIds);
      setCategories(updatedList);
      showSuccessNotice(`Moved "${moved.name}" ${direction} and synced to Firestore.`);
    } catch (err: any) {
      setError(err?.message || 'Failed to reorder category cards');
    } finally {
      setReorderingCats(false);
    }
  };

  // Create a new category card
  const handleCreateCategoryCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) {
      setError('New category card English title is required.');
      return;
    }
    const imgErr = validateHttpsImageInput(newCatImage);
    if (imgErr) {
      setError(imgErr);
      return;
    }

    const finalBadgeEn =
      newCatBadgeMode === 'none'
        ? 'none'
        : newCatBadgeMode === 'custom'
        ? newCatCustomBadgeEn.trim()
        : '';
    const finalBadgeBn =
      newCatBadgeMode === 'none'
        ? 'none'
        : newCatBadgeMode === 'custom'
        ? newCatCustomBadgeBn.trim()
        : '';

    setCreatingCat(true);
    setError(null);
    try {
      const created = await AdminService.createCategory({
        name: newCatName.trim(),
        nameBn: newCatNameBn.trim(),
        slug: newCatSlug.trim() || undefined,
        description: newCatDesc.trim(),
        descriptionBn: newCatDescBn.trim(),
        image: newCatImage.trim(),
        displayOrder: categories.length + 1,
        active: true,
        showOnHomePage: newCatShowOnHome,
        showWhenEmpty: newCatShowWhenEmpty,
        customBadgeText: finalBadgeEn,
        customBadgeTextBn: finalBadgeBn,
      });

      setCategories((prev) =>
        [...prev, created].sort((a, b) => a.displayOrder - b.displayOrder)
      );
      setNewCatName('');
      setNewCatNameBn('');
      setNewCatSlug('');
      setNewCatDesc('');
      setNewCatDescBn('');
      setNewCatImage('');
      setNewCatBadgeMode('auto');
      setNewCatCustomBadgeEn('');
      setNewCatCustomBadgeBn('');
      setNewCatShowOnHome(true);
      setNewCatShowWhenEmpty(true);
      setShowAddCatForm(false);
      showSuccessNotice(`New category card "${created.name}" created and added to Firestore!`);
    } catch (err: any) {
      setError(err?.message || 'Failed to create category card');
    } finally {
      setCreatingCat(false);
    }
  };

  // Delete category card with confirmation
  const handleDeleteCategoryCard = async (cat: EnrichedCategory) => {
    setDeletingCatId(cat.id);
    setError(null);
    try {
      await AdminService.deleteCategory(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      setConfirmDeleteCatId(null);
      if (expandedCatId === cat.id) setExpandedCatId(null);
      showSuccessNotice(`Category card "${cat.name}" deleted from Firestore.`);
    } catch (err: any) {
      setError(err?.message || 'Failed to delete category card');
    } finally {
      setDeletingCatId(null);
    }
  };

  // Find the selected product for live preview & data binding
  const selectedProduct = useMemo(() => {
    if (!settings || settings.featuredCardSource !== 'product') return null;
    if (settings.featuredProductId) {
      const found = products.find((p) => p.id === settings.featuredProductId);
      if (found) return found;
    }
    // Fallback to first active featured or regular product
    const active = products.filter((p) => p.status === 'active');
    return active.find((p) => p.featured) || active[0] || null;
  }, [settings, products]);

  // Handle field change helper
  const updateField = <K extends keyof DbHomepageSettings>(field: K, value: DbHomepageSettings[K]) => {
    if (!settings) return;
    setSettings({
      ...settings,
      [field]: value,
    });
    if (field === 'featuredCustomImageUrl') {
      setImageLoadError(false);
    }
  };

  // Handle stat change helper
  const updateStat = (index: number, updates: Partial<HeroStatConfig>) => {
    if (!settings) return;
    const stats = [...(settings.heroStats || [])];
    if (stats[index]) {
      stats[index] = { ...stats[index], ...updates };
      setSettings({
        ...settings,
        heroStats: stats,
      });
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!settings) return;

    // Client-side validation for custom image URL
    if (settings.featuredCardSource === 'custom' && settings.featuredCustomImageUrl) {
      const url = settings.featuredCustomImageUrl.trim();
      if (url.startsWith('data:image') || url.includes('base64,')) {
        setError('Upload unavailable / Base64 not allowed. Please paste a direct image URL (e.g. Cloudinary, Imgur, CDN).');
        return;
      }
      if (!url.startsWith('https://')) {
        setError('Custom Image URL must start with https://');
        return;
      }
    }

    setSaving(true);
    setError(null);
    try {
      const res = await AdminService.updateHomepageSettings(settings);
      setSettings(res.homepage);
      showSuccessNotice('Homepage settings saved and published to storefront successfully!');
    } catch (err: any) {
      setError(err?.message || 'Failed to save homepage settings');
    } finally {
      setSaving(false);
    }
  };

  // Resolved values for Live Preview
  const previewFeaturedCard = useMemo(() => {
    if (!settings) {
      return {
        label: 'FEATURED FIT',
        title: "ROCK'S Heavyweight Fit",
        price: '৳ ১,২৯০',
        image: '',
        link: '/shop',
      };
    }

    const isBn = previewLanguage === 'bn';
    const label = isBn
      ? settings.featuredLabelBn || 'ফিচার্ড ফিট'
      : settings.featuredLabelEn || 'FEATURED FIT';

    if (settings.featuredCardSource === 'custom') {
      const title = isBn
        ? settings.featuredCustomTitleBn || settings.featuredCustomTitleEn || "ROCK'S Heavyweight Fit"
        : settings.featuredCustomTitleEn || "ROCK'S Heavyweight Fit";
      return {
        label,
        title,
        price: settings.featuredCustomPrice || '৳ ১,২৯০',
        image: settings.featuredCustomImageUrl || '',
        link: settings.featuredCustomLink || '/shop',
      };
    }

    // Product mode
    if (selectedProduct) {
      const primaryImg =
        (Array.isArray(selectedProduct.images) &&
          selectedProduct.images.find((img) => img && img.isPrimary)?.url) ||
        selectedProduct.images?.[0]?.url ||
        selectedProduct.thumbnail ||
        '';

      const title = isBn
        ? selectedProduct.nameBn || selectedProduct.name
        : selectedProduct.name;

      return {
        label,
        title,
        price: formatPrice(selectedProduct.basePrice, previewLanguage),
        image: primaryImg,
        link: `/product/${selectedProduct.slug}`,
      };
    }

    return {
      label,
      title: isBn ? 'রকস হেভিওয়েট ড্রপ' : "ROCK'S Heavyweight Drop",
      price: '৳ ১,২৯০',
      image: '',
      link: '/shop',
    };
  }, [settings, selectedProduct, previewLanguage]);

  const homeVisibleCategories = useMemo(
    () => categories.filter((c) => c.visibleOnHomePage),
    [categories]
  );

  if (loading || !settings) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-4">
        <div className="w-10 h-10 border-4 border-[#FF8A32] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-[#64748B]">Loading homepage settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FF8A32] bg-[#FFF0E3] px-2.5 py-0.5 rounded-full inline-block mb-1">
            STOREFRONT APPEARANCE
          </span>
          <h1 className="text-2xl font-black text-[#172033] tracking-tight uppercase">
            Homepage Editor (হোমপেজ সেটিংস)
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Customize the hero "Featured Fit" card, Homepage Category Cards (Add, Edit, Delete, Reorder), hero stats, and announcement bar.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={loadData}
            disabled={saving}
            className="px-4 py-2 rounded-[12px] bg-white border border-[#E2E8F0] hover:bg-slate-50 text-xs font-bold text-[#172033] flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#FF8A32]' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="px-5 py-2.5 rounded-[12px] bg-[#FF8A32] hover:bg-[#E57622] text-white text-xs font-black flex items-center gap-2 cursor-pointer shadow-md transition-all disabled:opacity-50"
          >
            {saving ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Hero Settings (সংরক্ষণ করুন)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-[16px] bg-[#DCFCE7] border border-[#86EFAC] text-[#15803D] text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-4 rounded-[16px] bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-xs font-bold flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Grid: Form (left) + Sticky Live Preview (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 1: Homepage Category Cards (Add, Edit, Delete, Reorder) */}
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#FFF0E3] text-[#FF8A32] flex items-center justify-center font-black">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-[#172033] uppercase">
                    1. Homepage Category Cards (হোম পেজ ক্যাটাগরি কার্ডস)
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Edit the 4 main category cards, add new category cards, delete, or reorder them. ({homeVisibleCategories.length} visible on Home Page)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowAddCatForm((prev) => !prev)}
                className="px-3.5 py-2 rounded-xl bg-[#172033] hover:bg-[#FF8A32] text-white text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
              >
                {showAddCatForm ? (
                  <>
                    <X className="w-3.5 h-3.5" />
                    <span>Close (বন্ধ করুন)</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Category (নতুন ক্যাটাগরি যোগ করুন)</span>
                  </>
                )}
              </button>
            </div>

            {/* Inline Add New Category Card Form */}
            {showAddCatForm && (
              <form
                onSubmit={handleCreateCategoryCard}
                className="p-4 rounded-2xl bg-[#FFF8F1] border-2 border-[#FF8A32]/40 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-[#172033] uppercase flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-[#FF8A32]" />
                    <span>Create New Homepage Category Card (নতুন ক্যাটাগরি কার্ড তৈরি করুন)</span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-[#172033] uppercase mb-1">
                      Title in English (ইংরেজি নাম) *
                    </label>
                    <input
                      type="text"
                      required
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="e.g. Streetwear Jackets"
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-bold text-[#172033] outline-none focus:border-[#FF8A32]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-[#172033] uppercase mb-1">
                      Title in Bangla (বাংলা নাম)
                    </label>
                    <input
                      type="text"
                      value={newCatNameBn}
                      onChange={(e) => setNewCatNameBn(e.target.value)}
                      placeholder="যেমন: স্ট্রিটওয়্যার জ্যাকেট"
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-bold text-[#172033] outline-none focus:border-[#FF8A32]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-[#172033] uppercase mb-1">
                      Short Description (English)
                    </label>
                    <input
                      type="text"
                      value={newCatDesc}
                      onChange={(e) => setNewCatDesc(e.target.value)}
                      placeholder="e.g. Heavyweight utility outerwear & bombers."
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-[#172033] uppercase mb-1">
                      Short Description (Bangla / বাংলা বিবরণ)
                    </label>
                    <input
                      type="text"
                      value={newCatDescBn}
                      onChange={(e) => setNewCatDescBn(e.target.value)}
                      placeholder="যেমন: প্রিমিয়াম আর্বান আউটারওয়্যার ও বম্বার।"
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-[#172033] uppercase mb-1">
                      Card Image URL (HTTPS only, No Base64)
                    </label>
                    <input
                      type="url"
                      value={newCatImage}
                      onChange={(e) => setNewCatImage(e.target.value)}
                      placeholder="https://res.cloudinary.com/.../card.jpg"
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-[#172033] uppercase mb-1">
                      URL Slug (ঐচ্ছিক - স্বয়ংক্রিয়ভাবে তৈরি হবে)
                    </label>
                    <input
                      type="text"
                      value={newCatSlug}
                      onChange={(e) => setNewCatSlug(e.target.value)}
                      placeholder="e.g. streetwear-jackets"
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                    />
                  </div>
                </div>

                {/* Badge Mode for New Category */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-extrabold text-[#172033] uppercase">
                    Card Badge Setting (ব্যাজ সেটিং)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setNewCatBadgeMode('auto')}
                      className={`py-1.5 px-2 rounded-lg text-xs font-bold border cursor-pointer ${
                        newCatBadgeMode === 'auto'
                          ? 'bg-[#172033] text-white border-[#172033]'
                          : 'bg-white text-[#64748B] border-[#E2E8F0]'
                      }`}
                    >
                      Real Count (অটো)
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewCatBadgeMode('custom')}
                      className={`py-1.5 px-2 rounded-lg text-xs font-bold border cursor-pointer ${
                        newCatBadgeMode === 'custom'
                          ? 'bg-[#FF8A32] text-white border-[#FF8A32]'
                          : 'bg-white text-[#64748B] border-[#E2E8F0]'
                      }`}
                    >
                      Custom Badge
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewCatBadgeMode('none')}
                      className={`py-1.5 px-2 rounded-lg text-xs font-bold border cursor-pointer ${
                        newCatBadgeMode === 'none'
                          ? 'bg-[#DC2626] text-white border-[#DC2626]'
                          : 'bg-white text-[#64748B] border-[#E2E8F0]'
                      }`}
                    >
                      Hide ("none")
                    </button>
                  </div>

                  {newCatBadgeMode === 'custom' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <input
                        type="text"
                        value={newCatCustomBadgeEn}
                        onChange={(e) => setNewCatCustomBadgeEn(e.target.value)}
                        placeholder="Custom Badge (English) e.g. New Drop"
                        className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033]"
                      />
                      <input
                        type="text"
                        value={newCatCustomBadgeBn}
                        onChange={(e) => setNewCatCustomBadgeBn(e.target.value)}
                        placeholder="Custom Badge (বাংলা) যেমন: নিউ ড্রপ"
                        className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033]"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#FF8A32]/20">
                  <div className="flex items-center gap-4">
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#172033] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newCatShowOnHome}
                        onChange={(e) => setNewCatShowOnHome(e.target.checked)}
                        className="w-4 h-4 accent-[#FF8A32] rounded cursor-pointer"
                      />
                      <span>Show on Home Page (হোম পেজে দেখান)</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newCatShowWhenEmpty}
                        onChange={(e) => setNewCatShowWhenEmpty(e.target.checked)}
                        className="w-4 h-4 accent-[#FF8A32] rounded cursor-pointer"
                      />
                      <span>Show even with 0 products</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={creatingCat}
                    className="px-4 py-2 rounded-xl bg-[#FF8A32] hover:bg-[#E57622] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{creatingCat ? 'Creating...' : 'Create Category Card (তৈরি করুন)'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Category Cards List */}
            <div className="space-y-3">
              {categories.map((cat, idx) => {
                const isExpanded = expandedCatId === cat.id;
                const resolvedImg = (
                  cat.resolvedImageUrl ||
                  cat.image ||
                  cat.firstProductImageUrl ||
                  ''
                ).trim();
                const hasValidImg = Boolean(resolvedImg && !catImgErrors[cat.id]);

                return (
                  <div
                    key={cat.id}
                    className={`rounded-2xl border transition-all ${
                      cat.visibleOnHomePage
                        ? 'bg-white border-[#E2E8F0]'
                        : 'bg-slate-50/80 border-dashed border-slate-300'
                    }`}
                  >
                    {/* Card Summary Row */}
                    <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Order & Move Up/Down */}
                        <div className="flex flex-col items-center gap-1 shrink-0">
                          <button
                            type="button"
                            title="Move Up"
                            disabled={idx === 0 || reorderingCats}
                            onClick={() => handleMoveCategory(idx, 'up')}
                            className="p-1 rounded-md border border-[#E2E8F0] bg-white hover:bg-slate-100 text-[#172033] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <span className="text-[10px] font-black text-[#64748B]">
                            #{idx + 1}
                          </span>
                          <button
                            type="button"
                            title="Move Down"
                            disabled={idx === categories.length - 1 || reorderingCats}
                            onClick={() => handleMoveCategory(idx, 'down')}
                            className="p-1 rounded-md border border-[#E2E8F0] bg-white hover:bg-slate-100 text-[#172033] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>

                        {/* 4:5 Mini Card Image Thumbnail */}
                        <div className="w-14 h-[70px] rounded-xl overflow-hidden bg-[#172033] shrink-0 relative border border-[#E2E8F0]">
                          {hasValidImg ? (
                            <img
                              src={resolvedImg}
                              alt={cat.name}
                              onError={() =>
                                setCatImgErrors((prev) => ({ ...prev, [cat.id]: true }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#FF8A32]">
                              <Layers className="w-5 h-5" />
                            </div>
                          )}
                        </div>

                        {/* Category Info */}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-xs sm:text-sm font-black text-[#172033] truncate">
                              {cat.name}
                            </h3>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                cat.visibleOnHomePage
                                  ? 'bg-[#DCFCE7] text-[#15803D]'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {cat.visibleOnHomePage ? 'Visible on Home' : 'Hidden on Home'}
                            </span>
                          </div>
                          {cat.nameBn && (
                            <p className="text-xs font-bold text-[#FF8A32] truncate">
                              {cat.nameBn}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-[#64748B] flex-wrap">
                            <span className="font-semibold text-[#172033]">
                              {cat.activeProductCount} {cat.activeProductCount === 1 ? 'Product' : 'Products'}
                            </span>
                            <span>•</span>
                            <span>
                              Badge: {cat.badgeTextEn ? `"${cat.badgeTextEn}"` : 'Hidden (none)'}
                            </span>
                            <span>•</span>
                            <span className="font-mono text-[10px]">/category/{cat.slug}</span>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons: Show on Home toggle, Edit, Delete */}
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0 flex-wrap">
                        <label
                          title="Show or hide this card on the Home Page"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-bold text-[#172033] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={cat.showOnHomePage !== false}
                            disabled={savingCatId === cat.id}
                            onChange={(e) =>
                              handleQuickToggleCategory(cat, 'showOnHomePage', e.target.checked)
                            }
                            className="w-3.5 h-3.5 accent-[#FF8A32] rounded cursor-pointer"
                          />
                          <span>Home</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => handleStartEditCategory(cat)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors ${
                            isExpanded
                              ? 'bg-[#172033] text-white'
                              : 'bg-[#FFF0E3] hover:bg-[#FF8A32] text-[#FF8A32] hover:text-white'
                          }`}
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>{isExpanded ? 'Close' : 'Edit (এডিট)'}</span>
                        </button>

                        {confirmDeleteCatId === cat.id ? (
                          <div className="inline-flex items-center gap-1 bg-[#FEE2E2] p-1 rounded-xl border border-[#FECACA]">
                            <button
                              type="button"
                              disabled={deletingCatId === cat.id}
                              onClick={() => handleDeleteCategoryCard(cat)}
                              className="px-2.5 py-1 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white font-black text-[11px] cursor-pointer"
                            >
                              {deletingCatId === cat.id ? '...' : 'Confirm Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatId(null)}
                              className="px-2 py-1 rounded-lg bg-white text-[#64748B] font-bold text-[11px] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            title="Delete Category Card"
                            onClick={() => setConfirmDeleteCatId(cat.id)}
                            className="p-2 rounded-xl hover:bg-[#FEE2E2] text-[#DC2626] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expanded Inline Editor for this Category Card */}
                    {isExpanded && (
                      <div className="p-4 pt-3 border-t border-[#F1F5F9] bg-[#F8FAFC] rounded-b-2xl space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-extrabold text-[#172033] uppercase mb-1">
                              Card Title (English) *
                            </label>
                            <input
                              type="text"
                              value={catDraftName}
                              onChange={(e) => setCatDraftName(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-bold text-[#172033] outline-none focus:border-[#FF8A32]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-extrabold text-[#172033] uppercase mb-1">
                              Card Title (Bangla / বাংলা শিরোনাম)
                            </label>
                            <input
                              type="text"
                              value={catDraftNameBn}
                              onChange={(e) => setCatDraftNameBn(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-bold text-[#172033] outline-none focus:border-[#FF8A32]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-extrabold text-[#172033] uppercase mb-1">
                              Short Description (English)
                            </label>
                            <textarea
                              rows={2}
                              value={catDraftDesc}
                              onChange={(e) => setCatDraftDesc(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-extrabold text-[#172033] uppercase mb-1">
                              Short Description (Bangla / বাংলা বিবরণ)
                            </label>
                            <textarea
                              rows={2}
                              value={catDraftDescBn}
                              onChange={(e) => setCatDraftDescBn(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-extrabold text-[#172033] uppercase mb-1">
                              Card Image URL (Short https:// URL only — leave empty for 1st product image)
                            </label>
                            <input
                              type="url"
                              value={catDraftImage}
                              onChange={(e) => setCatDraftImage(e.target.value)}
                              placeholder="https://res.cloudinary.com/.../category.jpg"
                              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                            />
                            {validateHttpsImageInput(catDraftImage) && (
                              <p className="text-[11px] font-bold text-[#DC2626] mt-1">
                                {validateHttpsImageInput(catDraftImage)}
                              </p>
                            )}
                          </div>
                          <div>
                            <label className="block text-[11px] font-extrabold text-[#172033] uppercase mb-1">
                              Shop URL Slug
                            </label>
                            <input
                              type="text"
                              value={catDraftSlug}
                              onChange={(e) => setCatDraftSlug(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-mono text-[#172033] outline-none focus:border-[#FF8A32]"
                            />
                          </div>
                        </div>

                        {/* Badge Mode Selector */}
                        <div className="p-3 rounded-xl bg-white border border-[#E2E8F0] space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-extrabold text-[#172033] uppercase flex items-center gap-1.5">
                              <Tag className="w-3.5 h-3.5 text-[#FF8A32]" />
                              Badge Display Mode (ব্যাজ অপশন)
                            </span>
                            <span className="text-[11px] font-bold text-[#64748B]">
                              Real active products: {cat.activeProductCount}
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCatDraftBadgeMode('auto');
                                setCatDraftCustomBadgeEn('');
                                setCatDraftCustomBadgeBn('');
                              }}
                              className={`py-1.5 px-2.5 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                                catDraftBadgeMode === 'auto'
                                  ? 'bg-[#172033] text-white border-[#172033]'
                                  : 'bg-white text-[#64748B] border-[#E2E8F0]'
                              }`}
                            >
                              Real Count ({cat.activeProductCount} Products)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCatDraftBadgeMode('custom');
                                if (catDraftCustomBadgeEn.toLowerCase() === 'none') setCatDraftCustomBadgeEn('');
                                if (catDraftCustomBadgeBn.toLowerCase() === 'none') setCatDraftCustomBadgeBn('');
                              }}
                              className={`py-1.5 px-2.5 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                                catDraftBadgeMode === 'custom'
                                  ? 'bg-[#FF8A32] text-white border-[#FF8A32]'
                                  : 'bg-white text-[#64748B] border-[#E2E8F0]'
                              }`}
                            >
                              Custom Badge
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCatDraftBadgeMode('none');
                                setCatDraftCustomBadgeEn('none');
                                setCatDraftCustomBadgeBn('none');
                              }}
                              className={`py-1.5 px-2.5 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                                catDraftBadgeMode === 'none'
                                  ? 'bg-[#DC2626] text-white border-[#DC2626]'
                                  : 'bg-white text-[#64748B] border-[#E2E8F0]'
                              }`}
                            >
                              Hide Badge ("none")
                            </button>
                          </div>

                          {catDraftBadgeMode === 'custom' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                              <input
                                type="text"
                                value={catDraftCustomBadgeEn}
                                onChange={(e) => setCatDraftCustomBadgeEn(e.target.value)}
                                placeholder="Custom Badge (English) e.g. Hot Drop"
                                className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033]"
                              />
                              <input
                                type="text"
                                value={catDraftCustomBadgeBn}
                                onChange={(e) => setCatDraftCustomBadgeBn(e.target.value)}
                                placeholder="Custom Badge (বাংলা) যেমন: হট ড্রপ"
                                className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033]"
                              />
                            </div>
                          )}
                        </div>

                        {/* Visibility toggles + Save Card button */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex flex-wrap items-center gap-4">
                            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#172033] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={catDraftShowOnHome}
                                onChange={(e) => setCatDraftShowOnHome(e.target.checked)}
                                className="w-4 h-4 accent-[#FF8A32] rounded cursor-pointer"
                              />
                              <span>Show on Home Page (হোম পেজে দেখান)</span>
                            </label>

                            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={catDraftShowWhenEmpty}
                                onChange={(e) => setCatDraftShowWhenEmpty(e.target.checked)}
                                className="w-4 h-4 accent-[#FF8A32] rounded cursor-pointer"
                              />
                              <span>Show even when 0 products (খালি থাকলেও দেখান)</span>
                            </label>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setExpandedCatId(null)}
                              className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-bold text-[#64748B] hover:text-[#172033] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={savingCatId === cat.id}
                              onClick={() => handleSaveCategoryCard(cat.id)}
                              className="px-4 py-2 rounded-xl bg-[#FF8A32] hover:bg-[#E57622] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>
                                {savingCatId === cat.id
                                  ? 'Saving...'
                                  : 'Save Card (কার্ড সেভ করুন)'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Featured Fit Card */}
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 shadow-2xs space-y-5">
            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#FFF0E3] text-[#FF8A32] flex items-center justify-center font-black">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-[#172033] uppercase">
                    2. Hero Featured Card (হিরো ফিচার্ড ফিট কার্ড)
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Choose whether this card links to a catalog product or custom campaign artwork.
                  </p>
                </div>
              </div>
            </div>

            {/* Source Switcher */}
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#172033] uppercase">
                Card Source (কার্ডের উৎস)
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => updateField('featuredCardSource', 'product')}
                  className={`p-3.5 rounded-[16px] border text-left flex items-start gap-3 cursor-pointer transition-all ${
                    settings.featuredCardSource === 'product'
                      ? 'border-[#FF8A32] bg-[#FFF0E3]/60 ring-2 ring-[#FF8A32]/20'
                      : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                  }`}
                >
                  <ShoppingBag className={`w-4 h-4 mt-0.5 ${settings.featuredCardSource === 'product' ? 'text-[#FF8A32]' : 'text-slate-400'}`} />
                  <div>
                    <span className="text-xs font-black text-[#172033] block">
                      Pick a Product (পণ্য নির্বাচন করুন)
                    </span>
                    <span className="text-[11px] text-[#64748B] block mt-0.5">
                      Auto-syncs price, image, name &amp; link from your real catalog.
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => updateField('featuredCardSource', 'custom')}
                  className={`p-3.5 rounded-[16px] border text-left flex items-start gap-3 cursor-pointer transition-all ${
                    settings.featuredCardSource === 'custom'
                      ? 'border-[#FF8A32] bg-[#FFF0E3]/60 ring-2 ring-[#FF8A32]/20'
                      : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                  }`}
                >
                  <ImageIcon className={`w-4 h-4 mt-0.5 ${settings.featuredCardSource === 'custom' ? 'text-[#FF8A32]' : 'text-slate-400'}`} />
                  <div>
                    <span className="text-xs font-black text-[#172033] block">
                      Custom Artwork (কাস্টম ছবি ও তথ্য)
                    </span>
                    <span className="text-[11px] text-[#64748B] block mt-0.5">
                      Enter your own HTTPS image URL, custom title, price &amp; link.
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* When Product Source: Dropdown */}
            {settings.featuredCardSource === 'product' && (
              <div className="space-y-3 bg-[#F8FAFC] p-4 rounded-2xl border border-[#E2E8F0]">
                <label className="text-xs font-extrabold text-[#172033] uppercase block">
                  Select Product (পণ্য নির্বাচন করুন)
                </label>
                <select
                  value={settings.featuredProductId || ''}
                  onChange={(e) => updateField('featuredProductId', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-xs font-bold text-[#172033] outline-none focus:border-[#FF8A32]"
                >
                  <option value="">-- Default to first featured product (স্বয়ংক্রিয়) --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.nameBn ? `(${p.nameBn})` : ''} — ৳{p.basePrice} {p.featured ? '⭐ Featured' : ''}
                    </option>
                  ))}
                </select>

                {selectedProduct && (
                  <div className="p-3 bg-white rounded-xl border border-emerald-200 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={selectedProduct.images?.[0]?.url || selectedProduct.thumbnail}
                        alt={selectedProduct.name}
                        className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="font-black text-[#172033] block truncate">
                          {selectedProduct.name}
                        </span>
                        <span className="text-[11px] text-[#64748B]">
                          SKU: {selectedProduct.sku} • Current Price: ৳{selectedProduct.basePrice}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md shrink-0">
                      Active Sync
                    </span>
                  </div>
                )}
                <p className="text-[11px] text-[#64748B]">
                  💡 If this product is ever deleted or disabled, the homepage gracefully falls back to the first available real product without breaking.
                </p>
              </div>
            )}

            {/* When Custom Source: Inputs */}
            {settings.featuredCardSource === 'custom' && (
              <div className="space-y-4 bg-[#F8FAFC] p-4 rounded-2xl border border-[#E2E8F0]">
                {/* Custom Image URL */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold text-[#172033] uppercase">
                      Custom Image URL (ছবির HTTPS লিঙ্ক) <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[10px] font-bold text-slate-400">
                      HTTPS only • No Base64
                    </span>
                  </div>
                  <input
                    type="url"
                    value={settings.featuredCustomImageUrl || ''}
                    onChange={(e) => updateField('featuredCustomImageUrl', e.target.value)}
                    placeholder="https://images.unsplash.com/... or Cloudinary URL"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-xs font-medium text-[#172033] outline-none focus:border-[#FF8A32]"
                  />
                  <p className="text-[10px] text-[#64748B]">
                    Host your image on Cloudinary, Imgur, or direct CDN. Base64 strings are strictly rejected.
                  </p>
                </div>

                {/* Custom Title En & Bn */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-extrabold text-[#172033] uppercase">
                      Title in English (শিরোনাম)
                    </label>
                    <input
                      type="text"
                      value={settings.featuredCustomTitleEn || ''}
                      onChange={(e) => updateField('featuredCustomTitleEn', e.target.value)}
                      placeholder="e.g. Heavyweight Anime Drop"
                      className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-extrabold text-[#172033] uppercase">
                      Title in Bangla (বাংলা শিরোনাম)
                    </label>
                    <input
                      type="text"
                      value={settings.featuredCustomTitleBn || ''}
                      onChange={(e) => updateField('featuredCustomTitleBn', e.target.value)}
                      placeholder="যেমন: হেভিওয়েট অ্যানিমে ড্রপ"
                      className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                    />
                  </div>
                </div>

                {/* Custom Price & Link */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-extrabold text-[#172033] uppercase">
                      Price Text (মূল্য)
                    </label>
                    <input
                      type="text"
                      value={settings.featuredCustomPrice || ''}
                      onChange={(e) => updateField('featuredCustomPrice', e.target.value)}
                      placeholder="e.g. ৳ ১,৪৯০"
                      className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-extrabold text-[#172033] uppercase">
                      Card Link (ক্লিক লিঙ্ক)
                    </label>
                    <input
                      type="text"
                      value={settings.featuredCustomLink || ''}
                      onChange={(e) => updateField('featuredCustomLink', e.target.value)}
                      placeholder="e.g. /shop or /category/hoodies"
                      className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Card Label (FEATURED FIT / ফিচার্ড ফিট) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F1F5F9]">
              <div className="space-y-1">
                <label className="text-xs font-extrabold text-[#172033] uppercase">
                  Card Label (English)
                </label>
                <input
                  type="text"
                  value={settings.featuredLabelEn || ''}
                  onChange={(e) => updateField('featuredLabelEn', e.target.value)}
                  placeholder="FEATURED FIT"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-extrabold text-[#172033] uppercase">
                  Card Label (Bangla)
                </label>
                <input
                  type="text"
                  value={settings.featuredLabelBn || ''}
                  onChange={(e) => updateField('featuredLabelBn', e.target.value)}
                  placeholder="ফিচার্ড ফিট"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Hero Micro-Stats */}
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 shadow-2xs space-y-5">
            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-100 text-[#0284C7] flex items-center justify-center font-black">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-[#172033] uppercase">
                    3. Hero Micro-Stats (হিরো স্ট্যাটস)
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Edit or toggle each of the 3 highlights below the hero buttons.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {(settings.heroStats || []).map((stat, idx) => (
                <div
                  key={stat.id || idx}
                  className={`p-4 rounded-2xl border transition-all ${
                    stat.enabled
                      ? 'bg-white border-[#E2E8F0]'
                      : 'bg-slate-50 border-dashed border-slate-200 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#172033] text-white text-[10px] font-black flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-extrabold text-[#172033]">
                        Stat Highlight #{idx + 1}
                      </span>
                    </div>

                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={stat.enabled}
                        onChange={(e) => updateStat(idx, { enabled: e.target.checked })}
                        className="w-4 h-4 accent-[#FF8A32] rounded cursor-pointer"
                      />
                      <span className="text-xs font-bold text-[#64748B]">
                        {stat.enabled ? 'Visible on page' : 'Hidden'}
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#64748B]">
                        Value in English (e.g. 240-380, 24-48h, 100%)
                      </label>
                      <input
                        type="text"
                        value={stat.value || ''}
                        disabled={!stat.enabled}
                        onChange={(e) => updateStat(idx, { value: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-extrabold text-[#172033] outline-none focus:border-[#FF8A32]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#64748B]">
                        Value in Bangla (e.g. ২৪০-৩৮০, ২৪-৪৮ ঘণ্টা, ১০০%)
                      </label>
                      <input
                        type="text"
                        value={stat.valueBn || ''}
                        disabled={!stat.enabled}
                        onChange={(e) => updateStat(idx, { valueBn: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-extrabold text-[#172033] outline-none focus:border-[#FF8A32]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#64748B]">
                        Label in English (e.g. Heavyweight GSM)
                      </label>
                      <input
                        type="text"
                        value={stat.label || ''}
                        disabled={!stat.enabled}
                        onChange={(e) => updateStat(idx, { label: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#64748B]">
                        Label in Bangla (e.g. হেভিওয়েট জিএসএম)
                      </label>
                      <input
                        type="text"
                        value={stat.labelBn || ''}
                        disabled={!stat.enabled}
                        onChange={(e) => updateStat(idx, { labelBn: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Announcement Bar & Hero Copy */}
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-6 shadow-2xs space-y-5">
            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-black">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-[#172033] uppercase">
                    4. Announcement &amp; Hero Copy (ঘোষণা ও হেডলাইন)
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Optional banner announcement and main promotional headline.
                  </p>
                </div>
              </div>
            </div>

            {/* Announcement toggle */}
            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-black text-[#172033] block">
                    Top Announcement Bar (শীর্ষ ঘোষণা বার)
                  </span>
                  <span className="text-[11px] text-[#64748B]">
                    Controls whether the marquee banner at the very top of the site is displayed.
                  </span>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.announcementEnabled !== false}
                    onChange={(e) => updateField('announcementEnabled', e.target.checked)}
                    className="w-4 h-4 accent-[#FF8A32] rounded cursor-pointer"
                  />
                  <span className="text-xs font-bold text-[#172033]">
                    {settings.announcementEnabled !== false ? 'Enabled (অন)' : 'Disabled (অফ)'}
                  </span>
                </label>
              </div>

              {settings.announcementEnabled !== false && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#64748B]">
                      Announcement Text (English)
                    </label>
                    <input
                      type="text"
                      value={settings.announcementTextEn || ''}
                      onChange={(e) => updateField('announcementTextEn', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#64748B]">
                      Announcement Text (Bangla)
                    </label>
                    <input
                      type="text"
                      value={settings.announcementTextBn || ''}
                      onChange={(e) => updateField('announcementTextBn', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Hero Copy (Badge, Heading, Subtitle, Buttons) */}
            <div className="space-y-4 pt-2">
              <h3 className="text-xs font-extrabold text-[#172033] uppercase flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-[#FF8A32]" />
                <span>Hero Copy &amp; Buttons</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748B]">Badge (English)</label>
                  <input
                    type="text"
                    value={settings.heroBadgeEn || ''}
                    onChange={(e) => updateField('heroBadgeEn', e.target.value)}
                    placeholder="NEW COLLECTION"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748B]">Badge (Bangla)</label>
                  <input
                    type="text"
                    value={settings.heroBadgeBn || ''}
                    onChange={(e) => updateField('heroBadgeBn', e.target.value)}
                    placeholder="নতুন কালেকশন ড্রপ ২০২৬"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748B]">Headline Line 1</label>
                  <input
                    type="text"
                    value={settings.heroHeadingLine1En || ''}
                    onChange={(e) => updateField('heroHeadingLine1En', e.target.value)}
                    placeholder="OWN YOUR"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748B]">Headline Highlight</label>
                  <input
                    type="text"
                    value={settings.heroHeadingHighlightEn || ''}
                    onChange={(e) => updateField('heroHeadingHighlightEn', e.target.value)}
                    placeholder="STREET STYLE."
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748B]">Subtitle (English)</label>
                  <textarea
                    rows={2}
                    value={settings.heroSubtitleEn || ''}
                    onChange={(e) => updateField('heroSubtitleEn', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748B]">Subtitle (Bangla)</label>
                  <textarea
                    rows={2}
                    value={settings.heroSubtitleBn || ''}
                    onChange={(e) => updateField('heroSubtitleBn', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748B]">Primary Button Text (En)</label>
                  <input
                    type="text"
                    value={settings.heroPrimaryBtnTextEn || ''}
                    onChange={(e) => updateField('heroPrimaryBtnTextEn', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748B]">Primary Button Link</label>
                  <input
                    type="text"
                    value={settings.heroPrimaryBtnLink || ''}
                    onChange={(e) => updateField('heroPrimaryBtnLink', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#172033] outline-none focus:border-[#FF8A32]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview Panel (5 cols, sticky) */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-5 shadow-md space-y-4">
            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#FF8A32]" />
                <h3 className="text-xs font-black text-[#172033] uppercase tracking-wide">
                  Live Storefront Preview (লাইভ প্রিভিউ)
                </h3>
              </div>

              {/* Language toggle for preview */}
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewLanguage('bn')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    previewLanguage === 'bn' ? 'bg-white shadow text-[#FF8A32]' : 'text-slate-600'
                  }`}
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLanguage('en')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    previewLanguage === 'en' ? 'bg-white shadow text-[#FF8A32]' : 'text-slate-600'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {/* Homepage Category Cards Live Grid Preview */}
            <div className="space-y-2">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                Homepage Category Cards ({homeVisibleCategories.length} Shown):
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {homeVisibleCategories.map((cat) => {
                  const img = (
                    cat.resolvedImageUrl ||
                    cat.image ||
                    cat.firstProductImageUrl ||
                    ''
                  ).trim();
                  const showImg = Boolean(img && !catImgErrors[cat.id]);
                  const titleText =
                    previewLanguage === 'bn' ? cat.nameBn || cat.name : cat.name;
                  const badgeText =
                    previewLanguage === 'bn' ? cat.badgeTextBn : cat.badgeTextEn;

                  return (
                    <div
                      key={cat.id}
                      className="rounded-xl border border-[#E2E8F0] p-2 bg-[#F8FAFC] space-y-1.5"
                    >
                      <div className="relative aspect-[4/5] rounded-lg overflow-hidden bg-[#172033]">
                        {showImg ? (
                          <img
                            src={img}
                            alt={titleText}
                            onError={() =>
                              setCatImgErrors((prev) => ({ ...prev, [cat.id]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center text-white/80">
                            <Layers className="w-4 h-4 text-[#FF8A32] mb-1" />
                            <span className="text-[9px] font-bold uppercase line-clamp-2">
                              {titleText}
                            </span>
                          </div>
                        )}
                        {badgeText && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-white/90 text-[9px] font-extrabold text-[#172033]">
                            {badgeText}
                          </span>
                        )}
                        <div className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-full bg-[#FF8A32] text-white flex items-center justify-center">
                          <ArrowUpRight className="w-3 h-3" />
                        </div>
                      </div>
                      <p className="text-[11px] font-extrabold text-[#172033] truncate">
                        {titleText}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* The Hero Card Preview */}
            <div className="pt-3 border-t border-[#F1F5F9] space-y-2">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                Hero Featured Fit Card:
              </span>
              <div className="relative mx-auto max-w-[260px]">
                <div className="relative rounded-[20px] overflow-hidden shadow-lg border-2 border-white aspect-[4/5] bg-[#172033]">
                  {previewFeaturedCard.image && !imageLoadError ? (
                    <img
                      src={previewFeaturedCard.image}
                      alt={previewFeaturedCard.title}
                      onError={() => setImageLoadError(true)}
                      className="w-full h-full object-cover object-center filter contrast-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#111827] text-white">
                      <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center mb-2">
                        <ImageIcon className="w-6 h-6 text-[#FF8A32]" />
                      </div>
                      <span className="text-xs font-black text-[#FF8A32] uppercase tracking-wider mb-1">
                        ROCK'S Streetwear
                      </span>
                      <p className="text-[11px] text-slate-300 font-medium">
                        {imageLoadError
                          ? 'Image URL failed to load.'
                          : 'No image URL provided yet'}
                      </p>
                    </div>
                  )}

                  <div className="absolute bottom-3 left-3 right-3 p-3 rounded-[14px] bg-white/95 backdrop-blur-md shadow-md border border-white/40 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="text-[9px] font-extrabold text-[#FF8A32] uppercase tracking-wider block">
                        {previewFeaturedCard.label}
                      </span>
                      <h4 className="text-xs font-black text-[#172033] truncate">
                        {previewFeaturedCard.title}
                      </h4>
                    </div>
                    <span className="text-xs font-extrabold text-[#172033] bg-[#FFF0E3] px-2 py-1 rounded-[8px] shrink-0">
                      {previewFeaturedCard.price}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Micro-stats Preview */}
            <div className="pt-3 border-t border-[#F1F5F9]">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-2">
                Active Micro-Stats:
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(settings.heroStats || [])
                  .filter((s) => s.enabled)
                  .map((stat, i) => (
                    <div key={stat.id || i} className="p-2 rounded-xl bg-slate-50 border border-slate-100 text-center">
                      <p className="text-xs font-black text-[#172033]">
                        {previewLanguage === 'bn' ? stat.valueBn || stat.value : stat.value}
                      </p>
                      <p className="text-[10px] text-[#64748B] truncate">
                        {previewLanguage === 'bn' ? stat.labelBn || stat.label : stat.label}
                      </p>
                    </div>
                  ))}
              </div>
            </div>

            {/* Quick Action Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleSave()}
                disabled={saving}
                className="w-full py-2.5 rounded-[12px] bg-[#172033] hover:bg-[#0F172A] text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {saving ? 'Saving...' : 'Publish Hero Settings (পাবলিশ করুন)'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
