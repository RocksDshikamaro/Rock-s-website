/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AdminService } from '../../services/adminService';
import { DbCategory } from '../../server/db/types';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Plus, Edit, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';

export const AdminCategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<DbCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<DbCategory | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [displayOrder, setDisplayOrder] = useState(1);
  const [error, setError] = useState('');

  const loadCategories = () => {
    setLoading(true);
    AdminService.getCategories()
      .then(setCategories)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleOpenModal = (cat?: DbCategory) => {
    if (cat) {
      setEditingCategory(cat);
      setName(cat.name);
      setNameBn(cat.nameBn || '');
      setSlug(cat.slug);
      setDescription(cat.description);
      setImage(cat.image);
      setDisplayOrder(cat.displayOrder);
    } else {
      setEditingCategory(null);
      setName('');
      setNameBn('');
      setSlug('');
      setDescription('');
      setImage('');
      setDisplayOrder(categories.length + 1);
    }
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Category name is required.');
      return;
    }

    try {
      if (editingCategory) {
        await AdminService.updateCategory(editingCategory.id, {
          name,
          nameBn,
          slug,
          description,
          image,
          displayOrder,
        });
      } else {
        await AdminService.createCategory({
          name,
          nameBn,
          slug,
          description,
          image,
          displayOrder,
          active: true,
        });
      }
      setModalOpen(false);
      loadCategories();
    } catch (err: any) {
      setError(err.message || 'Operation failed');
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

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FF8A32] bg-[#FFF0E3] px-2.5 py-0.5 rounded-full inline-block mb-1">
            TAXONOMY
          </span>
          <h1 className="text-2xl font-black text-[#172033] uppercase">Category Architecture</h1>
          <p className="text-xs text-[#64748B]">Organize storefront collections and navigation hierarchies.</p>
        </div>

        <Button variant="primary" size="md" onClick={() => handleOpenModal()} leftIcon={<Plus className="w-4 h-4" />}>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((c) => (
          <div
            key={c.id}
            className="bg-white rounded-[18px] border border-[#E2E8F0] p-4 shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="relative aspect-[16/9] rounded-[14px] overflow-hidden bg-[#F1F5F9] mb-3">
                <img src={c.image} alt={c.name} className="w-full h-full object-cover" />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-bold text-[#172033]">
                  Order: #{c.displayOrder}
                </span>
              </div>
              <h3 className="font-extrabold text-sm text-[#172033]">{c.name}</h3>
              {c.nameBn && <p className="text-xs text-[#94A3B8]">{c.nameBn}</p>}
              <p className="text-xs text-[#64748B] mt-1 line-clamp-2">{c.description}</p>
            </div>

            <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
              <span className="text-[#94A3B8] font-mono text-[10px]">slug: {c.slug}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenModal(c)}
                  className="p-1.5 rounded-[8px] hover:bg-[#FFF0E3] text-[#FF8A32]"
                >
                  <Edit className="w-4 h-4" />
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
        ))}
      </div>

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCategory ? 'Edit Category' : 'Create Category'}
      >
        <form onSubmit={handleSave} className="space-y-4 pt-2 text-left">
          {error && <div className="p-3 bg-[#FEE2E2] text-[#DC2626] text-xs font-bold rounded-lg">{error}</div>}
          <Input label="Category Name (English) *" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Category Name (Bangla)" value={nameBn} onChange={(e) => setNameBn(e.target.value)} />
          <Input label="Slug (optional)" value={slug} onChange={(e) => setSlug(e.target.value)} />
          <Input label="Cover Image URL" value={image} onChange={(e) => setImage(e.target.value)} />
          <Input
            label="Display Priority Order"
            type="number"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(Number(e.target.value))}
          />
          <div>
            <label className="block text-xs font-bold text-[#172033] mb-1 uppercase">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs p-2.5 bg-white border border-[#E2E8F0] rounded-[12px] outline-none"
            />
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full">
            {editingCategory ? 'Save Changes' : 'Create Category'}
          </Button>
        </form>
      </Modal>
    </div>
  );
};
