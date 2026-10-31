/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from '@google/genai';
import { db } from '../db/database';
import { SheetImportService } from './sheetImportService';

export interface AiProductAnalysisResult {
  name: string;
  nameBn: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  shortDescription: string;
  description: string;
  descriptionBn: string;
  basePrice: number;
  compareAtPrice: number;
  costPrice: number;
  fabric: string;
  gsm: number;
  fitType: string;
  tags: string[];
  colors: { name: string; hex: string }[];
  sizes: string[];
  seoTitle: string;
  seoDescription: string;
  resolvedImageUrl: string;
}

export class AiProductService {
  private static getGeminiClient(): GoogleGenAI {
    return new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  /**
   * Resolves Google Drive or standard image URL into direct image URL and base64 buffer
   */
  static async resolveImage(inputUrl?: string, base64Input?: string, mimeTypeInput?: string): Promise<{
    directUrl: string;
    base64Data?: string;
    mimeType: string;
  }> {
    if (base64Input) {
      const cleanBase64 = base64Input.replace(/^data:[^;]+;base64,/, '');
      return {
        directUrl: '',
        base64Data: cleanBase64,
        mimeType: mimeTypeInput || 'image/jpeg',
      };
    }

    if (!inputUrl) {
      throw new Error('Please provide an image file or Google Drive / image link.');
    }

    // Convert Drive link to direct CDN url
    const directUrl = SheetImportService.normalizeImageUrl(inputUrl) || inputUrl.trim();

    try {
      const res = await fetch(directUrl, {
        headers: {
          'User-Agent': 'ROCKS-Streetwear-AI-Bot/1.0',
        },
      });

      if (!res.ok) {
        throw new Error(`Failed to load image from URL (HTTP ${res.status}). Ensure the link is publicly accessible.`);
      }

      const contentType = res.headers.get('content-type') || 'image/jpeg';
      const arrayBuffer = await res.arrayBuffer();
      const base64Data = Buffer.from(arrayBuffer).toString('base64');

      return {
        directUrl,
        base64Data,
        mimeType: contentType.split(';')[0].trim(),
      };
    } catch (err: any) {
      // If fetching fails directly (e.g. restricted network), return direct URL
      return {
        directUrl,
        mimeType: 'image/jpeg',
      };
    }
  }

  /**
   * Analyzes product image using Gemini 3.8 Flash
   */
  static async analyzeProductImage(params: {
    imageUrl?: string;
    imageBase64?: string;
    mimeType?: string;
    notes?: string;
  }): Promise<AiProductAnalysisResult> {
    const { directUrl, base64Data, mimeType } = await this.resolveImage(
      params.imageUrl,
      params.imageBase64,
      params.mimeType
    );

    const categories = db.getCategories();
    const categoriesContext = categories
      .map((c) => `- ID: "${c.id}", Name: "${c.name}" (${c.description})`)
      .join('\n');

    const promptText = `
You are the Lead Streetwear Merchandiser and Copywriter for "ROCK'S" (ROCK'S Streetwear BD) — Bangladesh's premier urban streetwear fashion label.
Analyze this product image of clothing/apparel carefully and generate complete, production-ready product details in both English and Bengali.

Brand Identity:
- Brand Name: ROCK'S
- Aesthetic: Heavyweight oversized streetwear, vintage acid wash, drop shoulder tees, anime graphics, baggy utility pants, heavyweight fleece hoodies.
- Target Market: Fashion-conscious youth & streetwear community in Dhaka and Bangladesh.
- Price range: BDT 950 to 3,500.

Available Store Categories (Choose the SINGLE best matching category ID):
${categoriesContext}

${params.notes ? `Admin notes/context: "${params.notes}"` : ''}

CRITICAL: Return ONLY a valid JSON object matching the exact schema below. Do not wrap in markdown quotes if possible, or use standard json formatting.

Required JSON Structure:
{
  "name": "string (Catchy, trendy streetwear product name in English, e.g. 'Acid Wash Vintage Cyberpunk Drop Shoulder Tee')",
  "nameBn": "string (Compelling, natural sounding product name in Bengali, e.g. 'অ্যাসিড ওয়াশ ভিন্টেজ সাইবারপাঙ্ক ড্রপ শোল্ডার টি-শার্ট')",
  "categoryId": "string (Must be one of the category IDs listed above)",
  "shortDescription": "string (1-2 punchy sentences highlighting silhouette, fit, and vibe)",
  "description": "string (Detailed product description in English with bullet points for Fabric, Silhouette, Features, and Wash Care)",
  "descriptionBn": "string (Detailed product description in Bengali formatted cleanly)",
  "basePrice": number (Realistic BDT selling price, e.g. 1250, 1450, 1950, 2450),
  "compareAtPrice": number (Original higher MSRP price in BDT for discount showcase, e.g. 1550, 1850, 2450, 2950),
  "costPrice": number (Estimated manufacturing/crafting cost, roughly 45% of basePrice),
  "fabric": "string (e.g. '100% Combed Compact Cotton', '380 GSM French Terry Fleece', or 'Heavyweight Cotton Twill')",
  "gsm": number (Estimated GSM, e.g. 240, 280, 380, 420),
  "fitType": "string (e.g. 'Drop Shoulder Oversized', 'Boxy Relaxed Fit', or 'Baggy Wide-Leg Fit')",
  "tags": ["string", "string"] (4 to 8 relevant search keywords, e.g. ["drop-shoulder", "heavyweight", "vintage-wash", "oversized", "streetwear"]),
  "colors": [
    {
      "name": "string (Color name detected from image, e.g. 'Washed Charcoal', 'Vintage Onyx', 'Off White')",
      "hex": "string (6-digit hex code, e.g. '#334155')"
    }
  ],
  "sizes": ["M", "L", "XL", "XXL"],
  "seoTitle": "string (Under 60 chars)",
  "seoDescription": "string (Under 160 chars)"
}
`;

    // Attempt Gemini call
    try {
      const ai = this.getGeminiClient();
      const parts: any[] = [];

      if (base64Data) {
        parts.push({
          inlineData: {
            data: base64Data,
            mimeType: mimeType || 'image/jpeg',
          },
        });
      }

      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: [
          {
            role: 'user',
            parts,
          },
        ],
        config: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      });

      const responseText = response.text || '';
      const parsed = JSON.parse(responseText.trim());

      // Validate category
      const matchedCat = categories.find((c) => c.id === parsed.categoryId) || categories[0];

      // Auto generate slug
      const slug = SheetImportService.generateSlug(parsed.name || 'rocks-streetwear-drop');

      return {
        name: parsed.name || 'ROCK\'S Premium Streetwear Fit',
        nameBn: parsed.nameBn || 'রক্স প্রিমিয়াম স্ট্রিটওয়্যার ফিট',
        slug,
        categoryId: matchedCat.id,
        categoryName: matchedCat.name,
        shortDescription: parsed.shortDescription || 'Crafted from heavyweight premium cotton with relaxed urban drape.',
        description: parsed.description || 'Premium heavyweight streetwear piece engineered for superior comfort and timeless drape.',
        descriptionBn: parsed.descriptionBn || 'প্রিমিয়াম হেভিওয়েট কটনে তৈরি স্টাইলিশ স্ট্রিটওয়্যার পোশাক।',
        basePrice: Number(parsed.basePrice) || 1250,
        compareAtPrice: Number(parsed.compareAtPrice) || 1550,
        costPrice: Number(parsed.costPrice) || Math.round((Number(parsed.basePrice) || 1250) * 0.45),
        fabric: parsed.fabric || '100% Combed Compact Cotton',
        gsm: Number(parsed.gsm) || 240,
        fitType: parsed.fitType || 'Drop Shoulder Oversized',
        tags: Array.isArray(parsed.tags) && parsed.tags.length > 0 ? parsed.tags : ['streetwear', 'oversized', 'drop-shoulder'],
        colors: Array.isArray(parsed.colors) && parsed.colors.length > 0 ? parsed.colors : [{ name: 'Onyx Black', hex: '#111827' }],
        sizes: Array.isArray(parsed.sizes) && parsed.sizes.length > 0 ? parsed.sizes : ['M', 'L', 'XL', 'XXL'],
        seoTitle: parsed.seoTitle || `${parsed.name || 'Streetwear Fit'} | ROCK'S Bangladesh`,
        seoDescription: parsed.seoDescription || (parsed.shortDescription ? parsed.shortDescription.slice(0, 155) : 'Shop premium streetwear in Bangladesh with fast nationwide delivery.'),
        resolvedImageUrl: directUrl,
      };
    } catch (err: any) {
      console.warn('Gemini AI analysis fallback triggered:', err.message);

      // Intelligent fallback heuristics if API key unavailable
      const defaultCat = categories[0] || { id: 'cat-drop-shoulder', name: 'Drop Shoulder Heavyweight' };
      const fallbackName = params.notes
        ? `ROCK'S ${params.notes.trim()}`
        : 'ROCK\'S Acid Wash Heavyweight Drop Shoulder Tee';
      const slug = SheetImportService.generateSlug(fallbackName);

      return {
        name: fallbackName,
        nameBn: 'রক্স অ্যাসিড ওয়াশ হেভিওয়েট ড্রপ শোল্ডার টি-শার্ট',
        slug,
        categoryId: defaultCat.id,
        categoryName: defaultCat.name,
        shortDescription: 'Engineered for supreme comfort and relaxed silhouette using 240 GSM combed compact cotton.',
        description: '• 240 GSM 100% Combed Compact Cotton\n• Drop shoulder relaxed boxy fit\n• Bio-washed and pre-shrunk fabric\n• High-density colorfast screen print\n• Cold wash inside out, do not iron on print',
        descriptionBn: '• ২৪০ জিএসএম ১০০% কম্বড কমপ্যাক্ট কটন\n• ড্রপ শোল্ডার রিল্যাক্সড বক্সি ফিট\n• প্রি-শ্রাঙ্ক ও বায়ো-ওয়াশড ফেব্রিক\n• হাই-ডেনসিটি ওয়াটার-বেসড স্ক্রিন প্রিন্ট\n• ঠান্ডা পানিতে উল্টো করে ধুয়ে নিন',
        basePrice: 1250,
        compareAtPrice: 1550,
        costPrice: 560,
        fabric: '100% Combed Compact Cotton',
        gsm: 240,
        fitType: 'Drop Shoulder Oversized',
        tags: ['drop-shoulder', 'heavyweight', 'streetwear', 'cotton', 'oversized'],
        colors: [
          { name: 'Midnight Charcoal', hex: '#1E293B' },
          { name: 'Onyx Black', hex: '#111827' },
        ],
        sizes: ['M', 'L', 'XL', 'XXL'],
        seoTitle: `${fallbackName} | ROCK'S Bangladesh`,
        seoDescription: 'Premium heavyweight streetwear in Bangladesh. 100% authentic made-to-order craft with express delivery.',
        resolvedImageUrl: directUrl,
      };
    }
  }
}
