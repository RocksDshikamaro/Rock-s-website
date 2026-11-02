/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { AdminService } from '../../services/adminService';
import { DbMediaItem } from '../../server/db/types';
import {
  Image as ImageIcon,
  Upload,
  CloudDownload,
  Trash2,
  Copy,
  Check,
  Search,
  AlertCircle,
  ExternalLink,
  Plus
} from 'lucide-react';

export const AdminMediaPage: React.FC = () => {
  const [mediaList, setMediaList] = useState<DbMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Upload state
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Google Drive Import modal state
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [driveUrl, setDriveUrl] = useState('');
  const [driveFileName, setDriveFileName] = useState('');
  const [importingDrive, setImportingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  const loadMedia = () => {
    setLoading(true);
    AdminService.getMedia()
      .then((data) => setMediaList(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMedia();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setFeedback(null);
    try {
      if (files.length === 1) {
        await AdminService.uploadMedia(files[0]);
      } else {
        await AdminService.uploadMultipleMedia(Array.from(files));
      }
      loadMedia();
      setFeedback({ type: 'success', message: 'Media uploaded successfully.' });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: 'Upload unavailable, paste an image URL',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDriveImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driveUrl.trim()) {
      setDriveError('Please provide a Google Drive file link or ID');
      return;
    }

    setImportingDrive(true);
    setDriveError(null);
    try {
      await AdminService.importFromGoogleDrive(driveUrl.trim(), driveFileName.trim() || undefined);
      setDriveModalOpen(false);
      setDriveUrl('');
      setDriveFileName('');
      loadMedia();
    } catch (err: any) {
      setDriveError(err.message || 'Google Drive import failed');
    } finally {
      setImportingDrive(false);
    }
  };

  const handleDelete = async (m: DbMediaItem) => {
    setDeletingId(m.id);
    setFeedback(null);
    try {
      await AdminService.deleteMedia(m.id);
      setMediaList((prev) => prev.filter((item) => item.id !== m.id));
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', message: `Deleted "${m.filename}".` });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete media' });
    } finally {
      setDeletingId(null);
    }
  };

  const copyToClipboard = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const filteredMedia = mediaList.filter((m) =>
    m.filename.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#172033] tracking-tight">Media & Asset Library</h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Store product photography, lookbooks, and import directly from Google Drive.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Hidden File Input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-4 py-2.5 rounded-[14px] bg-[#172033] hover:bg-black text-white font-black text-xs flex items-center gap-2 shadow-sm transition-colors disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Direct Upload'}</span>
          </button>

          <button
            onClick={() => {
              setDriveError(null);
              setDriveModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-[14px] bg-[#38BDF8] hover:bg-[#0ea5e9] text-white font-black text-xs flex items-center gap-2 shadow-sm transition-colors"
          >
            <CloudDownload className="w-4 h-4" />
            <span>Google Drive Import</span>
          </button>
        </div>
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
            <AlertCircle className="w-4 h-4 shrink-0" />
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

      {/* Search Toolbar */}
      <div className="p-4 bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search media files by name..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#FF8A32] transition-colors"
          />
        </div>
      </div>

      {/* Media Grid */}
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm p-6">
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="w-7 h-7 border-4 border-[#FF8A32] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredMedia.length === 0 ? (
          <div className="p-12 text-center">
            <ImageIcon className="w-12 h-12 text-[#94A3B8] mx-auto mb-3" />
            <p className="text-sm font-bold text-[#172033]">No media assets found</p>
            <p className="text-xs text-[#64748B] mt-1">
              Upload local lookbook shots or import streetwear graphics using the Google Drive importer.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filteredMedia.map((m) => (
              <div
                key={m.id}
                className="group relative rounded-[16px] border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden flex flex-col hover:border-[#FF8A32] transition-colors"
              >
                {/* Thumbnail */}
                <div className="aspect-square bg-slate-100 overflow-hidden relative">
                  <img
                    src={m.url}
                    alt={m.filename}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  {m.source === 'google_drive' && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-[6px] bg-[#172033]/80 backdrop-blur-xs text-white text-[9px] font-black uppercase tracking-wider">
                      Drive
                    </span>
                  )}
                </div>

                {/* Metadata */}
                <div className="p-3 flex-1 flex flex-col justify-between text-xs">
                  <div>
                    <p className="font-bold text-[#172033] truncate" title={m.filename}>
                      {m.filename}
                    </p>
                    <p className="text-[10px] text-[#94A3B8] mt-0.5">
                      {((m.sizeBytes || 0) / 1024).toFixed(1)} KB
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-1 mt-3 pt-2 border-t border-[#E2E8F0]">
                    <button
                      onClick={() => copyToClipboard(m.url, m.id)}
                      className="px-2.5 py-1 rounded-[8px] bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#172033] font-bold text-[10px] flex items-center gap-1 transition-colors"
                      title="Copy URL"
                    >
                      {copiedId === m.id ? (
                        <>
                          <Check className="w-3 h-3 text-[#16A34A]" />
                          <span className="text-[#16A34A]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-[#64748B]" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    {confirmDeleteId === m.id ? (
                      <div className="inline-flex items-center gap-1 bg-[#FEE2E2] p-0.5 rounded-[6px] border border-[#FECACA]">
                        <button
                          type="button"
                          disabled={deletingId === m.id}
                          onClick={() => handleDelete(m)}
                          className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white font-black text-[9px]"
                        >
                          {deletingId === m.id ? '...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1 py-0.5 text-[#64748B] font-bold text-[9px]"
                        >
                          X
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(m.id)}
                        className="p-1.5 rounded-[8px] text-[#EF4444] hover:bg-[#FEE2E2] transition-colors"
                        title="Delete Asset"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Google Drive Import Modal */}
      {driveModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center gap-2">
              <CloudDownload className="w-5 h-5 text-[#38BDF8]" />
              <h2 className="text-lg font-black text-[#172033]">Import from Google Drive</h2>
            </div>
            <p className="text-xs text-[#64748B]">
              Enter a publicly viewable or shared Google Drive file link. The system downloads the stream, validates mime types, and saves it into local store storage.
            </p>

            {driveError && (
              <div className="p-3 rounded-[12px] bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {driveError}
              </div>
            )}

            <form onSubmit={handleDriveImport} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#475569] mb-1">
                  Google Drive File URL or ID
                </label>
                <input
                  type="text"
                  required
                  value={driveUrl}
                  onChange={(e) => setDriveUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/1gK0l8VwLjvL3FGpcfpca8VmdaooQ8bia/view?usp=drivesdk"
                  className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] font-mono text-[11px] bg-[#F8FAFC] focus:bg-white focus:border-[#FF8A32]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#475569] mb-1">
                  Custom File Name (Optional)
                </label>
                <input
                  type="text"
                  value={driveFileName}
                  onChange={(e) => setDriveFileName(e.target.value)}
                  placeholder="e.g. anime_tee_black.jpg"
                  className="w-full px-3 py-2 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setDriveModalOpen(false)}
                  className="px-4 py-2 rounded-[14px] border border-[#E2E8F0] text-[#64748B] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={importingDrive}
                  className="px-5 py-2 rounded-[14px] bg-[#38BDF8] hover:bg-[#0ea5e9] text-white font-black flex items-center gap-2"
                >
                  <CloudDownload className="w-4 h-4" />
                  {importingDrive ? 'Downloading from Drive...' : 'Download & Import'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
