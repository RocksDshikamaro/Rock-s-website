/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AdminService } from '../../services/adminService';
import { DbProduct, DbCategory, DbProductVariant, DbMediaItem } from '../../server/db/types';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  Image as ImageIcon,
  UploadCloud,
  Check,
  Loader2,
  Star,
  Link as LinkIcon,
  FolderOpen,
  AlertCircle,
  Sparkles,
  Wand2,
  CheckCircle2,
  RefreshCw,
  Layers,
  Palette,
} from 'lucide-react';
import {
  isBase64DataUrl,
  isValidHexColor,
  normalizeColorImagesMap,
  normalizeHexColor,
  productHasBase64Images,
  resolveMostCommonHexForColor,
  sanitizeShortImageUrl,
  suggestColorHex,
  UNKNOWN_COLOR_PLACEHOLDER_HEX,
} from '../../utils/colorUtils';

const MAX_UPLOAD_FILE_BYTES = 500 * 1024; // 500 KB limit

/**
 * Browser-side image resizer & compressor:
 * Resizes image to max 1200px width/height and compresses as JPEG ~0.8 quality.
 * Rejects files that still exceed 500 KB after compression.
 */
async function compressAndValidateImageFile(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1200;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        if (file.size > MAX_UPLOAD_FILE_BYTES) {
          reject(new Error(`Image "${file.name}" exceeds 500 KB and canvas compression is unavailable.`));
          return;
        }
        resolve(file);
        return;
      }

      // Fill white background before drawing JPEG so transparent PNGs don't turn black
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error(`Failed to compress image "${file.name}".`));
            return;
          }
          if (blob.size > MAX_UPLOAD_FILE_BYTES) {
            reject(
              new Error(
                `Compressed image "${file.name}" is ${(blob.size / 1024).toFixed(1)} KB, which exceeds the 500 KB maximum limit. Please use a smaller image or paste a direct URL.`
              )
            );
            return;
          }
          const baseName = file.name.replace(/\.[^/.]+$/, '') || 'product-image';
          const compressedFile = new File([blob], `${baseName}.jpg`, {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          resolve(compressedFile);
        },
        'image/jpeg',
        0.8
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not read image file "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

export const AdminProductEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id && id !== 'new');
  const navigate = useNavigate();

  const [categories, setCategories] = useState<DbCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(isEditing);
  const [productLoaded, setProductLoaded] = useState<boolean>(!isEditing);
  const [loadError, setLoadError] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const syncFormDataWithVariants = React.useCallback(
    (
      nextVariants: DbProductVariant[],
      prevColors?: { name: string; nameBn?: string; hex: string }[],
      prevSizes?: string[]
    ) => {
      const safeVariants = Array.isArray(nextVariants)
        ? nextVariants.map((v) => ({ ...v }))
        : [];
      const active = safeVariants.filter((v) => v && v.active !== false);
      const source = active.length > 0 ? active : safeVariants;

      if (source.length === 0) {
        return {
          variants: [],
          availableSizes: Array.isArray(prevSizes) ? prevSizes : [],
          sizes: Array.isArray(prevSizes) ? prevSizes : [],
          availableColors: Array.isArray(prevColors) ? prevColors : [],
          colors: Array.isArray(prevColors) ? prevColors : [],
          totalStock: 0,
        };
      }

      const seenSizes = new Set<string>();
      const derivedSizes: string[] = [];
      for (const v of source) {
        const sz = (v.size || '').trim();
        if (sz && !seenSizes.has(sz)) {
          seenSizes.add(sz);
          derivedSizes.push(sz);
        }
      }

      // Group variants by color name to unify hex codes across all rows of the same color
      const colorHexesMap = new Map<string, (string | undefined)[]>();
      for (const v of safeVariants) {
        const colName = (v.color || '').trim() || 'Standard';
        const key = colName.toLowerCase();
        const rawHex = (v.colorHex || '').trim() || undefined;
        if (!colorHexesMap.has(key)) {
          colorHexesMap.set(key, [rawHex]);
        } else {
          colorHexesMap.get(key)!.push(rawHex);
        }
      }

      const seenColors = new Set<string>();
      const derivedColors: { name: string; nameBn?: string; hex: string }[] = [];
      const unifiedHexByKey = new Map<string, string>();

      for (const v of source) {
        const colName = (v.color || '').trim() || 'Standard';
        const key = colName.toLowerCase();
        if (!seenColors.has(key)) {
          seenColors.add(key);
          const existingMatch = Array.isArray(prevColors)
            ? prevColors.find((ec) => ec?.name?.toLowerCase() === key)
            : undefined;
          const resolved = resolveMostCommonHexForColor(
            colName,
            colorHexesMap.get(key) || [v.colorHex],
            existingMatch?.hex
          );
          unifiedHexByKey.set(key, resolved.hex);
          derivedColors.push({
            name: colName,
            ...(existingMatch?.nameBn ? { nameBn: existingMatch.nameBn } : {}),
            hex: resolved.hex,
          });
        }
      }

      // Ensure every variant row of a color has the unified hex
      const synchronizedVariants = safeVariants.map((v) => {
        const colName = (v.color || '').trim() || 'Standard';
        const key = colName.toLowerCase();
        const unified = unifiedHexByKey.get(key);
        return unified ? { ...v, color: colName, colorHex: unified } : v;
      });

      const totalStock = source.reduce((acc, v) => acc + (Number(v.stock) || 0), 0);

      return {
        variants: synchronizedVariants,
        availableSizes: derivedSizes,
        sizes: derivedSizes,
        availableColors: derivedColors,
        colors: derivedColors,
        totalStock,
      };
    },
    []
  );

  // Form State
  const [formData, setFormData] = useState<Partial<DbProduct>>(() =>
    isEditing
      ? {
          name: '',
          nameBn: '',
          slug: '',
          brand: "ROCK'S",
          sku: '',
          categoryId: '',
          categoryName: '',
          shortDescription: '',
          description: '',
          descriptionBn: '',
          basePrice: 0,
          compareAtPrice: 0,
          costPrice: 0,
          advanceAmount: 0,
          currency: 'BDT',
          status: 'active',
          featured: false,
          bestseller: false,
          newArrival: false,
          totalStock: 0,
          lowStockThreshold: 5,
          fabric: '',
          gsm: 240,
          fitType: 'Drop Shoulder',
          tags: [],
          seoTitle: '',
          seoDescription: '',
          images: [],
          colorImages: {},
          thumbnail: '',
          availableSizes: [],
          availableColors: [],
          variants: [],
        }
      : {
          name: '',
          nameBn: '',
          slug: '',
          brand: "ROCK'S",
          sku: '',
          categoryId: '',
          shortDescription: '',
          description: '',
          descriptionBn: '',
          basePrice: 1200,
          compareAtPrice: 1500,
          costPrice: 550,
          advanceAmount: 0,
          currency: 'BDT',
          status: 'active',
          featured: false,
          bestseller: false,
          newArrival: true,
          totalStock: 30,
          lowStockThreshold: 5,
          fabric: '100% Combed Compact Cotton',
          gsm: 240,
          fitType: 'Drop Shoulder',
          tags: ['drop-shoulder', 'heavyweight'],
          seoTitle: '',
          seoDescription: '',
          images: [
            {
              id: 'img-1',
              url: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800&auto=format&fit=crop&q=80',
              alt: 'Front View',
              isPrimary: true,
            },
          ],
          colorImages: {},
          variants: [
            { variantId: 'v-1', productId: '', size: 'M', color: 'Onyx Black', colorHex: '#111827', sku: '', stock: 15, reservedQuantity: 0, active: true },
            { variantId: 'v-2', productId: '', size: 'L', color: 'Onyx Black', colorHex: '#111827', sku: '', stock: 15, reservedQuantity: 0, active: true },
          ],
        }
  );

  const [tagInput, setTagInput] = useState(isEditing ? '' : 'drop-shoulder, heavyweight');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [imageSourceTab, setImageSourceTab] = useState<'upload' | 'library' | 'url'>('upload');
  const [mediaLibrary, setMediaLibrary] = useState<DbMediaItem[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Per-color swatch & per-color image manager state
  const [newColorNameInput, setNewColorNameInput] = useState('');
  const [newColorHexInput, setNewColorHexInput] = useState('#111827');
  const [colorUrlInputs, setColorUrlInputs] = useState<Record<string, string>>({});
  const [colorUploadBusy, setColorUploadBusy] = useState<Record<string, boolean>>({});
  const [colorImageError, setColorImageError] = useState<string | null>(null);

  // AI Product Auto-Filler State
  const [aiInputMode, setAiInputMode] = useState<'upload' | 'drive'>('upload');
  const [aiDriveUrl, setAiDriveUrl] = useState('');
  const [aiUploadedFile, setAiUploadedFile] = useState<File | null>(null);
  const [aiImagePreview, setAiImagePreview] = useState<string | null>(null);
  const [aiNotes, setAiNotes] = useState('');
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccessMsg, setAiSuccessMsg] = useState<string | null>(null);
  const [aiLastAnalysis, setAiLastAnalysis] = useState<any | null>(null);
  const aiFileInputRef = React.useRef<HTMLInputElement>(null);

  const handleAiFileSelect = (file: File) => {
    setAiUploadedFile(file);
    setAiError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setAiImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRunAiAnalysis = async () => {
    setAiError(null);
    setAiSuccessMsg(null);

    let imageBase64: string | undefined;
    let mimeType: string | undefined;
    let imageUrl: string | undefined;

    if (aiInputMode === 'upload') {
      if (!aiUploadedFile) {
        setAiError('অনুগ্রহ করে ডিভাইসের ফাইল থেকে একটি প্রোডাক্টের ছবি নির্বাচন করুন।');
        return;
      }
      try {
        const base64Str = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(aiUploadedFile);
        });
        imageBase64 = base64Str;
        mimeType = aiUploadedFile.type;
      } catch (err) {
        setAiError('ছবি রিড করতে ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
        return;
      }
    } else {
      if (!aiDriveUrl.trim()) {
        setAiError('অনুগ্রহ করে একটি গুগল ড্রাইভ লিংক অথবা সরাসরি ইমেজের URL দিন।');
        return;
      }
      imageUrl = aiDriveUrl.trim();
    }

    setAiAnalyzing(true);
    try {
      let finalResolvedUrl = imageUrl;
      if (aiUploadedFile) {
        try {
          const uploadRes = await AdminService.uploadMedia(aiUploadedFile);
          if (uploadRes && uploadRes.url) {
            finalResolvedUrl = uploadRes.url;
          }
        } catch (uploadErr) {
          setUploadError('Upload unavailable, paste an image URL');
          setAiError('Upload unavailable, paste an image URL');
        }
      }

      const analysis = await AdminService.analyzeProductWithAi({
        imageUrl,
        imageBase64,
        mimeType,
        notes: aiNotes.trim() || undefined,
      });

      setAiLastAnalysis(analysis);
      // Never store base64 (aiImagePreview) in product documents; only store short URLs
      const candidateUrl = finalResolvedUrl || analysis.resolvedImageUrl || '';
      const chosenImageUrl = sanitizeShortImageUrl(candidateUrl) || '';

      // Prepare images array
      const newImages = [...(formData.images || [])];
      if (chosenImageUrl) {
        const alreadyExists = newImages.some((img) => img.url === chosenImageUrl);
        if (!alreadyExists) {
          newImages.unshift({
            id: `img-ai-${Date.now()}`,
            url: chosenImageUrl,
            alt: analysis.name || 'Streetwear Fit',
            isPrimary: true,
          });
          newImages.forEach((img, idx) => {
            img.isPrimary = idx === 0;
          });
        }
      }

      // Prepare variants matrix
      const generatedSizes = analysis.sizes || ['M', 'L', 'XL', 'XXL'];
      const generatedColors = analysis.colors || [{ name: 'Onyx Black', hex: '#111827' }];
      const autoVariants: DbProductVariant[] = [];
      const baseSku = formData.sku || `RCK-${Date.now().toString().slice(-6)}`;

      generatedSizes.forEach((sz: string) => {
        generatedColors.forEach((col: any) => {
          autoVariants.push({
            variantId: `v-${Date.now()}-${sz.toLowerCase()}-${col.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
            productId: formData.id || '',
            size: sz,
            color: col.name,
            colorHex: col.hex,
            sku: `${baseSku}-${sz}-${col.name.slice(0, 3).toUpperCase()}`,
            stock: 15,
            reservedQuantity: 0,
            active: true,
          });
        });
      });

      // Pre-fill form fields and automatically rebuild availableSizes / availableColors from variants
      setFormData((prev) => {
        const finalVariants = autoVariants.length > 0 ? autoVariants : prev.variants || [];
        const synced = syncFormDataWithVariants(
          finalVariants,
          prev.availableColors,
          prev.availableSizes
        );
        return {
          ...prev,
          name: analysis.name || prev.name,
          nameBn: analysis.nameBn || prev.nameBn,
          slug: analysis.slug || prev.slug,
          sku: baseSku,
          categoryId: analysis.categoryId || prev.categoryId,
          shortDescription: analysis.shortDescription || prev.shortDescription,
          description: analysis.description || prev.description,
          descriptionBn: analysis.descriptionBn || prev.descriptionBn,
          basePrice: analysis.basePrice || prev.basePrice,
          compareAtPrice: analysis.compareAtPrice || prev.compareAtPrice,
          costPrice: analysis.costPrice || prev.costPrice,
          fabric: analysis.fabric || prev.fabric,
          gsm: analysis.gsm || prev.gsm,
          fitType: analysis.fitType || prev.fitType,
          tags: analysis.tags || prev.tags,
          images: newImages,
          thumbnail: chosenImageUrl || prev.thumbnail,
          ...synced,
          seoTitle: analysis.seoTitle || prev.seoTitle,
          seoDescription: analysis.seoDescription || prev.seoDescription,
        };
      });

      if (analysis.tags && analysis.tags.length > 0) {
        setTagInput(analysis.tags.join(', '));
      }

      setAiSuccessMsg(
        '✨ AI দিয়ে প্রোডাক্টের সমস্ত বিবরণ, ক্যাটাগরি, সাইজ, কালার ও মূল্য স্বয়ংক্রিয়ভাবে পূরণ করা হয়েছে! আপনি চাইলে নিচে প্রতিটি ফিল্ড এডিট করতে পারবেন।'
      );
    } catch (err: any) {
      setAiError(err.message || 'AI এনালাইসিসে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setAiAnalyzing(false);
    }
  };

  const loadProductForEdit = React.useCallback(async () => {
    if (!isEditing || !id) return;
    setLoading(true);
    setLoadError('');
    setError('');
    setProductLoaded(false);

    try {
      let found: DbProduct | undefined;
      try {
        found = await AdminService.getProductById(id);
      } catch (directErr: any) {
        // Fallback: search admin products list if direct endpoint had a transient issue
        const res = await AdminService.getProducts({ search: id });
        found = Array.isArray(res?.products)
          ? res.products.find((p: any) => p.id === id)
          : undefined;
        if (!found) {
          throw directErr;
        }
      }

      if (!found) {
        throw new Error(`Product "${id}" was not found.`);
      }

      const images = Array.isArray(found.images) ? found.images : [];
      const variants = Array.isArray(found.variants) ? found.variants : [];
      const tags = Array.isArray(found.tags) ? found.tags : [];
      const rawSizes = Array.isArray(found.availableSizes)
        ? found.availableSizes
        : Array.isArray((found as any).sizes)
        ? (found as any).sizes
        : [];
      const rawColors = Array.isArray(found.availableColors)
        ? found.availableColors
        : Array.isArray((found as any).colors)
        ? (found as any).colors
        : [];

      const synced =
        variants.length > 0
          ? syncFormDataWithVariants(variants, rawColors, rawSizes)
          : {
              variants: [],
              availableSizes: rawSizes,
              sizes: rawSizes,
              availableColors: rawColors,
              colors: rawColors,
              totalStock: typeof found.totalStock === 'number' ? found.totalStock : 0,
            };

      setFormData({
        ...found,
        id: found.id,
        name: found.name || '',
        nameBn: found.nameBn || '',
        slug: found.slug || '',
        brand: found.brand || "ROCK'S",
        sku: found.sku || '',
        categoryId: found.categoryId || '',
        categoryName: found.categoryName || '',
        shortDescription: found.shortDescription || '',
        description: found.description || '',
        descriptionBn: found.descriptionBn || '',
        basePrice: typeof found.basePrice === 'number' ? found.basePrice : Number(found.basePrice) || 0,
        compareAtPrice:
          found.compareAtPrice !== undefined && found.compareAtPrice !== null
            ? Number(found.compareAtPrice)
            : 0,
        costPrice:
          found.costPrice !== undefined && found.costPrice !== null
            ? Number(found.costPrice)
            : 0,
        advanceAmount:
          typeof found.advanceAmount === 'number'
            ? found.advanceAmount
            : Number(found.advanceAmount) || 0,
        currency: 'BDT',
        status: found.status || 'active',
        featured: Boolean(found.featured),
        bestseller: Boolean(found.bestseller),
        newArrival: Boolean(found.newArrival),
        lowStockThreshold:
          typeof found.lowStockThreshold === 'number' ? found.lowStockThreshold : 5,
        fabric: found.fabric || '',
        gsm: found.gsm !== undefined && found.gsm !== null ? Number(found.gsm) : 240,
        fitType: found.fitType || 'Drop Shoulder',
        tags,
        seoTitle: found.seoTitle || '',
        seoDescription: found.seoDescription || '',
        images,
        colorImages: normalizeColorImagesMap(
          found.colorImages,
          images,
          synced.availableColors.map((c: any) => c.name)
        ),
        thumbnail: found.thumbnail || images[0]?.url || '',
        ...synced,
      });
      setTagInput(tags.join(', '));
      setProductLoaded(true);
    } catch (err: any) {
      const msg = err?.message || 'Failed to load product details from server.';
      setLoadError(msg);
      setError(msg);
      setProductLoaded(false);
    } finally {
      setLoading(false);
    }
  }, [id, isEditing]);

  useEffect(() => {
    AdminService.getCategories()
      .then((cats) => {
        const safeCats = Array.isArray(cats) ? cats : [];
        setCategories(safeCats);
        if (!isEditing && safeCats.length > 0) {
          setFormData((prev) => ({ ...prev, categoryId: prev.categoryId || safeCats[0].id }));
        }
      })
      .catch((err) => {
        console.error('Failed to load categories:', err);
      });

    if (isEditing && id) {
      loadProductForEdit();
    }
  }, [id, isEditing, loadProductForEdit]);

  const isSaveDisabled = saving || loading || (isEditing && (!productLoaded || Boolean(loadError)));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing && (!productLoaded || loadError)) {
      setError(
        loadError ||
          'Cannot save: product failed to load from the server. Please retry loading first so existing data is not overwritten.'
      );
      return;
    }
    if (!formData.name?.trim()) {
      setError('Product name is required.');
      return;
    }
    if (!formData.categoryId) {
      setError('Please select a category.');
      return;
    }
    if (productHasBase64Images(formData)) {
      setError(
        'Base64 (data:) images are not allowed in new saves. Please replace any legacy base64 image in Section 6 with a short image URL before saving.'
      );
      return;
    }

    setSaving(true);
    setError('');

    try {
      const tagsArray = tagInput.split(',').map((t) => t.trim()).filter(Boolean);
      let safeSlug = (formData.slug || '').trim();
      if (!safeSlug) {
        safeSlug = (formData.name || '')
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-')
          .replace(/(^-|-$)/g, '');
      }
      if (!safeSlug) {
        safeSlug = `product-${Date.now().toString(36)}`;
      }
      const variants = Array.isArray(formData.variants) ? formData.variants : [];
      const images = Array.isArray(formData.images) ? formData.images : [];
      const synced =
        variants.length > 0
          ? syncFormDataWithVariants(variants, formData.availableColors, formData.availableSizes)
          : {
              variants: [],
              availableSizes: Array.isArray(formData.availableSizes) ? formData.availableSizes : [],
              sizes: Array.isArray(formData.availableSizes) ? formData.availableSizes : [],
              availableColors: Array.isArray(formData.availableColors) ? formData.availableColors : [],
              colors: Array.isArray(formData.availableColors) ? formData.availableColors : [],
              totalStock: typeof formData.totalStock === 'number' ? formData.totalStock : 0,
            };

      const cleanColorImages = normalizeColorImagesMap(
        formData.colorImages,
        images,
        synced.availableColors.map((c: any) => c.name)
      );

      const payload: Partial<DbProduct> & Record<string, any> = {
        ...formData,
        advanceAmount: Math.max(0, Number(formData.advanceAmount || 0)),
        slug: safeSlug,
        tags: tagsArray,
        images,
        colorImages: cleanColorImages,
        ...synced,
        thumbnail: sanitizeShortImageUrl(formData.thumbnail) || images[0]?.url || '',
      };

      if (isEditing && id) {
        await AdminService.updateProduct(id, payload);
      } else {
        await AdminService.createProduct(payload);
      }

      navigate('/admin/products');
    } catch (err: any) {
      setError(err.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const handleAddVariant = () => {
    const defaultCol = formData.availableColors?.[0]?.name || 'Onyx Black';
    const defaultHex =
      formData.availableColors?.[0]?.hex || suggestColorHex(defaultCol) || '#111827';
    const newVariant: DbProductVariant = {
      variantId: `v-${Date.now()}`,
      productId: formData.id || '',
      size: 'XL',
      color: defaultCol,
      colorHex: defaultHex,
      sku: `${formData.sku || 'RCK'}-XL`,
      stock: 10,
      reservedQuantity: 0,
      active: true,
    };
    setFormData((prev) => {
      const nextVariants = [...(prev.variants || []), newVariant];
      return {
        ...prev,
        ...syncFormDataWithVariants(nextVariants, prev.availableColors, prev.availableSizes),
      };
    });
  };

  const handleRemoveVariant = (index: number) => {
    setFormData((prev) => {
      const nextVariants = (prev.variants || []).filter((_, i) => i !== index);
      return {
        ...prev,
        ...syncFormDataWithVariants(nextVariants, prev.availableColors, prev.availableSizes),
      };
    });
  };

  const handleVariantChange = (index: number, field: keyof DbProductVariant, value: any) => {
    setFormData((prev) => {
      const nextVariants = [...(prev.variants || [])];
      if (!nextVariants[index]) return prev;

      if (field === 'color') {
        const newColName = String(value);
        const cleanCol = newColName.trim();
        // Check if another variant already uses this color; if so, adopt its hex.
        // Otherwise, if the color name matches a known color, suggest its hex automatically.
        const existingSameColor = nextVariants.find(
          (v, idx2) => idx2 !== index && v.color.trim().toLowerCase() === cleanCol.toLowerCase()
        );
        const suggested = suggestColorHex(cleanCol);
        const nextHex =
          existingSameColor?.colorHex ||
          suggested ||
          (nextVariants[index].colorHex && nextVariants[index].colorHex !== '#111827'
            ? nextVariants[index].colorHex
            : UNKNOWN_COLOR_PLACEHOLDER_HEX);

        nextVariants[index] = {
          ...nextVariants[index],
          color: newColName,
          colorHex: nextHex,
        };
      } else if (field === 'colorHex') {
        const newHex = String(value);
        const targetColorKey = (nextVariants[index].color || 'Standard').trim().toLowerCase();
        // Apply this hex to ALL variant rows of the same color so rows can never disagree
        for (let i = 0; i < nextVariants.length; i++) {
          if ((nextVariants[i].color || 'Standard').trim().toLowerCase() === targetColorKey) {
            nextVariants[i] = {
              ...nextVariants[i],
              colorHex: newHex,
            };
          }
        }
      } else {
        nextVariants[index] = {
          ...nextVariants[index],
          [field]: value,
        };
      }

      return {
        ...prev,
        ...syncFormDataWithVariants(nextVariants, prev.availableColors, prev.availableSizes),
      };
    });
  };

  // Rename an entire color across all variant rows and migrate its per-color images
  const handleRenameColorGroup = (oldColorName: string, newColorNameRaw: string) => {
    const newColorName = newColorNameRaw;
    const oldKey = oldColorName.trim().toLowerCase();
    const suggested = suggestColorHex(newColorName.trim());

    setFormData((prev) => {
      const nextVariants = (prev.variants || []).map((v) => {
        if ((v.color || 'Standard').trim().toLowerCase() === oldKey) {
          return {
            ...v,
            color: newColorName,
            colorHex: suggested || v.colorHex,
          };
        }
        return v;
      });

      const nextColorImages: Record<string, string[]> = { ...(prev.colorImages || {}) };
      const existingImgKey = Object.keys(nextColorImages).find(
        (k) => k.toLowerCase() === oldKey
      );
      if (existingImgKey && newColorName.trim() && existingImgKey !== newColorName.trim()) {
        nextColorImages[newColorName.trim()] = nextColorImages[existingImgKey];
        delete nextColorImages[existingImgKey];
      }

      const prevColorsUpdated = (prev.availableColors || []).map((c) =>
        c.name.trim().toLowerCase() === oldKey
          ? { ...c, name: newColorName, hex: suggested || c.hex }
          : c
      );

      return {
        ...prev,
        colorImages: nextColorImages,
        ...syncFormDataWithVariants(nextVariants, prevColorsUpdated, prev.availableSizes),
      };
    });
  };

  // Change hex for an entire color group and sync to all variant rows of that color
  const handleChangeColorGroupHex = (colorName: string, newHex: string) => {
    const targetKey = colorName.trim().toLowerCase();
    setFormData((prev) => {
      const nextVariants = (prev.variants || []).map((v) =>
        (v.color || 'Standard').trim().toLowerCase() === targetKey
          ? { ...v, colorHex: newHex }
          : v
      );
      const prevColorsUpdated = (prev.availableColors || []).map((c) =>
        c.name.trim().toLowerCase() === targetKey ? { ...c, hex: newHex } : c
      );
      return {
        ...prev,
        ...syncFormDataWithVariants(nextVariants, prevColorsUpdated, prev.availableSizes),
      };
    });
  };

  // Add a new color group with variants for all existing sizes (or M, L, XL)
  const handleAddColorGroup = () => {
    const cleanName = newColorNameInput.trim();
    if (!cleanName) return;
    const suggested = suggestColorHex(cleanName);
    const chosenHex =
      isValidHexColor(newColorHexInput) &&
      !(newColorHexInput === '#111827' && suggested && suggested !== '#111827')
        ? normalizeHexColor(newColorHexInput)
        : suggested || UNKNOWN_COLOR_PLACEHOLDER_HEX;

    setFormData((prev) => {
      const existingSizes =
        Array.isArray(prev.availableSizes) && prev.availableSizes.length > 0
          ? prev.availableSizes
          : ['M', 'L', 'XL'];
      const baseSku = prev.sku || 'RCK';
      const newRows: DbProductVariant[] = existingSizes.map((sz, idx) => ({
        variantId: `v-${Date.now()}-${idx}-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        productId: prev.id || '',
        size: sz,
        color: cleanName,
        colorHex: chosenHex,
        sku: `${baseSku}-${sz}-${cleanName.slice(0, 3).toUpperCase()}`,
        stock: 15,
        reservedQuantity: 0,
        active: true,
      }));
      const nextVariants = [...(prev.variants || []), ...newRows];
      return {
        ...prev,
        ...syncFormDataWithVariants(nextVariants, prev.availableColors, prev.availableSizes),
      };
    });
    setNewColorNameInput('');
    setNewColorHexInput('#111827');
  };

  // Per-color image URL management
  const handleAddColorImageUrl = (colorName: string, rawUrl?: string) => {
    setColorImageError(null);
    const inputVal = (rawUrl ?? colorUrlInputs[colorName] ?? '').trim();
    if (!inputVal) return;

    if (inputVal.toLowerCase().startsWith('data:')) {
      setColorImageError('Base64 data URLs are not allowed. Please paste a short direct image URL.');
      return;
    }

    const cleanUrl = sanitizeShortImageUrl(inputVal);
    if (!cleanUrl) {
      setColorImageError('Invalid or overly long URL. Please provide a valid short image URL.');
      return;
    }

    setFormData((prev) => {
      const map = { ...(prev.colorImages || {}) };
      const existingKey =
        Object.keys(map).find((k) => k.toLowerCase() === colorName.toLowerCase()) || colorName;
      const list = Array.isArray(map[existingKey]) ? [...map[existingKey]] : [];
      if (!list.includes(cleanUrl)) {
        list.push(cleanUrl);
      }
      map[existingKey] = list;
      return {
        ...prev,
        colorImages: map,
      };
    });

    setColorUrlInputs((prev) => ({ ...prev, [colorName]: '' }));
  };

  const handleRemoveColorImageUrl = (colorName: string, urlIndex: number) => {
    setFormData((prev) => {
      const map = { ...(prev.colorImages || {}) };
      const existingKey =
        Object.keys(map).find((k) => k.toLowerCase() === colorName.toLowerCase()) || colorName;
      const list = Array.isArray(map[existingKey]) ? [...map[existingKey]] : [];
      list.splice(urlIndex, 1);
      if (list.length === 0) {
        delete map[existingKey];
      } else {
        map[existingKey] = list;
      }
      return {
        ...prev,
        colorImages: map,
      };
    });
  };

  const handleSetPrimaryColorImageUrl = (colorName: string, urlIndex: number) => {
    setFormData((prev) => {
      const map = { ...(prev.colorImages || {}) };
      const existingKey =
        Object.keys(map).find((k) => k.toLowerCase() === colorName.toLowerCase()) || colorName;
      const list = Array.isArray(map[existingKey]) ? [...map[existingKey]] : [];
      if (urlIndex > 0 && urlIndex < list.length) {
        const [chosen] = list.splice(urlIndex, 1);
        list.unshift(chosen);
        map[existingKey] = list;
      }
      return {
        ...prev,
        colorImages: map,
      };
    });
  };

  const handleUploadColorImages = async (colorName: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setColorImageError(null);
    setColorUploadBusy((prev) => ({ ...prev, [colorName]: true }));

    try {
      const compressedFiles: File[] = [];
      for (let i = 0; i < files.length; i++) {
        const compressed = await compressAndValidateImageFile(files[i]);
        compressedFiles.push(compressed);
      }

      for (const file of compressedFiles) {
        const uploaded = await AdminService.uploadMedia(file);
        const cleanUrl = sanitizeShortImageUrl(uploaded?.url);
        if (!cleanUrl) {
          throw new Error(
            'Upload returned an unsupported or non-short URL. Please paste a direct image URL instead.'
          );
        }
        handleAddColorImageUrl(colorName, cleanUrl);
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      setColorImageError(
        msg.includes('500 KB') ? msg : 'Upload unavailable, paste an image URL'
      );
    } finally {
      setColorUploadBusy((prev) => ({ ...prev, [colorName]: false }));
    }
  };

  const loadMediaLibrary = async () => {
    try {
      setLoadingMedia(true);
      const items = await AdminService.getMedia();
      setMediaLibrary(items || []);
    } catch (e: any) {
      console.error('Failed to load media library', e);
    } finally {
      setLoadingMedia(false);
    }
  };

  const handleDirectFileUpload = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    const validFiles: File[] = [];
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif'];

    setUploadingImages(true);
    setUploadError(null);
    setUploadSuccessMsg(null);

    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        if (!allowedTypes.includes(f.type)) {
          setUploadError(`'${f.name}' ফরম্যাট অনুমোদিত নয়। শুধুমাত্র JPEG, PNG, WEBP, GIF বা SVG ছবি আপলোড করুন।`);
          setUploadingImages(false);
          return;
        }
        // Automatically resize to max 1200px, JPEG ~0.8, and reject if > 500 KB
        const compressed = await compressAndValidateImageFile(f);
        validFiles.push(compressed);
      }

      let uploadedItems: DbMediaItem[] = [];
      if (validFiles.length === 1) {
        const single = await AdminService.uploadMedia(validFiles[0]);
        uploadedItems = [single];
      } else {
        uploadedItems = await AdminService.uploadMultipleMedia(validFiles);
      }

      const newImages = uploadedItems
        .map((item, idx) => {
          const cleanUrl = sanitizeShortImageUrl(item?.url);
          if (!cleanUrl) return null;
          return {
            id: `img-${Date.now()}-${idx}`,
            url: cleanUrl,
            alt: formData.name || item.originalName || 'Product Image',
            isPrimary: false,
          };
        })
        .filter(Boolean) as any[];

      setFormData((prev) => {
        const existing = prev.images || [];
        const combined = [...existing, ...newImages];
        if (!combined.some((img) => img.isPrimary) && combined.length > 0) {
          combined[0].isPrimary = true;
        }
        const thumb = prev.thumbnail || (combined[0] ? combined[0].url : '');
        return {
          ...prev,
          images: combined,
          thumbnail: thumb,
        };
      });

      setUploadSuccessMsg(`${newImages.length} টি ছবি সফলভাবে কমপ্রেস (≤1200px, ≤500KB) ও আপলোড করা হয়েছে!`);
      setTimeout(() => setUploadSuccessMsg(null), 4000);
      loadMediaLibrary();
    } catch (err: any) {
      const msg = String(err?.message || '');
      setUploadError(
        msg.includes('500 KB') ? msg : 'Upload unavailable, paste an image URL'
      );
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSetPrimaryImage = (index: number) => {
    setFormData((prev) => {
      const images = [...(prev.images || [])];
      const targetUrl = images[index]?.url;
      const updated = images.map((img, i) => ({
        ...img,
        isPrimary: i === index,
      }));
      return {
        ...prev,
        images: updated,
        thumbnail: targetUrl || prev.thumbnail,
      };
    });
  };

  const handleRemoveImage = (index: number) => {
    setFormData((prev) => {
      const images = (prev.images || []).filter((_, i) => i !== index);
      if (images.length > 0 && !images.some((img) => img.isPrimary)) {
        images[0].isPrimary = true;
      }
      const newThumb = images.find((img) => img.isPrimary)?.url || images[0]?.url || '';
      return {
        ...prev,
        images,
        thumbnail: newThumb,
      };
    });
  };

  const handleAddMediaFromLibrary = (media: DbMediaItem) => {
    const isAlreadyAdded = formData.images?.some((img) => img.url === media.url);
    if (isAlreadyAdded) return;

    const newImg = {
      id: `img-lib-${media.id}`,
      url: media.url,
      alt: formData.name || media.originalName || 'Product Image',
      isPrimary: (formData.images || []).length === 0,
    };

    setFormData((prev) => {
      const existing = prev.images || [];
      const combined = [...existing, newImg];
      if (!combined.some((img) => img.isPrimary) && combined.length > 0) {
        combined[0].isPrimary = true;
      }
      return {
        ...prev,
        images: combined,
        thumbnail: prev.thumbnail || newImg.url,
      };
    });
  };

  const handleAddImage = () => {
    setUploadError(null);
    const raw = newImageUrl.trim();
    if (!raw) return;
    if (raw.toLowerCase().startsWith('data:')) {
      setUploadError('Base64 data URLs are not allowed in product documents. Please paste a short direct image URL.');
      return;
    }
    const cleanUrl = sanitizeShortImageUrl(raw);
    if (!cleanUrl) {
      setUploadError('Invalid image URL. Please paste a valid direct image URL or Google Drive share link.');
      return;
    }
    const newImg = {
      id: `img-${Date.now()}`,
      url: cleanUrl,
      alt: formData.name || 'Product Image',
      isPrimary: (formData.images || []).length === 0,
    };
    setFormData((prev) => {
      const existing = prev.images || [];
      const combined = [...existing, newImg];
      if (!combined.some((img) => img.isPrimary) && combined.length > 0) {
        combined[0].isPrimary = true;
      }
      return {
        ...prev,
        images: combined,
        thumbnail: prev.thumbnail || cleanUrl,
      };
    });
    setNewImageUrl('');
  };

  return (
    <div className="space-y-6 text-left max-w-5xl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#FF8A32] mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Products</span>
          </Link>
          <h1 className="text-2xl font-black text-[#172033] uppercase">
            {isEditing
              ? loading
                ? 'Loading Product...'
                : `Edit: ${formData.name || id}`
              : 'Create New Streetwear Product'}
          </h1>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={handleSave}
          isLoading={saving}
          disabled={isSaveDisabled}
          leftIcon={<Save className="w-4 h-4" />}
        >
          {isEditing ? 'Save Changes' : 'Publish Product'}
        </Button>
      </div>

      {(error || loadError) && (
        <div
          role="alert"
          className="p-4 rounded-[14px] bg-[#FEE2E2] text-xs text-[#DC2626] font-bold border border-[#DC2626]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
            <div>
              <p className="font-black uppercase tracking-wide text-[11px] mb-0.5">
                {loadError ? 'Failed to Load Product' : 'Error'}
              </p>
              <p>{error || loadError}</p>
              {isEditing && (!productLoaded || loadError) && (
                <p className="text-[11px] font-semibold mt-1 text-[#B91C1C]">
                  Save is disabled to protect your existing product from being overwritten with blank fields.
                </p>
              )}
            </div>
          </div>
          {isEditing && loadError && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadProductForEdit}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              className="border-[#DC2626]/40 text-[#DC2626] hover:bg-[#FECACA]/40 shrink-0"
            >
              Retry Loading
            </Button>
          )}
        </div>
      )}

      {loading && isEditing && (
        <div className="p-8 rounded-[18px] bg-white border border-[#E2E8F0] flex items-center justify-center gap-3 text-xs font-bold text-[#64748B]">
          <Loader2 className="w-5 h-5 animate-spin text-[#FF8A32]" />
          <span>Loading product details...</span>
        </div>
      )}

      {/* Warning Banner for Existing Base64 Images (needsImageMigration: true) */}
      {(formData.needsImageMigration || productHasBase64Images(formData)) && (
        <div
          role="alert"
          className="p-4 rounded-[14px] bg-[#FEF3C7] border border-[#F59E0B]/40 text-xs text-[#92400E] flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-[#D97706] mt-0.5" />
          <div className="space-y-1">
            <p className="font-black uppercase tracking-wide text-[11px] text-[#B45309]">
              Legacy Base64 Image Detected (needsImageMigration: true)
            </p>
            <p className="font-medium">
              This product currently has one or more <code>data:image</code> base64 images stored. They are kept as-is and still display on the storefront, but new saves require short image URLs. Replace the flagged base64 image(s) in Section 6 below before saving.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* ==================== AI PRODUCT ASSISTANT ==================== */}
        <div className="bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A] rounded-[22px] p-6 sm:p-7 text-white shadow-xl border border-white/10 relative overflow-hidden">
          {/* Decorative glowing gradient circle */}
          <div className="absolute top-0 right-0 w-72 h-72 bg-[#FF8A32]/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-[#38BDF8]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-5">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF8A32]/20 border border-[#FF8A32]/40 text-[#FF8A32] text-xs font-black uppercase tracking-wider mb-2">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                  <span>Gemini 3.8 Flash • AI Auto-Filler</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
                  <span>AI দিয়ে প্রোডাক্ট এনালাইজ ও বিবরণ তৈরি</span>
                </h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  প্রোডাক্টের ছবি আপলোড করুন অথবা গুগল ড্রাইভ লিংক দিন — AI স্বয়ংক্রিয়ভাবে নাম, বাংলা টাইটেল, ক্যাটাগরি, ফেব্রিক, GSM, কালার ও ডেসক্রিপশন পূরণ করবে।
                </p>
              </div>

              {aiLastAnalysis && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#34D399] font-bold bg-[#065F46]/50 border border-[#059669] px-3 py-1 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>AI Analysis Applied</span>
                  </span>
                </div>
              )}
            </div>

            {/* Input Mode Selector */}
            <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl w-fit border border-white/10 text-xs font-bold">
              <button
                type="button"
                onClick={() => setAiInputMode('upload')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all ${
                  aiInputMode === 'upload'
                    ? 'bg-[#FF8A32] text-white shadow-sm'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <UploadCloud className="w-4 h-4" />
                <span>সরাসরি ছবি আপলোড (Upload File)</span>
              </button>

              <button
                type="button"
                onClick={() => setAiInputMode('drive')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all ${
                  aiInputMode === 'drive'
                    ? 'bg-[#FF8A32] text-white shadow-sm'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <LinkIcon className="w-4 h-4" />
                <span>গুগল ড্রাইভ বা ইমেজ লিংক (Drive URL)</span>
              </button>
            </div>

            {/* Input Panels */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-8 space-y-4">
                {aiInputMode === 'upload' ? (
                  <div>
                    <input
                      ref={aiFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleAiFileSelect(file);
                      }}
                    />

                    <div
                      onClick={() => aiFileInputRef.current?.click()}
                      className={`p-6 rounded-[16px] border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-3 ${
                        aiUploadedFile
                          ? 'border-[#38BDF8] bg-[#0284C7]/10'
                          : 'border-white/20 hover:border-[#FF8A32] bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-[#FF8A32]">
                        <UploadCloud className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">
                          {aiUploadedFile ? aiUploadedFile.name : 'কম্পিউটার বা মোবাইল থেকে ছবি সিলেক্ট করুন'}
                        </p>
                        <p className="text-xs text-[#94A3B8] mt-0.5">
                          {aiUploadedFile
                            ? `${(aiUploadedFile.size / 1024).toFixed(1)} KB • ক্লিক করে অন্য ছবি বাছাই করুন`
                            : 'PNG, JPG, WEBP ফরম্যাট সমর্থিত (সর্বোচ্চ ১০MB)'}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#E2E8F0] block">
                      Google Drive লিংক অথবা সরাসরি ইমেজের URL দিন:
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94A3B8]">
                        <LinkIcon className="w-4 h-4" />
                      </div>
                      <input
                        type="url"
                        value={aiDriveUrl}
                        onChange={(e) => {
                          setAiDriveUrl(e.target.value);
                          setAiError(null);
                        }}
                        placeholder="https://drive.google.com/file/d/1aBcD.../view?usp=sharing"
                        className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-[14px] text-xs font-mono text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[#FF8A32] focus:border-transparent"
                      />
                    </div>
                    <p className="text-[11px] text-[#94A3B8]">
                      টিপস: গুগল ড্রাইভে ছবির লিংকের শেয়ার সেটিংয়ে "Anyone with the link can view" থাকতে হবে।
                    </p>
                  </div>
                )}

                {/* Optional context notes */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E2E8F0] block">
                    অতিরিক্ত নির্দেশনা / নোট (ঐচ্ছিক):
                  </label>
                  <input
                    type="text"
                    value={aiNotes}
                    onChange={(e) => setAiNotes(e.target.value)}
                    placeholder="যেমন: অ্যাসিড ওয়াশ ওভারসাইজড অ্যানিমে ড্রপ, ২৪০ জিএসএম ড্রপ শোল্ডার কটন"
                    className="w-full px-4 py-2.5 bg-white/10 border border-white/20 rounded-[12px] text-xs text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[#FF8A32]"
                  />
                </div>
              </div>

              {/* Preview thumbnail */}
              <div className="lg:col-span-4 flex flex-col justify-center items-center p-3 rounded-[16px] bg-black/30 border border-white/10">
                {aiImagePreview || aiDriveUrl ? (
                  <div className="space-y-2 w-full text-center">
                    <span className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider block">
                      প্রোডাক্ট ছবি প্রিভিউ
                    </span>
                    <div className="w-full aspect-[4/5] rounded-[12px] overflow-hidden bg-black/40 border border-white/10 relative group">
                      <img
                        src={
                          aiImagePreview ||
                          (aiDriveUrl.includes('/file/d/')
                            ? `https://lh3.googleusercontent.com/d/${aiDriveUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1]}`
                            : aiDriveUrl)
                        }
                        alt="Product Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as any).src =
                            'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800';
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-[#64748B] space-y-2">
                    <ImageIcon className="w-8 h-8 mx-auto opacity-50" />
                    <p className="text-xs">ছবি আপলোড বা লিংক দিলে এখানে প্রিভিউ দেখাবে</p>
                  </div>
                )}
              </div>
            </div>

            {/* Error & Success Messages */}
            {aiError && (
              <div className="p-3.5 rounded-[12px] bg-[#DC2626]/20 border border-[#DC2626]/40 text-xs text-[#FCA5A5] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{aiError}</span>
              </div>
            )}

            {aiSuccessMsg && (
              <div className="p-4 rounded-[14px] bg-[#059669]/20 border border-[#10B981]/40 text-xs text-[#6EE7B7] space-y-2">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
                  <span>{aiSuccessMsg}</span>
                </div>
                {aiLastAnalysis && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10 text-[11px] text-white">
                    <div className="bg-white/5 p-2 rounded-lg">
                      <span className="text-[#94A3B8] block">শনাক্ত ক্যাটাগরি:</span>
                      <strong className="text-[#38BDF8]">{aiLastAnalysis.categoryName}</strong>
                    </div>
                    <div className="bg-white/5 p-2 rounded-lg">
                      <span className="text-[#94A3B8] block">ফেব্রিক ও জিএসএম:</span>
                      <strong className="text-white">{aiLastAnalysis.fabric} ({aiLastAnalysis.gsm} GSM)</strong>
                    </div>
                    <div className="bg-white/5 p-2 rounded-lg">
                      <span className="text-[#94A3B8] block">প্রস্তাবিত মূল্য:</span>
                      <strong className="text-[#FF8A32]">৳{aiLastAnalysis.basePrice}</strong>
                    </div>
                    <div className="bg-white/5 p-2 rounded-lg">
                      <span className="text-[#94A3B8] block">কালার:</span>
                      <strong className="text-white">{aiLastAnalysis.colors?.map((c: any) => c.name).join(', ')}</strong>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* AI Action Button */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/10">
              <p className="text-xs text-[#94A3B8]">
                💡 এআই বাটনে চাপ দিলে নিচের সকল ফর্মের ডেটা অটো-ফিল হয়ে যাবে। পরবর্তীতে আপনি যেকোনো ফিল্ড এডিট করতে পারবেন।
              </p>

              <Button
                type="button"
                variant="primary"
                size="lg"
                disabled={aiAnalyzing || (aiInputMode === 'upload' && !aiUploadedFile) || (aiInputMode === 'drive' && !aiDriveUrl.trim())}
                onClick={handleRunAiAnalysis}
                isLoading={aiAnalyzing}
                className="w-full sm:w-auto font-black px-6 bg-gradient-to-r from-[#FF8A32] to-[#FF7014] hover:from-[#F47720] hover:to-[#E96512] shadow-lg shadow-[#FF8A32]/25"
                leftIcon={<Wand2 className="w-4 h-4 animate-spin-slow" />}
              >
                {aiAnalyzing ? 'AI প্রোডাক্ট এনালাইজ করছে...' : '✨ AI দিয়ে প্রোডাক্ট এনালাইজ করুন'}
              </Button>
            </div>
          </div>
        </div>

        {/* Section 1: Basic Information */}
        <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-4">
          <h3 className="font-black text-sm uppercase text-[#172033] pb-2 border-b border-[#F1F5F9]">
            1. Basic Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Product Name (English) *"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Cyber Kanji Drop Shoulder Tee"
              required
            />
            <Input
              label="Product Name (Bangla)"
              value={formData.nameBn || ''}
              onChange={(e) => setFormData({ ...formData, nameBn: e.target.value })}
              placeholder="e.g. সাইবার কাঞ্জি ড্রপ শোল্ডার টি-শার্ট"
            />
            <Input
              label="Base SKU *"
              value={formData.sku || ''}
              onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              placeholder="RCK-DS-01"
            />
            <Input
              label="Custom URL Slug"
              value={formData.slug || ''}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              placeholder="cyber-kanji-drop-shoulder-tee"
              helperText="Leave blank to auto-generate from name"
            />
          </div>
        </div>

        {/* Section 2: Descriptions & Fit Specs */}
        <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-4">
          <h3 className="font-black text-sm uppercase text-[#172033] pb-2 border-b border-[#F1F5F9]">
            2. Product Description & Specifications
          </h3>

          <div>
            <label className="block text-xs font-bold text-[#172033] uppercase mb-1.5">
              Short Summary
            </label>
            <input
              type="text"
              value={formData.shortDescription || ''}
              onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
              placeholder="240 GSM heavy combed cotton in boxy relaxed drape."
              className="w-full text-xs p-2.5 bg-white border border-[#E2E8F0] rounded-[12px] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172033] uppercase mb-1.5">
              Full Editorial Description (English)
            </label>
            <textarea
              rows={4}
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full text-xs p-3 bg-white border border-[#E2E8F0] rounded-[14px] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172033] uppercase mb-1.5">
              Description (Bangla)
            </label>
            <textarea
              rows={3}
              value={formData.descriptionBn || ''}
              onChange={(e) => setFormData({ ...formData, descriptionBn: e.target.value })}
              placeholder="প্রিমিয়াম হেভিওয়েট কম্বড কটনে তৈরি..."
              className="w-full text-xs p-3 bg-white border border-[#E2E8F0] rounded-[14px] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Fabric Composition"
              value={formData.fabric || ''}
              onChange={(e) => setFormData({ ...formData, fabric: e.target.value })}
              placeholder="100% Combed Compact Cotton"
            />
            <Input
              label="Fabric Weight (GSM)"
              type="number"
              value={formData.gsm ?? ''}
              onChange={(e) => setFormData({ ...formData, gsm: Number(e.target.value) })}
              placeholder="240"
            />
            <Input
              label="Fit Silhouette"
              value={formData.fitType || ''}
              onChange={(e) => setFormData({ ...formData, fitType: e.target.value })}
              placeholder="Drop Shoulder / Boxy Oversized"
            />
          </div>
        </div>

        {/* Section 3: Category & Tags */}
        <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-4">
          <h3 className="font-black text-sm uppercase text-[#172033] pb-2 border-b border-[#F1F5F9]">
            3. Category & Tags
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#172033] uppercase mb-1.5">
                Category *
              </label>
              <select
                value={formData.categoryId || ''}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full text-xs p-2.5 bg-white border border-[#E2E8F0] rounded-[12px] outline-none"
                required
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Search Tags (comma separated)"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="drop-shoulder, heavyweight, cyberpunk, anime"
            />
          </div>
        </div>

        {/* Section 4: Pricing */}
        <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-4">
          <h3 className="font-black text-sm uppercase text-[#172033] pb-2 border-b border-[#F1F5F9]">
            4. Pricing & Margins
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              label="Base Selling Price (BDT ৳) *"
              type="number"
              value={formData.basePrice || 0}
              onChange={(e) => setFormData({ ...formData, basePrice: Number(e.target.value) })}
              required
            />
            <Input
              label="Compare-at Price (BDT ৳)"
              type="number"
              value={formData.compareAtPrice || 0}
              onChange={(e) => setFormData({ ...formData, compareAtPrice: Number(e.target.value) })}
              helperText="Strikethrough original retail price"
            />
            <Input
              label="Internal Cost Price (BDT ৳)"
              type="number"
              value={formData.costPrice || 0}
              onChange={(e) => setFormData({ ...formData, costPrice: Number(e.target.value) })}
              helperText="Restricted to authorized managers"
            />
            <Input
              label="Advance Taka Required (BDT ৳)"
              type="number"
              min="0"
              value={formData.advanceAmount ?? 0}
              onChange={(e) => setFormData({ ...formData, advanceAmount: Math.max(0, Number(e.target.value)) })}
              helperText="৳০ = ফুল COD (কোনো অগ্রিম লাগবে না)। অথবা অগ্রিম টাকা লিখুন (যেমন: ৳২০০)"
            />
          </div>
        </div>

        {/* Section 5: Variants, Color Swatches & Per-Color Images */}
        <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
            <div>
              <h3 className="font-black text-sm uppercase text-[#172033]">
                5. Color Swatches, Per-Color Images & Size Variants
              </h3>
              <p className="text-[11px] text-[#64748B] mt-0.5">
                Each color has a unified hex swatch and optional per-color gallery images. Changing a color's hex updates all variant rows of that color automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddVariant}
              className="text-xs font-bold text-[#FF8A32] flex items-center gap-1 hover:underline shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Variant Row</span>
            </button>
          </div>

          {/* Per-Color Swatch & Per-Color Image Manager */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#172033] flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-[#FF8A32]" />
                <span>Color Swatches & Per-Color Gallery Images ({formData.availableColors?.length || 0})</span>
              </h4>
              <span className="text-[11px] text-[#64748B]">
                Known colors (pink, red, white, navy, etc.) auto-suggest their hex. Upload auto-compresses to ≤1200px JPEG (≤500 KB).
              </span>
            </div>

            {colorImageError && (
              <div className="p-3 rounded-[12px] bg-[#FEE2E2] border border-[#DC2626]/30 text-xs font-bold text-[#DC2626] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{colorImageError}</span>
              </div>
            )}

            {/* Add a New Color Group */}
            <div className="p-3.5 rounded-[14px] bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[160px]">
                <label className="block text-[10px] font-bold uppercase text-[#64748B] mb-1">
                  New Color Name (e.g. Pink, Navy, Pure White)
                </label>
                <input
                  type="text"
                  value={newColorNameInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewColorNameInput(val);
                    const suggested = suggestColorHex(val);
                    if (suggested) {
                      setNewColorHexInput(suggested);
                    } else if (val.trim()) {
                      setNewColorHexInput(UNKNOWN_COLOR_PLACEHOLDER_HEX);
                    }
                  }}
                  placeholder="Type color name..."
                  className="w-full text-xs p-2 bg-white border border-[#E2E8F0] rounded-[10px] font-bold text-[#172033]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#64748B] mb-1">
                  Color Picker & Hex
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={isValidHexColor(newColorHexInput) ? normalizeHexColor(newColorHexInput) : '#94A3B8'}
                    onChange={(e) => setNewColorHexInput(e.target.value.toUpperCase())}
                    className="w-9 h-9 rounded-[8px] border border-[#E2E8F0] cursor-pointer bg-white p-0.5"
                    title="Pick swatch color"
                  />
                  <input
                    type="text"
                    value={newColorHexInput}
                    onChange={(e) => setNewColorHexInput(e.target.value)}
                    placeholder="#EC4899"
                    className="w-24 text-xs p-2 bg-white border border-[#E2E8F0] rounded-[10px] font-mono font-bold text-[#172033]"
                  />
                </div>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddColorGroup}
                disabled={!newColorNameInput.trim()}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Add Color & Variants
              </Button>
            </div>

            {/* Active Color Cards with Swatch Picker + Per-Color Image List */}
            <div className="grid grid-cols-1 gap-4">
              {(formData.availableColors || []).map((c, cIdx) => {
                const colorKey =
                  Object.keys(formData.colorImages || {}).find(
                    (k) => k.toLowerCase() === c.name.toLowerCase()
                  ) || c.name;
                const assignedUrls = formData.colorImages?.[colorKey] || [];
                const suggestedHex = suggestColorHex(c.name);
                const needsManualHex =
                  !suggestedHex &&
                  (c.hex === UNKNOWN_COLOR_PLACEHOLDER_HEX || !isValidHexColor(c.hex));
                const safePickerHex = isValidHexColor(c.hex)
                  ? normalizeHexColor(c.hex)
                  : '#94A3B8';

                return (
                  <div
                    key={`${c.name}-${cIdx}`}
                    className="p-4 rounded-[14px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-[#E2E8F0]">
                      <div className="flex flex-wrap items-center gap-3">
                        {/* Real Hex-Filled Swatch Circle Preview */}
                        <span
                          className="w-7 h-7 rounded-full border border-black/20 shadow-xs shrink-0 ring-2 ring-offset-2 ring-[#FF8A32]/50"
                          style={{ backgroundColor: safePickerHex }}
                          title={`${c.name} (${c.hex})`}
                        />

                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#64748B]">
                            Color Name (syncs all rows)
                          </label>
                          <input
                            type="text"
                            value={c.name}
                            onChange={(e) => handleRenameColorGroup(c.name, e.target.value)}
                            className="text-xs font-extrabold text-[#172033] bg-white border border-[#E2E8F0] rounded-[8px] px-2.5 py-1.5"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#64748B]">
                            Swatch Hex (syncs all rows)
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={safePickerHex}
                              onChange={(e) =>
                                handleChangeColorGroupHex(c.name, e.target.value.toUpperCase())
                              }
                              className="w-8 h-8 rounded-[8px] border border-[#E2E8F0] cursor-pointer bg-white p-0.5"
                            />
                            <input
                              type="text"
                              value={c.hex}
                              onChange={(e) => handleChangeColorGroupHex(c.name, e.target.value)}
                              className="w-24 text-xs font-mono font-bold text-[#172033] bg-white border border-[#E2E8F0] rounded-[8px] px-2 py-1.5"
                            />
                          </div>
                        </div>

                        {suggestedHex &&
                          suggestedHex.toUpperCase() !== (c.hex || '').toUpperCase() && (
                            <button
                              type="button"
                              onClick={() => handleChangeColorGroupHex(c.name, suggestedHex)}
                              className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FFF0E3] text-[#C2410C] border border-[#FF8A32]/40 hover:bg-[#FF8A32] hover:text-white transition-colors"
                            >
                              Use suggested {suggestedHex}
                            </button>
                          )}

                        {needsManualHex && (
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] border border-[#F59E0B]/40">
                            Pick a custom hex for "{c.name}"
                          </span>
                        )}
                      </div>

                      <span className="text-[11px] font-bold text-[#64748B]">
                        {assignedUrls.length > 0
                          ? `${assignedUrls.length} color-specific image(s)`
                          : 'Using default product gallery'}
                      </span>
                    </div>

                    {/* Per-Color Image URLs & Upload Controls */}
                    <div className="space-y-2.5">
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="url"
                          value={colorUrlInputs[c.name] || ''}
                          onChange={(e) =>
                            setColorUrlInputs((prev) => ({ ...prev, [c.name]: e.target.value }))
                          }
                          placeholder={`Paste image URL for ${c.name} (https://... or Google Drive link)`}
                          className="flex-1 text-xs p-2 bg-white border border-[#E2E8F0] rounded-[10px] outline-none"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => handleAddColorImageUrl(c.name)}
                        >
                          Add URL
                        </Button>

                        <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[10px] bg-[#172033] hover:bg-[#FF8A32] text-white text-xs font-bold cursor-pointer transition-colors shrink-0">
                          {colorUploadBusy[c.name] ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <UploadCloud className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {colorUploadBusy[c.name] ? 'Compressing...' : `Upload for ${c.name}`}
                          </span>
                          <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            disabled={Boolean(colorUploadBusy[c.name])}
                            onChange={(e) => {
                              handleUploadColorImages(c.name, e.target.files);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>

                      {assignedUrls.length > 0 && (
                        <div className="flex flex-wrap gap-2.5 pt-1">
                          {assignedUrls.map((url, uIdx) => (
                            <div
                              key={`${url}-${uIdx}`}
                              className={`relative w-20 aspect-[4/5] rounded-[10px] overflow-hidden border bg-white group ${
                                uIdx === 0
                                  ? 'border-[#FF8A32] ring-2 ring-[#FF8A32]/30'
                                  : 'border-[#E2E8F0]'
                              }`}
                            >
                              <img
                                src={url}
                                alt={`${c.name} #${uIdx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              {uIdx === 0 ? (
                                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#FF8A32] text-white text-[8px] font-black uppercase">
                                  Main
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimaryColorImageUrl(c.name, uIdx)}
                                  className="opacity-0 group-hover:opacity-100 absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[8px] font-bold"
                                >
                                  Set 1st
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveColorImageUrl(c.name, uIdx)}
                                className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white hover:bg-[#DC2626]"
                                title="Remove image"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Individual Variant Rows Table */}
          <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[#64748B]">
                Variant Matrix Rows ({formData.variants?.length || 0})
              </span>
              <span className="text-[11px] text-[#64748B]">
                Sizes: {formData.availableSizes?.join(', ') || 'None'}
              </span>
            </div>

            {formData.variants?.map((v, idx) => {
              const safeRowHex = isValidHexColor(v.colorHex)
                ? normalizeHexColor(v.colorHex)
                : '#94A3B8';
              return (
                <div
                  key={v.variantId || idx}
                  className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-3 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] items-center text-xs"
                >
                  <div>
                    <label className="block text-[10px] text-[#94A3B8] uppercase font-bold">Size</label>
                    <input
                      type="text"
                      value={v.size}
                      onChange={(e) => handleVariantChange(idx, 'size', e.target.value)}
                      className="w-full bg-white border border-[#E2E8F0] rounded-[8px] p-1.5 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-[#94A3B8] uppercase font-bold">Color Name</label>
                    <input
                      type="text"
                      value={v.color}
                      onChange={(e) => handleVariantChange(idx, 'color', e.target.value)}
                      className="w-full bg-white border border-[#E2E8F0] rounded-[8px] p-1.5"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-[#94A3B8] uppercase font-bold">Color Hex</label>
                    <div className="flex items-center gap-1">
                      <input
                        type="color"
                        value={safeRowHex}
                        onChange={(e) =>
                          handleVariantChange(idx, 'colorHex', e.target.value.toUpperCase())
                        }
                        className="w-7 h-7 rounded-[6px] border border-[#E2E8F0] cursor-pointer bg-white p-0.5 shrink-0"
                      />
                      <input
                        type="text"
                        value={v.colorHex}
                        onChange={(e) => handleVariantChange(idx, 'colorHex', e.target.value)}
                        className="w-full bg-white border border-[#E2E8F0] rounded-[8px] p-1.5 font-mono text-[11px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-[#94A3B8] uppercase font-bold">SKU</label>
                    <input
                      type="text"
                      value={v.sku}
                      onChange={(e) => handleVariantChange(idx, 'sku', e.target.value)}
                      className="w-full bg-white border border-[#E2E8F0] rounded-[8px] p-1.5 text-[11px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-[#94A3B8] uppercase font-bold">Stock</label>
                    <input
                      type="number"
                      value={v.stock}
                      onChange={(e) => handleVariantChange(idx, 'stock', Number(e.target.value))}
                      className="w-full bg-white border border-[#E2E8F0] rounded-[8px] p-1.5 font-bold"
                    />
                  </div>

                  <div className="text-right pt-3 sm:pt-0">
                    <button
                      type="button"
                      onClick={() => handleRemoveVariant(idx)}
                      className="text-[#DC2626] hover:text-[#B91C1C] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 6: Direct Product Image Upload & Gallery */}
        <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#F1F5F9]">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#FFF0E3] text-[#FF8A32] flex items-center justify-center font-black text-xs">
                  6
                </span>
                <h3 className="font-black text-sm uppercase text-[#172033] tracking-wide">
                  Product Images & Direct Uploader (ছবির অপশন)
                </h3>
              </div>
              <p className="text-xs text-[#64748B] mt-0.5">
                কম্পিউটার বা মোবাইল থেকে সরাসরি ছবি আপলোড করুন অথবা পূর্বে আপলোড করা ছবি থেকে বেছে নিন।
              </p>
            </div>

            {/* Total Images Count Badge */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F1F5F9] text-[#172033] text-xs font-bold self-start sm:self-auto">
              <ImageIcon className="w-3.5 h-3.5 text-[#FF8A32]" />
              {formData.images?.length || 0} টি ছবি যুক্ত আছে
            </span>
          </div>

          {/* Image Upload Source Tabs */}
          <div className="flex items-center gap-2 p-1.5 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setImageSourceTab('upload')}
              className={`flex-1 py-2 px-3 rounded-[10px] text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                imageSourceTab === 'upload'
                  ? 'bg-[#FF8A32] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#172033] hover:bg-white'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>সরাসরি ছবি আপলোড (Direct Upload)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setImageSourceTab('library');
                loadMediaLibrary();
              }}
              className={`flex-1 py-2 px-3 rounded-[10px] text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                imageSourceTab === 'library'
                  ? 'bg-[#FF8A32] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#172033] hover:bg-white'
              }`}
            >
              <FolderOpen className="w-4 h-4" />
              <span>মিডিয়া লাইব্রেরি (Media Library)</span>
            </button>

            <button
              type="button"
              onClick={() => setImageSourceTab('url')}
              className={`flex-1 py-2 px-3 rounded-[10px] text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                imageSourceTab === 'url'
                  ? 'bg-[#FF8A32] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#172033] hover:bg-white'
              }`}
            >
              <LinkIcon className="w-4 h-4" />
              <span>ইমেজ লিংক (Image URL)</span>
            </button>
          </div>

          {/* Tab 1: Direct File Upload */}
          {imageSourceTab === 'upload' && (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                onChange={(e) => handleDirectFileUpload(e.target.files)}
                className="hidden"
              />

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                  handleDirectFileUpload(e.dataTransfer.files);
                }}
                onClick={() => !uploadingImages && fileInputRef.current?.click()}
                className={`cursor-pointer border-2 border-dashed rounded-[16px] p-6 text-center transition-all ${
                  isDragOver
                    ? 'border-[#FF8A32] bg-[#FFF0E3]/40 scale-[0.99]'
                    : 'border-[#CBD5E1] hover:border-[#FF8A32] hover:bg-[#FFF0E3]/20 bg-[#F8FAFC]'
                }`}
              >
                {uploadingImages ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-4">
                    <Loader2 className="w-8 h-8 text-[#FF8A32] animate-spin" />
                    <div>
                      <p className="text-sm font-bold text-[#172033]">ছবি আপলোড হচ্ছে...</p>
                      <p className="text-xs text-[#64748B]">অনুগ্রহ করে কয়েক সেকেন্ড অপেক্ষা করুন</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 py-2">
                    <div className="w-12 h-12 rounded-full bg-[#FFF0E3] text-[#FF8A32] flex items-center justify-center">
                      <UploadCloud className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="inline-block px-4 py-2 rounded-[12px] bg-[#172033] hover:bg-[#FF8A32] text-white font-bold text-xs shadow-xs transition-colors mb-2">
                        মোবাইল বা পিসি থেকে ছবি সিলেক্ট করুন (Choose Photos)
                      </span>
                      <p className="text-xs text-[#64748B]">
                        বা ছবি এখানে টেনে এনে ছেড়ে দিন (Drag & Drop here)
                      </p>
                    </div>
                    <p className="text-[11px] text-[#94A3B8]">
                      JPG, PNG, WEBP, GIF বা SVG • সর্বোচ্চ ১০ মেগাবাইট • এক সাথে একাধিক ছবি নির্বাচন করতে পারবেন
                    </p>
                  </div>
                )}
              </div>

              {uploadError && (
                <div className="flex items-center gap-2 p-3 rounded-[12px] bg-[#FEE2E2] text-xs font-bold text-[#DC2626] border border-[#DC2626]/20">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {uploadSuccessMsg && (
                <div className="flex items-center gap-2 p-3 rounded-[12px] bg-[#DCFCE7] text-xs font-bold text-[#16A34A] border border-[#16A34A]/20">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{uploadSuccessMsg}</span>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Media Library */}
          {imageSourceTab === 'library' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#64748B]">
                  পূর্বে আপলোড করা ছবি থেকে প্রোডাক্টে যুক্ত করতে '+' এ ট্যাপ করুন:
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={loadMediaLibrary}
                  isLoading={loadingMedia}
                >
                  রিফ্রেশ করুন
                </Button>
              </div>

              {loadingMedia ? (
                <div className="p-8 text-center text-xs text-[#64748B] flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#FF8A32]" />
                  <span>মিডিয়া লোড হচ্ছে...</span>
                </div>
              ) : mediaLibrary.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#94A3B8] border border-dashed rounded-[12px]">
                  কোনো মিডিয়া ফাইল পাওয়া যায়নি। "সরাসরি ছবি আপলোড" অপশন থেকে নতুন ছবি যুক্ত করুন।
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 max-h-60 overflow-y-auto p-1 border border-[#E2E8F0] rounded-[14px]">
                  {mediaLibrary.map((item) => {
                    const isAdded = formData.images?.some((img) => img.url === item.url);
                    return (
                      <div
                        key={item.id}
                        className={`relative aspect-[4/5] rounded-[10px] overflow-hidden border transition-all group ${
                          isAdded ? 'border-[#FF8A32] ring-2 ring-[#FF8A32]/40' : 'border-[#E2E8F0] hover:border-[#FF8A32]'
                        }`}
                      >
                        <img src={item.url} alt={item.originalName} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => handleAddMediaFromLibrary(item)}
                          disabled={isAdded}
                          className={`absolute inset-x-1 bottom-1 py-1 rounded-[6px] text-[10px] font-bold text-center transition-colors ${
                            isAdded
                              ? 'bg-[#172033]/90 text-white cursor-default'
                              : 'bg-[#FF8A32] hover:bg-[#ea580c] text-white shadow-xs'
                          }`}
                        >
                          {isAdded ? '✓ যুক্ত আছে' : '+ যুক্ত করুন'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: URL Input */}
          {imageSourceTab === 'url' && (
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="ইমেজ URL পেস্ট করুন (যেমন: https://...)"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                className="flex-1 text-xs p-2.5 bg-white border border-[#E2E8F0] rounded-[12px] outline-none"
              />
              <Button type="button" variant="secondary" size="sm" onClick={handleAddImage}>
                অ্যাড করুন
              </Button>
            </div>
          )}

          {/* Current Attached Images Gallery */}
          <div className="pt-2">
            <h4 className="text-xs font-bold text-[#172033] uppercase tracking-wider mb-2.5">
              প্রোডাক্টের বর্তমান ছবিসমূহ ({formData.images?.length || 0}):
            </h4>

            {(!formData.images || formData.images.length === 0) ? (
              <div className="p-6 text-center rounded-[14px] bg-[#F8FAFC] border border-dashed border-[#CBD5E1] text-xs text-[#94A3B8]">
                এখনও কোনো ছবি যুক্ত করা হয়নি। উপরের "সরাসরি ছবি আপলোড" অপশন থেকে ছবি সিলেক্ট করুন।
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                {formData.images.map((img, i) => (
                  <div
                    key={img.id || i}
                    className={`group relative rounded-[14px] overflow-hidden border aspect-[4/5] bg-[#F1F5F9] transition-all ${
                      img.isPrimary
                        ? 'border-[#FF8A32] ring-2 ring-[#FF8A32]/40 shadow-sm'
                        : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <img src={img.url} alt={img.alt || 'Product'} className="w-full h-full object-cover" />

                    {/* Primary Badge */}
                    {img.isPrimary ? (
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#FF8A32] text-white text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow-xs">
                        <Star className="w-2.5 h-2.5 fill-current" />
                        <span>প্রধান ছবি (Main)</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetPrimaryImage(i)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/70 hover:bg-[#FF8A32] text-white text-[9px] font-bold"
                        title="এই ছবিকে প্রধান থাম্বনেইল করুন"
                      >
                        প্রধান ছবি করুন
                      </button>
                    )}

                    {/* Delete Button */}
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(i)}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-[#DC2626] transition-colors"
                      title="ছবি ডিলিট করুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Bottom Indicator */}
                    <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent text-[10px] text-white truncate text-center">
                      {isBase64DataUrl(img.url) ? (
                        <span className="text-[#FCA5A5] font-black uppercase">
                          ⚠ Base64 — Replace with URL
                        </span>
                      ) : (
                        <span>ছবি #{i + 1}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Section 7: Publishing & SEO */}
        <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 shadow-xs space-y-4">
          <h3 className="font-black text-sm uppercase text-[#172033] pb-2 border-b border-[#F1F5F9]">
            7. Publishing Flags & SEO
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#172033] uppercase mb-1.5">
                Visibility Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full text-xs p-2.5 bg-white border border-[#E2E8F0] rounded-[12px] outline-none"
              >
                <option value="active">Active (Visible in Store)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="archived">Archived (Unpurchasable)</option>
              </select>
            </div>

            <div className="flex items-center gap-4 pt-6">
              <label className="flex items-center gap-2 text-xs font-bold text-[#172033] cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.featured}
                  onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                  className="accent-[#FF8A32] w-4 h-4"
                />
                <span>Featured</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-bold text-[#172033] cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.bestseller}
                  onChange={(e) => setFormData({ ...formData, bestseller: e.target.checked })}
                  className="accent-[#FF8A32] w-4 h-4"
                />
                <span>Best Seller</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-bold text-[#172033] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(formData.newArrival)}
                  onChange={(e) => setFormData({ ...formData, newArrival: e.target.checked })}
                  className="accent-[#FF8A32] w-4 h-4"
                />
                <span>New Drop</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2">
            <Input
              label="Total Stock (Fallback)"
              type="number"
              min="0"
              value={formData.totalStock ?? 0}
              onChange={(e) => setFormData({ ...formData, totalStock: Math.max(0, Number(e.target.value)) })}
            />
            <Input
              label="Low Stock Alert Threshold"
              type="number"
              min="0"
              value={formData.lowStockThreshold ?? 5}
              onChange={(e) => setFormData({ ...formData, lowStockThreshold: Math.max(0, Number(e.target.value)) })}
            />
            <Input
              label="SEO Title"
              value={formData.seoTitle || ''}
              onChange={(e) => setFormData({ ...formData, seoTitle: e.target.value })}
              placeholder="Custom SEO title for search engines"
            />
            <Input
              label="SEO Meta Description"
              value={formData.seoDescription || ''}
              onChange={(e) => setFormData({ ...formData, seoDescription: e.target.value })}
              placeholder="Custom meta description"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Link to="/admin/products">
            <Button variant="outline" size="lg">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={saving}
            disabled={isSaveDisabled}
          >
            {isEditing ? 'Save Product Changes' : 'Create Product'}
          </Button>
        </div>
      </form>
    </div>
  );
};
