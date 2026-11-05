/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AdminService } from '../../services/adminService';
import { EnrichedCategory } from '../../server/db/types';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import {
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Layers,
  ArrowUpRight,
  Image as ImageIcon,
  Tag,
} from 'lucide-react';

type BadgeMode = 'auto' | 'custom' | 'none';

function toBanglaNumber(num: number): string {
  return String(Math.max(0, Math.floor(num))).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
}

export const AdminCategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<EnrichedCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<EnrichedCategory | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [savingModal, setSavingModal] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [descriptionBn, setDescriptionBn] = useState('');
  const [image, setImage] = useState('');
  const [displayOrder, setDisplayOrder] = useState(1);
  const [showOnHomePage, setShowOnHomePage] = useState(true);
  const [showWhenEmpty, setShowWhenEmpty] = useState(false);
  const [badgeMode, setBadgeMode] = useState<BadgeMode>('auto');
  const [customBadgeText, setCustomBadgeText] = useState('');
  const [customBadgeTextBn, setCustomBadgeTextBn] = useState('');
  const [previewLang, setPreviewLang] = useState<'en' | 'bn'>('en');
  const [previewImgError, setPreviewImgError] = useState(false);
  const [cardImgErrors, setCardImgErrors] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');

  const loadCategories = async () => {
    setLoading(true);
    try {
      const list = await AdminService.getCategories();
      setCategories(list);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to load categories' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    setPreviewImgError(false);
  }, [image]);

  const validateImageInput = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (/^data:/i.test(trimmed) || trimmed.toLowerCase().includes('base64')) {
      return 'Base64 images are not allowed. Paste a short https:// image URL (e.g., Cloudinary).';
    }
    if (!/^https:\/\//i.test(trimmed)) {
      return 'Card image URL must start with https://';
    }
    if (trimmed.length > 2048) {
      return 'Card image URL is too long (maximum 2048 characters).';
    }
    return null;
  };

  const handleOpenModal = (cat?: EnrichedCategory) => {
    if (cat) {
      setEditingCategory(cat);
      setName(cat.name || '');
      setNameBn(cat.nameBn || '');
      setSlug(cat.slug || '');
      setDescription(cat.description || '');
      setDescriptionBn(cat.descriptionBn || '');
      setImage(cat.image || '');
      setDisplayOrder(cat.displayOrder || 1);
      setShowOnHomePage(cat.showOnHomePage !== false);
      setShowWhenEmpty(cat.showWhenEmpty === true);

      const rawCustomEn = (cat.customBadgeText || '').trim();
      const rawCustomBn = (cat.customBadgeTextBn || '').trim();
      if (rawCustomEn.toLowerCase() === 'none' || rawCustomBn.toLowerCase() === 'none') {
        setBadgeMode('none');
        setCustomBadgeText('none');
        setCustomBadgeTextBn('none');
      } else if (rawCustomEn || rawCustomBn) {
        setBadgeMode('custom');
        setCustomBadgeText(rawCustomEn);
        setCustomBadgeTextBn(rawCustomBn);
      } else {
        setBadgeMode('auto');
        setCustomBadgeText('');
        setCustomBadgeTextBn('');
      }
    } else {
      setEditingCategory(null);
      setName('');
      setNameBn('');
      setSlug('');
      setDescription('');
      setDescriptionBn('');
      setImage('');
      setDisplayOrder(categories.length + 1);
      setShowOnHomePage(true);
      setShowWhenEmpty(false);
      setBadgeMode('auto');
      setCustomBadgeText('');
      setCustomBadgeTextBn('');
    }
    setPreviewImgError(false);
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Category card title (English) is required.');
      return;
    }

    const imgErr = validateImageInput(image);
    if (imgErr) {
      setError(imgErr);
      return;
    }

    const finalBadgeEn =
      badgeMode === 'none' ? 'none' : badgeMode === 'custom' ? customBadgeText.trim() : '';
    const finalBadgeBn =
      badgeMode === 'none' ? 'none' : badgeMode === 'custom' ? customBadgeTextBn.trim() : '';

    setSavingModal(true);
    setError('');

    try {
      const payload = {
        name: name.trim(),
        nameBn: nameBn.trim(),
        slug: slug.trim(),
        description: description.trim(),
        descriptionBn: descriptionBn.trim(),
        image: image.trim(),
        displayOrder,
        showOnHomePage,
        showWhenEmpty,
        customBadgeText: finalBadgeEn,
        customBadgeTextBn: finalBadgeBn,
      };

      if (editingCategory) {
        const updated = await AdminService.updateCategory(editingCategory.id, payload);
        setCategories((prev) =>
          prev
            .map((c) => (c.id === updated.id ? updated : c))
            .sort((a, b) => a.displayOrder - b.displayOrder)
        );
        setFeedback({
          type: 'success',
          message: `Category "${updated.name}" saved to Firestore.`,
        });
      } else {
        const created = await AdminService.createCategory({
          ...payload,
          active: true,
        });
        setCategories((prev) =>
          [...prev, created].sort((a, b) => a.displayOrder - b.displayOrder)
        );
        setFeedback({
          type: 'success',
          message: `Category "${created.name}" created and saved to Firestore.`,
        });
      }
      setModalOpen(false);
    } catch (err: any) {
      setError(err.message || 'Operation failed');
    } finally {
      setSavingModal(false);
    }
  };

  const handleQuickToggle = async (
    cat: EnrichedCategory,
    field: 'showOnHomePage' | 'showWhenEmpty',
    nextValue: boolean
  ) => {
    setBusyId(cat.id);
    setFeedback(null);
    try {
      const updated = await AdminService.updateCategory(cat.id, {
        [field]: nextValue,
      });
      setCategories((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      setFeedback({
        type: 'success',
        message: `"${updated.name}" updated and saved to Firestore.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to update category setting',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const orderedIds = reordered.map((c) => c.id);
    setReordering(true);
    setFeedback(null);

    try {
      const updatedList = await AdminService.reorderCategories(orderedIds);
      setCategories(updatedList);
      setFeedback({
        type: 'success',
        message: `Moved "${moved.name}" ${direction} (saved to Firestore).`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to reorder categories',
      });
    } finally {
      setReordering(false);
    }
  };

  const handleDelete = async (id: string, catName: string) => {
    setDeletingId(id);
    setFeedback(null);
    try {
      await AdminService.deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', message: `Category "${catName}" deleted.` });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete category' });
    } finally {
      setDeletingId(null);
    }
  };

  // Compute live preview state inside modal
  const activeCountForPreview = editingCategory?.activeProductCount ?? 0;
  const fallbackProductImageForPreview = editingCategory?.firstProductImageUrl || '';
  const liveImageErrorMsg = validateImageInput(image);
  const resolvedPreviewImageUrl =
    !liveImageErrorMsg && image.trim()
      ? image.trim()
      : fallbackProductImageForPreview;

  let previewBadgeText: string | null = null;
  if (badgeMode === 'none' || customBadgeText.trim().toLowerCase() === 'none') {
    previewBadgeText = null;
  } else if (badgeMode === 'custom' && (customBadgeText.trim() || customBadgeTextBn.trim())) {
    previewBadgeText =
      previewLang === 'bn'
        ? customBadgeTextBn.trim() || customBadgeText.trim()
        : customBadgeText.trim() || customBadgeTextBn.trim();
  } else {
    previewBadgeText =
      previewLang === 'bn'
        ? `${toBanglaNumber(activeCountForPreview)}টি পণ্য`
        : `${activeCountForPreview} ${activeCountForPreview === 1 ? 'Product' : 'Products'}`;
  }

  const previewTitle =
    previewLang === 'bn'
      ? nameBn.trim() || name.trim() || 'ক্যাটাগরি নাম'
      : name.trim() || 'Category Title';
  const previewDesc =
    previewLang === 'bn'
      ? descriptionBn.trim() || description.trim() || 'ক্যাটাগরির সংক্ষিপ্ত বিবরণ এখানে দেখাবে।'
      : description.trim() || 'Short category description will appear here.';

  const willBeVisibleOnHome =
    showOnHomePage && (activeCountForPreview > 0 || showWhenEmpty);

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FF8A32] bg-[#FFF0E3] px-2.5 py-0.5 rounded-full inline-block mb-1">
            TAXONOMY & HOMEPAGE CARDS
          </span>
          <h1 className="text-2xl font-black text-[#172033] uppercase">
            Categories & Home Cards
          </h1>
          <p className="text-xs text-[#64748B]">
            Edit category cards, HTTPS images, bilingual copy, real product count badges, homepage visibility, and sort order.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => handleOpenModal()}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Category
        </Button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-[14px] border text-xs font-bold flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
              : 'bg-[#FEE2E2] border-[#FECACA] text-[#DC2626]'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {feedback.message}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="bg-white rounded-[18px] border border-[#E2E8F0] p-4 h-80 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((c, idx) => {
            const imgUrl = (c.resolvedImageUrl || c.image || c.firstProductImageUrl || '').trim();
            const showImg = Boolean(imgUrl && !cardImgErrors[c.id]);
            const isCustomImg = Boolean(c.image && c.image.trim());
            const isProductFallbackImg = Boolean(!isCustomImg && c.firstProductImageUrl);

            return (
              <div
                key={c.id}
                className={`bg-white rounded-[18px] border p-4 shadow-xs flex flex-col justify-between transition-all ${
                  c.visibleOnHomePage
                    ? 'border-[#E2E8F0]'
                    : 'border-dashed border-[#CBD5E1] bg-[#F8FAFC]/70'
                }`}
              >
                <div>
                  {/* Card Top Bar: Order + Move Up/Down + Home Status */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-[#172033] text-white text-[10px] font-extrabold">
                        #{c.displayOrder}
                      </span>
                      <div className="inline-flex items-center border border-[#E2E8F0] rounded-lg overflow-hidden bg-white">
                        <button
                          type="button"
                          title="Move Up"
                          disabled={idx === 0 || reordering}
                          onClick={() => handleMoveOrder(idx, 'up')}
                          className="p-1 hover:bg-[#F1F5F9] text-[#172033] disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Move Down"
                          disabled={idx === categories.length - 1 || reordering}
                          onClick={() => handleMoveOrder(idx, 'down')}
                          className="p-1 hover:bg-[#F1F5F9] text-[#172033] border-l border-[#E2E8F0] disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        c.visibleOnHomePage
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#F1F5F9] text-[#64748B]'
                      }`}
                    >
                      {c.visibleOnHomePage
                        ? 'Shown on Home'
                        : !c.showOnHomePage
                        ? 'Hidden (Off)'
                        : 'Hidden (0 Products)'}
                    </span>
                  </div>

                  {/* Card Image Preview */}
                  <div className="relative aspect-[4/3] rounded-[14px] overflow-hidden bg-[#172033] mb-3">
                    {showImg ? (
                      <img
                        src={imgUrl}
                        alt={c.name}
                        loading="lazy"
                        onError={() =>
                          setCardImgErrors((prev) => ({ ...prev, [c.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#172033] to-[#0F172A] text-white/75">
                        <Layers className="w-6 h-6 text-[#FF8A32] mb-1.5" />
                        <span className="text-[11px] font-bold uppercase tracking-wider">
                          Neutral Placeholder
                        </span>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent pointer-events-none" />

                    {/* Resolved Badge */}
                    {c.badgeTextEn ? (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[10px] font-extrabold text-[#172033] shadow-xs">
                        {c.badgeTextEn}
                        {c.badgeTextBn && c.badgeTextBn !== c.badgeTextEn
                          ? ` • ${c.badgeTextBn}`
                          : ''}
                      </span>
                    ) : (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/60 text-[10px] font-bold text-white/80">
                        Badge: Hidden (none)
                      </span>
                    )}

                    {/* Image Source Indicator */}
                    <span className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded-md bg-black/70 text-[10px] font-semibold text-white/90">
                      {isCustomImg
                        ? 'Custom URL'
                        : isProductFallbackImg
                        ? '1st Product Image'
                        : 'Placeholder'}
                    </span>

                    <span className="absolute bottom-2 right-2.5 px-2 py-0.5 rounded-md bg-[#FF8A32] text-[10px] font-extrabold text-white">
                      {c.activeProductCount} {c.activeProductCount === 1 ? 'Product' : 'Products'}
                    </span>
                  </div>

                  {/* Titles & Descriptions */}
                  <h3 className="font-extrabold text-sm text-[#172033]">{c.name}</h3>
                  {c.nameBn && (
                    <p className="text-xs font-semibold text-[#FF8A32] mt-0.5">{c.nameBn}</p>
                  )}
                  <p className="text-xs text-[#64748B] mt-1 line-clamp-2">
                    {c.description || 'No English description'}
                  </p>
                  {c.descriptionBn && (
                    <p className="text-[11px] text-[#94A3B8] mt-0.5 line-clamp-1">
                      {c.descriptionBn}
                    </p>
                  )}

                  {/* Quick Toggles */}
                  <div className="mt-3 pt-3 border-t border-[#F1F5F9] space-y-2">
                    <label className="flex items-center justify-between text-xs cursor-pointer select-none">
                      <span className="font-bold text-[#172033] flex items-center gap-1.5">
                        {c.showOnHomePage ? (
                          <Eye className="w-3.5 h-3.5 text-[#15803D]" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-[#94A3B8]" />
                        )}
                        Show on Home Page
                      </span>
                      <input
                        type="checkbox"
                        checked={c.showOnHomePage !== false}
                        disabled={busyId === c.id}
                        onChange={(e) =>
                          handleQuickToggle(c, 'showOnHomePage', e.target.checked)
                        }
                        className="w-4 h-4 accent-[#FF8A32] rounded cursor-pointer"
                      />
                    </label>

                    {c.activeProductCount === 0 && (
                      <label className="flex items-center justify-between text-[11px] cursor-pointer select-none bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1.5 rounded-lg">
                        <span className="font-semibold text-[#92400E]">
                          0 active products — show anyway?
                        </span>
                        <input
                          type="checkbox"
                          checked={c.showWhenEmpty === true}
                          disabled={busyId === c.id}
                          onChange={(e) =>
                            handleQuickToggle(c, 'showWhenEmpty', e.target.checked)
                          }
                          className="w-3.5 h-3.5 accent-[#FF8A32] rounded cursor-pointer"
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                  <span className="text-[#94A3B8] font-mono text-[10px]">
                    /category/{c.slug}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenModal(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] bg-[#FFF0E3] hover:bg-[#FF8A32] text-[#FF8A32] hover:text-white font-bold text-xs transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit Card</span>
                    </button>
                    {confirmDeleteId === c.id ? (
                      <div className="inline-flex items-center gap-1 bg-[#FEE2E2] p-1 rounded-[8px] border border-[#FECACA]">
                        <button
                          type="button"
                          disabled={deletingId === c.id}
                          onClick={() => handleDelete(c.id, c.name)}
                          className="px-2 py-1 rounded-[6px] bg-[#DC2626] hover:bg-[#B91C1C] text-white font-black text-[10px]"
                        >
                          {deletingId === c.id ? '...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-1 rounded-[6px] bg-white text-[#64748B] font-bold text-[10px]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(c.id)}
                        className="p-1.5 rounded-[8px] hover:bg-[#FEE2E2] text-[#DC2626]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit / Create Category Modal with Live Card Preview */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCategory ? `Edit Category Card: ${editingCategory.name}` : 'Create Category Card'}
      >
        <form onSubmit={handleSave} className="space-y-4 pt-2 text-left max-h-[80vh] overflow-y-auto pr-1">
          {error && (
            <div className="p-3 bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-xs font-bold rounded-xl">
              {error}
            </div>
          )}

          {/* Live Storefront Card Preview */}
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#172033]">
                Live Home Card Preview
              </span>
              <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewLang('en')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    previewLang === 'en'
                      ? 'bg-[#172033] text-white'
                      : 'text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLang('bn')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    previewLang === 'bn'
                      ? 'bg-[#FF8A32] text-white'
                      : 'text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  বাংলা
                </button>
              </div>
            </div>

            <div className="max-w-[240px] mx-auto bg-white rounded-[18px] p-3.5 border border-[#E2E8F0] shadow-sm">
              <div className="relative aspect-[4/5] rounded-[14px] overflow-hidden bg-[#172033] mb-3">
                {resolvedPreviewImageUrl && !previewImgError ? (
                  <img
                    src={resolvedPreviewImageUrl}
                    alt={previewTitle}
                    onError={() => setPreviewImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#172033] via-[#1E293B] to-[#0F172A] text-white/75">
                    <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center mb-2 text-[#FF8A32]">
                      <Layers className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/90 line-clamp-2">
                      {previewTitle}
                    </span>
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80 pointer-events-none" />

                {previewBadgeText && (
                  <div className="absolute top-2.5 left-2.5 bg-white/90 backdrop-blur-md px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-[#172033]">
                    {previewBadgeText}
                  </div>
                )}

                <div className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-[#FF8A32] text-white flex items-center justify-center shadow-md">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>

              <div className="text-left space-y-1">
                <h4 className="text-sm font-extrabold text-[#172033] line-clamp-1">
                  {previewTitle}
                </h4>
                <p className="text-[11px] text-[#64748B] line-clamp-2">{previewDesc}</p>
              </div>
            </div>

            <div className="mt-2.5 text-center text-[11px] font-semibold text-[#64748B]">
              {willBeVisibleOnHome ? (
                <span className="text-[#15803D]">
                  ✓ This card will appear on the Home Page
                </span>
              ) : !showOnHomePage ? (
                <span className="text-[#DC2626]">
                  Hidden on Home Page ("Show on home page" is OFF)
                </span>
              ) : (
                <span className="text-[#B45309]">
                  Automatically hidden because category has 0 active products (enable override below to force show)
                </span>
              )}
            </div>
          </div>

          {/* Titles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Card Title (English) *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Drop Shoulder T-Shirts"
              required
            />
            <Input
              label="Card Title (Bangla / বাংলা)"
              value={nameBn}
              onChange={(e) => setNameBn(e.target.value)}
              placeholder="যেমন: ড্রপ শোল্ডার টি-শার্ট"
            />
          </div>

          {/* Descriptions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1 uppercase">
                Short Description (English)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. 240 GSM heavy combed cotton in boxy relaxed drape."
                className="w-full text-xs p-2.5 bg-white border border-[#E2E8F0] rounded-[12px] outline-none focus:border-[#FF8A32]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1 uppercase">
                Short Description (Bangla / বাংলা)
              </label>
              <textarea
                rows={2}
                value={descriptionBn}
                onChange={(e) => setDescriptionBn(e.target.value)}
                placeholder="যেমন: ২৪০ জিএসএম হেভিওয়েট কটন ও প্রশস্ত কাধের খাঁটি ড্রপ ফিট।"
                className="w-full text-xs p-2.5 bg-white border border-[#E2E8F0] rounded-[12px] outline-none focus:border-[#FF8A32]"
              />
            </div>
          </div>

          {/* HTTPS Image URL */}
          <div>
            <Input
              label="Card Image URL (Short https:// URL only, e.g. Cloudinary — leave blank to use 1st product image)"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://res.cloudinary.com/.../category.jpg"
              leftIcon={<ImageIcon className="w-4 h-4" />}
            />
            {liveImageErrorMsg ? (
              <p className="text-[11px] font-bold text-[#DC2626] mt-1">{liveImageErrorMsg}</p>
            ) : !image.trim() ? (
              <p className="text-[11px] text-[#64748B] mt-1">
                No custom card image set — will automatically use the category&apos;s first active product image, or a neutral placeholder if empty.
              </p>
            ) : null}
          </div>

          {/* Badge Settings */}
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#172033] uppercase flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#FF8A32]" />
                Card Badge Text
              </span>
              <span className="text-[11px] font-semibold text-[#64748B]">
                Active products: {activeCountForPreview}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setBadgeMode('auto');
                  setCustomBadgeText('');
                  setCustomBadgeTextBn('');
                }}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold border transition-all ${
                  badgeMode === 'auto'
                    ? 'bg-[#172033] text-white border-[#172033]'
                    : 'bg-white text-[#64748B] border-[#E2E8F0] hover:border-[#172033]'
                }`}
              >
                Real Product Count
              </button>
              <button
                type="button"
                onClick={() => {
                  setBadgeMode('custom');
                  if (customBadgeText.toLowerCase() === 'none') setCustomBadgeText('');
                  if (customBadgeTextBn.toLowerCase() === 'none') setCustomBadgeTextBn('');
                }}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold border transition-all ${
                  badgeMode === 'custom'
                    ? 'bg-[#FF8A32] text-white border-[#FF8A32]'
                    : 'bg-white text-[#64748B] border-[#E2E8F0] hover:border-[#FF8A32]'
                }`}
              >
                Custom Badge
              </button>
              <button
                type="button"
                onClick={() => {
                  setBadgeMode('none');
                  setCustomBadgeText('none');
                  setCustomBadgeTextBn('none');
                }}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold border transition-all ${
                  badgeMode === 'none'
                    ? 'bg-[#DC2626] text-white border-[#DC2626]'
                    : 'bg-white text-[#64748B] border-[#E2E8F0] hover:border-[#DC2626]'
                }`}
              >
                Hide Badge (&quot;none&quot;)
              </button>
            </div>

            {badgeMode === 'custom' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <Input
                  label="Custom Badge (English)"
                  value={customBadgeText}
                  onChange={(e) => setCustomBadgeText(e.target.value)}
                  placeholder='e.g. Limited Drop (or "none" to hide)'
                />
                <Input
                  label="Custom Badge (Bangla)"
                  value={customBadgeTextBn}
                  onChange={(e) => setCustomBadgeTextBn(e.target.value)}
                  placeholder="যেমন: লিমিটেড ড্রপ"
                />
              </div>
            )}
          </div>

          {/* Visibility & Sort Order */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Shop URL Slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. drop-shoulder"
            />
            <Input
              label="Sort Order (1 = First)"
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value))}
            />
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
            <label className="flex items-center justify-between text-xs font-bold text-[#172033] cursor-pointer">
              <span>Show this category card on the Home Page</span>
              <input
                type="checkbox"
                checked={showOnHomePage}
                onChange={(e) => setShowOnHomePage(e.target.checked)}
                className="w-4 h-4 accent-[#FF8A32] rounded cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between text-xs font-semibold text-[#64748B] cursor-pointer pt-2 border-t border-[#E2E8F0]">
              <span>
                Override empty auto-hide (show card even when category has 0 active products)
              </span>
              <input
                type="checkbox"
                checked={showWhenEmpty}
                onChange={(e) => setShowWhenEmpty(e.target.checked)}
                className="w-4 h-4 accent-[#FF8A32] rounded cursor-pointer"
              />
            </label>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            isLoading={savingModal}
          >
            {editingCategory ? 'Save Changes to Firestore' : 'Create Category'}
          </Button>
        </form>
      </Modal>
    </div>
  );
};
