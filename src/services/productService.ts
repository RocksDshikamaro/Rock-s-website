/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Category, Collection, Product, SizeGuideSpec } from '../types';
import {
  normalizeColorImagesMap,
  normalizeExistingImageUrl,
  productHasBase64Images,
  resolveMostCommonHexForColor,
} from '../utils/colorUtils';

/**
 * ROCKS SHOP Development Data Fixture
 * Clearly separated for Part 1 Frontend UI development.
 * Designed to easily connect to a backend API/Firestore in Part 2.
 */
export const SAMPLE_CATEGORIES: Category[] = [
  {
    id: 'cat-drop-shoulder',
    slug: 'drop-shoulder',
    name: 'Drop Shoulder T-Shirts',
    nameBn: 'ড্রপ শোল্ডার টি-শার্ট',
    description: 'Relaxed drop-shoulder silhouette in heavyweight combed cotton.',
    descriptionBn: 'প্রিমিয়াম হেভিওয়েট কটনে তৈরি আধুনিক ড্রপ শোল্ডার টি-শার্ট।',
    imageUrl: '',
    itemCount: 0,
  },
  {
    id: 'cat-hoodies',
    slug: 'hoodies',
    name: 'Hoodies & Sweatshirts',
    nameBn: 'হুডি ও সোয়েটশার্ট',
    description: '380+ GSM ultra-soft French Terry winter streetwear hoodies.',
    descriptionBn: '৩৮০+ জিএসএম প্রিমিয়াম ফ্রেঞ্চ টেরি উইন্টার আর্ট হুডি।',
    imageUrl: '',
    itemCount: 0,
  },
  {
    id: 'cat-baggy-pants',
    slug: 'baggy-pants',
    name: 'Baggy & Cargo Pants',
    nameBn: 'ব্যাগি ও কার্গো প্যান্ট',
    description: 'Wide-leg utility cargo pants and relaxed streetwear denims.',
    descriptionBn: 'আর্বান স্ট্রিট স্টাইলের ওয়াইড-লেগ কার্গো এবং ব্যাগি ট্রাউজার্স।',
    imageUrl: '',
    itemCount: 0,
  },
  {
    id: 'cat-anime-streetwear',
    slug: 'anime-streetwear',
    name: 'Anime Graphic Drops',
    nameBn: 'অ্যানিমে গ্রাফিক ড্রপস',
    description: 'Original anime-inspired aesthetics with high-density screenprints.',
    descriptionBn: 'অরিজিনাল জাপানিজ অ্যানিমে ও সাইবার স্ট্রিট গ্রাফিক্স।',
    imageUrl: '',
    itemCount: 0,
  },
  {
    id: 'cat-plus-oversized',
    slug: 'plus-oversized',
    name: 'Big Fits & Oversized (2X - 10X)',
    nameBn: 'ওভারসাইজড প্লাস ফিট (২X - ১০X)',
    description: 'Exclusive 2X to 10X streetwear drops with reinforced seams, ultra-heavyweight combed cotton, and relaxed boxy silhouettes.',
    descriptionBn: '২X থেকে ১০X পর্যন্ত বিশেষ ওভারসাইজড স্ট্রিটওয়্যার। হেভিওয়েট ড্রপ কটন ও বক্সি কমফোর্ট ফিট।',
    imageUrl: '',
    itemCount: 0,
  },
];

export const SAMPLE_COLLECTIONS: Collection[] = [
  {
    id: 'col-monochrome-drop',
    slug: 'monochrome-dhaka',
    name: 'Monochrome Dhaka 01',
    nameBn: 'মনোক্রোম ঢাকা ০১',
    tagline: 'Raw concrete tones meet relaxed fits for the urban grind.',
    taglineBn: 'আর্বান ঢাকার রাস্তায় নতুন মনস্তাত্ত্বিক স্টাইল।',
    imageUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=1200&auto=format&fit=crop&q=80',
    badge: 'LIMITED DROP',
  },
  {
    id: 'col-cyber-night',
    slug: 'cyber-night',
    name: 'Cyber Neon Series',
    nameBn: 'সাইবার নিয়ন সিরিজ',
    tagline: 'Electric sky blue and hyper orange accents on deep black bases.',
    taglineBn: 'নিয়ন আকাশী নীল ও কমলা বৈচিত্র্যের স্পেশাল এডিশন।',
    imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1200&auto=format&fit=crop&q=80',
    badge: 'EXCLUSIVE',
  },
];

export const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'prod-01',
    sku: 'RCK-DS-01',
    name: 'Cyber Kanji Drop Shoulder Tee',
    nameBn: 'সাইবার কাঞ্জি ড্রপ শোল্ডার টি-শার্ট',
    slug: 'cyber-kanji-drop-shoulder-tee',
    description: 'Crafted from 240 GSM 100% combed compact cotton, this drop-shoulder tee features a futuristic cyberpunk graphic in vibrant orange and sky blue high-density silkscreen print. Pre-shrunk and silicone washed for ultra-soft hand feel.',
    descriptionBn: '২৪০ জিএসএম প্রিমিয়াম কম্বড কমপ্যাক্ট কটন দিয়ে তৈরি। স্পেশাল সাইবারপাংক স্ট্রিট গ্রাফিক্স এবং সিলিকন ওয়াশ ফিনিশ।',
    category: 'drop-shoulder',
    categoryName: 'Drop Shoulder T-Shirts',
    categoryNameBn: 'ড্রপ শোল্ডার টি-শার্ট',
    price: 1190,
    originalPrice: 1450,
    fabric: '100% Combed Compact Cotton (Bio-washed)',
    fabricBn: '১০০% কম্বড কমপ্যাক্ট কটন (বায়ো-ওয়াশড)',
    gsm: 240,
    fitType: 'Drop Shoulder',
    fitTypeBn: 'ড্রপ শোল্ডার রিল্যাক্সড ফিট',
    images: [
      {
        id: 'img-1-1',
        url: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800&auto=format&fit=crop&q=80',
        alt: 'Cyber Kanji Drop Shoulder Tee front view',
        isPrimary: true,
      },
      {
        id: 'img-1-2',
        url: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80',
        alt: 'Cyber Kanji Drop Shoulder Tee back graphic view',
      },
    ],
    colors: [
      { name: 'Onyx Black', nameBn: 'অনিক্স ব্ল্যাক', hex: '#111827' },
      { name: 'Clay Orange', nameBn: 'ক্লে অরেঞ্জ', hex: '#FF8A32' },
    ],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    variants: [
      { id: 'v-1-s-blk', size: 'S', color: 'Onyx Black', colorHex: '#111827', stock: 12, sku: 'RCK-DS01-S-BLK' },
      { id: 'v-1-m-blk', size: 'M', color: 'Onyx Black', colorHex: '#111827', stock: 15, sku: 'RCK-DS01-M-BLK' },
      { id: 'v-1-l-blk', size: 'L', color: 'Onyx Black', colorHex: '#111827', stock: 8, sku: 'RCK-DS01-L-BLK' },
      { id: 'v-1-xl-blk', size: 'XL', color: 'Onyx Black', colorHex: '#111827', stock: 5, sku: 'RCK-DS01-XL-BLK' },
      { id: 'v-1-xxl-blk', size: 'XXL', color: 'Onyx Black', colorHex: '#111827', stock: 0, sku: 'RCK-DS01-XXL-BLK' },
      { id: 'v-1-m-org', size: 'M', color: 'Clay Orange', colorHex: '#FF8A32', stock: 10, sku: 'RCK-DS01-M-ORG' },
      { id: 'v-1-l-org', size: 'L', color: 'Clay Orange', colorHex: '#FF8A32', stock: 7, sku: 'RCK-DS01-L-ORG' },
    ],
    measurements: [
      { size: 'S', chestInches: 42, bodyLengthInches: 28, shoulderWidthInches: 20.5, sleeveLengthInches: 9 },
      { size: 'M', chestInches: 44, bodyLengthInches: 29, shoulderWidthInches: 21.5, sleeveLengthInches: 9.5 },
      { size: 'L', chestInches: 46, bodyLengthInches: 30, shoulderWidthInches: 22.5, sleeveLengthInches: 10 },
      { size: 'XL', chestInches: 48, bodyLengthInches: 31, shoulderWidthInches: 23.5, sleeveLengthInches: 10.5 },
      { size: 'XXL', chestInches: 50, bodyLengthInches: 32, shoulderWidthInches: 24.5, sleeveLengthInches: 11 },
    ],
    isNewArrival: true,
    isBestSeller: true,
    isSale: true,
    tags: ['drop-shoulder', 'heavyweight', 'graphic', 'streetwear', 'cotton'],
    careInstructions: [
      'Machine wash cold inside out with like colors',
      'Do not iron directly on printed graphics',
      'Tumble dry low or hang dry in shade',
      'Do not bleach',
    ],
  },
  {
    id: 'prod-02',
    sku: 'RCK-HD-02',
    name: 'Phantom Heavyweight French Terry Hoodie',
    nameBn: 'ফ্যান্টম হেভিওয়েট ফ্রেঞ্চ টেরি হুডি',
    slug: 'phantom-heavyweight-french-terry-hoodie',
    description: 'Engineered for maximum coziness and street presence. Made with 380 GSM premium French Terry fleece, double-layered architectural hood, and deep kangaroo pocket with hidden headphone pass-through.',
    descriptionBn: '৩৮০ জিএসএম প্রিমিয়াম ফ্রেঞ্চ টেরি ফ্লিচ দিয়ে তৈরি হেভিওয়েট হুডি। ডাবল লেয়ারড হুড এবং ডিপ ক্যাঙ্গারু পকেট।',
    category: 'hoodies',
    categoryName: 'Hoodies & Sweatshirts',
    categoryNameBn: 'হুডি ও সোয়েটশার্ট',
    price: 2350,
    originalPrice: 2850,
    fabric: '380 GSM 100% Combed Cotton French Terry Fleece',
    fabricBn: '৩৮০ জিএসএম ১০০% কম্বড কটন ফ্রেঞ্চ টেরি ফ্লিচ',
    gsm: 380,
    fitType: 'Oversized',
    fitTypeBn: 'ওভারসাইজড আর্কিটেকচারাল ফিট',
    images: [
      {
        id: 'img-2-1',
        url: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80',
        alt: 'Phantom Heavyweight French Terry Hoodie in Midnight Black',
        isPrimary: true,
      },
      {
        id: 'img-2-2',
        url: 'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?w=800&auto=format&fit=crop&q=80',
        alt: 'Phantom Hoodie hood detail',
      },
    ],
    colors: [
      { name: 'Midnight Charcoal', nameBn: 'মিডনাইট চারকোল', hex: '#1E293B' },
      { name: 'Sky Frost', nameBn: 'স্কাই ফ্রস্ট', hex: '#38BDF8' },
    ],
    sizes: ['M', 'L', 'XL', 'XXL'],
    variants: [
      { id: 'v-2-m-chr', size: 'M', color: 'Midnight Charcoal', colorHex: '#1E293B', stock: 14, sku: 'RCK-HD02-M-CHR' },
      { id: 'v-2-l-chr', size: 'L', color: 'Midnight Charcoal', colorHex: '#1E293B', stock: 18, sku: 'RCK-HD02-L-CHR' },
      { id: 'v-2-xl-chr', size: 'XL', color: 'Midnight Charcoal', colorHex: '#1E293B', stock: 9, sku: 'RCK-HD02-XL-CHR' },
      { id: 'v-2-xxl-chr', size: 'XXL', color: 'Midnight Charcoal', colorHex: '#1E293B', stock: 4, sku: 'RCK-HD02-XXL-CHR' },
      { id: 'v-2-l-sky', size: 'L', color: 'Sky Frost', colorHex: '#38BDF8', stock: 6, sku: 'RCK-HD02-L-SKY' },
    ],
    measurements: [
      { size: 'M', chestInches: 46, bodyLengthInches: 28, shoulderWidthInches: 23, sleeveLengthInches: 25 },
      { size: 'L', chestInches: 49, bodyLengthInches: 29.5, shoulderWidthInches: 24, sleeveLengthInches: 25.5 },
      { size: 'XL', chestInches: 52, bodyLengthInches: 31, shoulderWidthInches: 25, sleeveLengthInches: 26 },
      { size: 'XXL', chestInches: 55, bodyLengthInches: 32, shoulderWidthInches: 26, sleeveLengthInches: 26.5 },
    ],
    isNewArrival: true,
    isBestSeller: true,
    isSale: true,
    tags: ['hoodie', 'french-terry', 'winter', 'oversized', 'fleece'],
    careInstructions: [
      'Gentle machine wash in cold water',
      'Wash with similar dark shades',
      'Do not wring or tumble dry excessively',
    ],
  },
  {
    id: 'prod-03',
    sku: 'RCK-CG-03',
    name: 'Tactical Utility Baggy Cargo Pants',
    nameBn: 'ট্যাকটিক্যাল ইউটিলিটি ব্যাগি কার্গো প্যান্ট',
    slug: 'tactical-utility-baggy-cargo-pants',
    description: 'Cut in a true relaxed wide-leg silhouette with 6 functional deep 3D bellows pockets, adjustable ankle bungee toggles, and reinforced knee articulation. Crafted from durable cotton ripstop weave.',
    descriptionBn: 'আসল ওয়াইড-লেগ রিল্যাক্সড ফিট। ৬টি গভীর ৩ডি পকেট ও ড্রস্ট্রিং এংকেল কফসহ ডিউরেবল কটন রিপস্টপ ট্রাউজার।',
    category: 'baggy-pants',
    categoryName: 'Baggy & Cargo Pants',
    categoryNameBn: 'ব্যাগি ও কার্গো প্যান্ট',
    price: 1850,
    originalPrice: 2200,
    fabric: '100% Heavy Duty Cotton Ripstop',
    fabricBn: '১০০% হেভি ডিউটি কটন রিপস্টপ',
    gsm: 290,
    fitType: 'Baggy / Relaxed',
    fitTypeBn: 'ওয়াইড ব্যাগি ফিট উইথ কার্গো পকেট',
    images: [
      {
        id: 'img-3-1',
        url: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800&auto=format&fit=crop&q=80',
        alt: 'Tactical Utility Baggy Cargo Pants',
        isPrimary: true,
      },
      {
        id: 'img-3-2',
        url: 'https://images.unsplash.com/photo-1517445312882-bc9910d016b7?w=800&auto=format&fit=crop&q=80',
        alt: 'Tactical Cargo pocket details',
      },
    ],
    colors: [
      { name: 'Pure Black', nameBn: 'পিওর ব্ল্যাক', hex: '#0F172A' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    variants: [
      { id: 'v-3-s-blk', size: 'S', color: 'Pure Black', colorHex: '#0F172A', stock: 10, sku: 'RCK-CG03-S-BLK' },
      { id: 'v-3-m-blk', size: 'M', color: 'Pure Black', colorHex: '#0F172A', stock: 14, sku: 'RCK-CG03-M-BLK' },
      { id: 'v-3-l-blk', size: 'L', color: 'Pure Black', colorHex: '#0F172A', stock: 8, sku: 'RCK-CG03-L-BLK' },
      { id: 'v-3-xl-blk', size: 'XL', color: 'Pure Black', colorHex: '#0F172A', stock: 5, sku: 'RCK-CG03-XL-BLK' },
    ],
    measurements: [
      { size: 'S', waistInches: '28-30', hipInches: 42, thighInches: 26, lengthInches: 39.5, riseInches: 12.5 },
      { size: 'M', waistInches: '31-33', hipInches: 44, thighInches: 27, lengthInches: 40.5, riseInches: 13 },
      { size: 'L', waistInches: '34-36', hipInches: 46, thighInches: 28, lengthInches: 41.5, riseInches: 13.5 },
      { size: 'XL', waistInches: '37-39', hipInches: 48, thighInches: 29, lengthInches: 42, riseInches: 14 },
    ],
    isNewArrival: false,
    isBestSeller: true,
    isSale: true,
    tags: ['cargo', 'baggy', 'pants', 'ripstop', 'utility'],
    careInstructions: [
      'Machine wash cold with mild detergent',
      'Wash dark colors separately',
      'Hang dry away from direct scorching sunlight',
    ],
  },
  {
    id: 'prod-04',
    sku: 'RCK-AN-04',
    name: 'Neo Shinjuku Anime Oversized Graphic Tee',
    nameBn: 'নিও শিনজুকু অ্যানিমে ওভারসাইজড টি-শার্ট',
    slug: 'neo-shinjuku-anime-oversized-graphic-tee',
    description: 'Detailed Tokyo underground manga artwork rendered with vibrant multi-pass silkscreen printing. Features ribbed collar, reinforced twin stitching, and generous drop shoulder sleeves.',
    descriptionBn: 'টোকিও আন্ডারগ্রাউন্ড মাঙ্গা ইন্সপায়ার্ড আর্টওয়ার্ক এবং টেকসই হাই-রেজোলিউশন স্ক্রিনপ্রিন্ট।',
    category: 'anime-streetwear',
    categoryName: 'Anime Graphic Drops',
    categoryNameBn: 'অ্যানিমে গ্রাফিক ড্রপস',
    price: 1050,
    originalPrice: 1350,
    fabric: '230 GSM 100% Combed Compact Ring-Spun Cotton',
    fabricBn: '২৩০ জিএসএম ১০০% কম্বড কম্প্যাক্ট কটন',
    gsm: 230,
    fitType: 'Oversized',
    fitTypeBn: 'বক্সি ওভারসাইজড ফিট',
    images: [
      {
        id: 'img-4-1',
        url: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800&auto=format&fit=crop&q=80',
        alt: 'Neo Shinjuku Anime Graphic Tee on model',
        isPrimary: true,
      },
      {
        id: 'img-4-2',
        url: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80',
        alt: 'Graphic back print closeup',
      },
    ],
    colors: [
      { name: 'Washed Black', nameBn: 'ওয়াশড ব্ল্যাক', hex: '#1C1917' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    variants: [
      { id: 'v-4-s-wblk', size: 'S', color: 'Washed Black', colorHex: '#1C1917', stock: 11, sku: 'RCK-AN04-S-WBLK' },
      { id: 'v-4-m-wblk', size: 'M', color: 'Washed Black', colorHex: '#1C1917', stock: 16, sku: 'RCK-AN04-M-WBLK' },
      { id: 'v-4-l-wblk', size: 'L', color: 'Washed Black', colorHex: '#1C1917', stock: 12, sku: 'RCK-AN04-L-WBLK' },
      { id: 'v-4-xl-wblk', size: 'XL', color: 'Washed Black', colorHex: '#1C1917', stock: 0, sku: 'RCK-AN04-XL-WBLK' },
    ],
    measurements: [
      { size: 'S', chestInches: 42, bodyLengthInches: 28, shoulderWidthInches: 21, sleeveLengthInches: 9 },
      { size: 'M', chestInches: 45, bodyLengthInches: 29.5, shoulderWidthInches: 22, sleeveLengthInches: 9.5 },
      { size: 'L', chestInches: 47, bodyLengthInches: 30.5, shoulderWidthInches: 23, sleeveLengthInches: 10 },
      { size: 'XL', chestInches: 50, bodyLengthInches: 31.5, shoulderWidthInches: 24, sleeveLengthInches: 10.5 },
    ],
    isNewArrival: true,
    isBestSeller: false,
    isSale: true,
    tags: ['anime', 'graphic', 'oversized', 'streetwear', 'tokyo'],
    careInstructions: ['Hand wash cold or gentle machine cycle', 'Do not dry clean', 'Iron on reverse side'],
  },
  {
    id: 'prod-05',
    sku: 'RCK-OV-05',
    name: 'Acid Wash Acidic Horizon Heavy Tee',
    nameBn: 'অ্যাসিড ওয়াশ এসিডিক হরাইজন হেভি টি-শার্ট',
    slug: 'acid-wash-acidic-horizon-heavy-tee',
    description: 'Each piece is individually mineral-dyed and acid-washed in our Dhaka facility, giving every tee a 1-of-1 vintage look. Heavy 260 GSM fabric creates an authoritative streetwear drape.',
    descriptionBn: 'প্রতিটি পিস আলাদাভাবে মিনারেল ডাইড ও এসিড ওয়াশ করা। ২৬০ জিএসএম ড্রপ ফিট।',
    category: 'oversized-tees',
    categoryName: 'Oversized T-Shirts',
    categoryNameBn: 'ওভারসাইজড টি-শার্ট',
    price: 1250,
    originalPrice: 1500,
    fabric: '260 GSM Mineral Acid-Washed Cotton',
    fabricBn: '২৬০ জিএসএম মিনারেল এসিড-ওয়াশড কটন',
    gsm: 260,
    fitType: 'Oversized',
    fitTypeBn: 'ওভারসাইজড হেভি ড্রপ',
    images: [
      {
        id: 'img-5-1',
        url: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80',
        alt: 'Acid Wash Heavy Tee',
        isPrimary: true,
      },
    ],
    colors: [
      { name: 'Vintage Acid Grey', nameBn: 'ভিন্টেজ এসিড গ্রে', hex: '#4B5563' },
    ],
    sizes: ['M', 'L', 'XL'],
    variants: [
      { id: 'v-5-m-gry', size: 'M', color: 'Vintage Acid Grey', colorHex: '#4B5563', stock: 8, sku: 'RCK-OV05-M-GRY' },
      { id: 'v-5-l-gry', size: 'L', color: 'Vintage Acid Grey', colorHex: '#4B5563', stock: 10, sku: 'RCK-OV05-L-GRY' },
      { id: 'v-5-xl-gry', size: 'XL', color: 'Vintage Acid Grey', colorHex: '#4B5563', stock: 6, sku: 'RCK-OV05-XL-GRY' },
    ],
    isNewArrival: true,
    isBestSeller: true,
    isSale: false,
    tags: ['acid-wash', 'oversized', 'heavyweight', 'mineral-dye'],
  },
  {
    id: 'prod-06',
    sku: 'RCK-WL-06',
    name: 'Skater Wide-Leg Relaxed Denim Trouser',
    nameBn: 'স্কেটার ওয়াইড-লেগ রিল্যাক্সড ডেনিম ট্রাউজার',
    slug: 'skater-wide-leg-relaxed-denim-trouser',
    description: '14.5oz genuine washed denim constructed with clean wide legs that stack naturally over sneakers. Deep front slash pockets and customized ROCKS metal donut buttons.',
    descriptionBn: '১৪.৫ আউন্স প্রিমিয়াম ডেনিম দিয়ে তৈরি স্কেটার ওয়াইড-লেগ ট্রাউজার।',
    category: 'baggy-pants',
    categoryName: 'Baggy & Cargo Pants',
    categoryNameBn: 'ব্যাগি ও কার্গো প্যান্ট',
    price: 2150,
    originalPrice: 2600,
    fabric: '14.5oz 100% Cotton Denim',
    fabricBn: '১৪.৫ আউন্স ১০০% কটন ডেনিম',
    fitType: 'Wide Leg',
    fitTypeBn: 'ওয়াইড লেগ স্কেটার ড্রপ',
    images: [
      {
        id: 'img-6-1',
        url: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&auto=format&fit=crop&q=80',
        alt: 'Wide-Leg Relaxed Denim',
        isPrimary: true,
      },
    ],
    colors: [
      { name: 'Stonewashed Indigo', nameBn: 'স্টোনওয়াশড ইন্ডিগো', hex: '#1E3A8A' },
    ],
    sizes: ['S', 'M', 'L'],
    variants: [
      { id: 'v-6-s-ind', size: 'S', color: 'Stonewashed Indigo', colorHex: '#1E3A8A', stock: 6, sku: 'RCK-WL06-S-IND' },
      { id: 'v-6-m-ind', size: 'M', color: 'Stonewashed Indigo', colorHex: '#1E3A8A', stock: 12, sku: 'RCK-WL06-M-IND' },
      { id: 'v-6-l-ind', size: 'L', color: 'Stonewashed Indigo', colorHex: '#1E3A8A', stock: 9, sku: 'RCK-WL06-L-IND' },
    ],
    isNewArrival: false,
    isBestSeller: true,
    isSale: true,
    tags: ['denim', 'wide-leg', 'skater', 'baggy'],
  },
  {
    id: 'prod-07',
    sku: 'RCK-HD-07',
    name: 'Cobalt Horizon Boxy Zip-Up Hoodie',
    nameBn: 'কোবাল্ট হরাইজন বক্সি জিপ-আপ হুডি',
    slug: 'cobalt-horizon-boxy-zip-up-hoodie',
    description: 'Heavy metal YKK two-way zipper, boxy cropped waist cut, and 360 GSM combed cotton loopback fleece. Sky blue signature piping on the inner neck tape.',
    descriptionBn: 'প্রিমিয়াম ওয়াইকেকে টু-ওয়ে জিপারসহ ৩৬০ জিএসএম বক্সি জিপ-আপ হুডি।',
    category: 'hoodies',
    categoryName: 'Hoodies & Sweatshirts',
    categoryNameBn: 'হুডি ও সোয়েটশার্ট',
    price: 2450,
    originalPrice: 2950,
    fabric: '360 GSM Cotton Loopback Fleece',
    fabricBn: '৩৬০ জিএসএম কটন লুপব্যাক ফ্লিচ',
    gsm: 360,
    fitType: 'Oversized',
    fitTypeBn: 'বক্সি জিপ-আপ ফিট',
    images: [
      {
        id: 'img-7-1',
        url: 'https://images.unsplash.com/photo-1548883354-7622d03aca27?w=800&auto=format&fit=crop&q=80',
        alt: 'Cobalt Horizon Boxy Zip-Up Hoodie',
        isPrimary: true,
      },
    ],
    colors: [
      { name: 'Sky Electric', nameBn: 'স্কাই ইলেকট্রিক', hex: '#38BDF8' },
    ],
    sizes: ['M', 'L', 'XL'],
    variants: [
      { id: 'v-7-m-sky', size: 'M', color: 'Sky Electric', colorHex: '#38BDF8', stock: 7, sku: 'RCK-HD07-M-SKY' },
      { id: 'v-7-l-sky', size: 'L', color: 'Sky Electric', colorHex: '#38BDF8', stock: 11, sku: 'RCK-HD07-L-SKY' },
      { id: 'v-7-xl-sky', size: 'XL', color: 'Sky Electric', colorHex: '#38BDF8', stock: 4, sku: 'RCK-HD07-XL-SKY' },
    ],
    isNewArrival: true,
    isBestSeller: false,
    isSale: true,
    isLimitedEdition: true,
    tags: ['zip-up', 'hoodie', 'limited', 'sky-blue'],
  },
  {
    id: 'prod-08',
    sku: 'RCK-DS-08',
    name: 'Raw Dhaka Typography Drop Shoulder Tee',
    nameBn: 'র ঢাকা টাইপোগ্রাফি ড্রপ শোল্ডার টি-শার্ট',
    slug: 'raw-dhaka-typography-drop-shoulder-tee',
    description: 'Celebrating the raw grit of Dhaka city with bold bilingual typography (Bangla & English) on an oversized structured drop shoulder cut. Pure 240 GSM organic cotton.',
    descriptionBn: 'ঢাকার আর্বান ভাইব নিয়ে বাংলা ও ইংরেজি টাইপোগ্রাফির বিশেষ ড্রপ শোল্ডার টি-শার্ট।',
    category: 'drop-shoulder',
    categoryName: 'Drop Shoulder T-Shirts',
    categoryNameBn: 'ড্রপ শোল্ডার টি-শার্ট',
    price: 990,
    originalPrice: 1250,
    fabric: '240 GSM Organic Cotton',
    fabricBn: '২৪০ জিএসএম অর্গানিক কটন',
    gsm: 240,
    fitType: 'Drop Shoulder',
    fitTypeBn: 'ড্রপ শোল্ডার ফিট',
    images: [
      {
        id: 'img-8-1',
        url: 'https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?w=800&auto=format&fit=crop&q=80',
        alt: 'Raw Dhaka Typography Tee front',
        isPrimary: true,
      },
    ],
    colors: [
      { name: 'Off White', nameBn: 'অফ হোয়াইট', hex: '#F8FAFC' },
    ],
    sizes: ['S', 'M', 'L'],
    variants: [
      { id: 'v-8-s-owh', size: 'S', color: 'Off White', colorHex: '#F8FAFC', stock: 15, sku: 'RCK-DS08-S-OWH' },
      { id: 'v-8-m-owh', size: 'M', color: 'Off White', colorHex: '#F8FAFC', stock: 20, sku: 'RCK-DS08-M-OWH' },
      { id: 'v-8-l-owh', size: 'L', color: 'Off White', colorHex: '#F8FAFC', stock: 14, sku: 'RCK-DS08-L-OWH' },
    ],
    isNewArrival: true,
    isBestSeller: true,
    isSale: false,
    tags: ['drop-shoulder', 'dhaka', 'bilingual', 'typography'],
  },
  {
    id: 'prod-plus-01',
    sku: 'RCK-PLUS-01',
    name: 'Titan Heavyweight Boxy Drop Shoulder Tee (2X - 10X)',
    nameBn: 'টাইটান হেভিওয়েট বক্সি ড্রপ শোল্ডার টি-শার্ট (২X - ১০X)',
    slug: 'titan-heavyweight-boxy-drop-shoulder-tee-2x-10x',
    description: 'Engineered specifically for big streetwear fits from 2X to 10X. Constructed from 280 GSM ultra-dense combed cotton with double-needle collar reinforcing, relaxed extra-wide shoulder lines, and pre-shrunk silicone wash.',
    descriptionBn: '২X থেকে ১০X বডি ফিটের জন্য বিশেষভাবে ডিজাইন করা টাইটান ড্রপ শোল্ডার টি-শার্ট। ২৮০ জিএসএম আল্ট্রা-ডেন্স কটনে নিখুঁত ডাবল-স্টিচ ফিনিশিং।',
    category: 'plus-oversized',
    categoryName: 'Big Fits & Oversized (2X - 10X)',
    categoryNameBn: 'ওভারসাইজড প্লাস ফিট (২X - ১০X)',
    price: 1350,
    originalPrice: 1650,
    fabric: '280 GSM Compact Combed Cotton',
    fabricBn: '২৮০ জিএসএম কমপ্যাক্ট কম্বড কটন',
    gsm: 280,
    fitType: 'Oversized',
    fitTypeBn: 'বক্সি ড্রপ শোল্ডার (২X - ১০X)',
    images: [
      {
        id: 'img-plus-1-1',
        url: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80',
        alt: 'Titan Heavyweight Boxy Tee (2X-10X)',
        isPrimary: true,
      },
    ],
    colors: [
      { name: 'Onyx Black', nameBn: 'অনিক্স ব্ল্যাক', hex: '#111827' },
    ],
    sizes: ['2X', '3X', '4X', '5X', '6X', '7X', '8X', '9X', '10X'],
    variants: [
      { id: 'v-p1-2x', size: '2X', color: 'Onyx Black', colorHex: '#111827', stock: 15, sku: 'RCK-P01-2X-BLK' },
      { id: 'v-p1-3x', size: '3X', color: 'Onyx Black', colorHex: '#111827', stock: 15, sku: 'RCK-P01-3X-BLK' },
      { id: 'v-p1-4x', size: '4X', color: 'Onyx Black', colorHex: '#111827', stock: 15, sku: 'RCK-P01-4X-BLK' },
      { id: 'v-p1-5x', size: '5X', color: 'Onyx Black', colorHex: '#111827', stock: 15, sku: 'RCK-P01-5X-BLK' },
      { id: 'v-p1-6x', size: '6X', color: 'Onyx Black', colorHex: '#111827', stock: 12, sku: 'RCK-P01-6X-BLK' },
      { id: 'v-p1-7x', size: '7X', color: 'Onyx Black', colorHex: '#111827', stock: 12, sku: 'RCK-P01-7X-BLK' },
      { id: 'v-p1-8x', size: '8X', color: 'Onyx Black', colorHex: '#111827', stock: 10, sku: 'RCK-P01-8X-BLK' },
      { id: 'v-p1-9x', size: '9X', color: 'Onyx Black', colorHex: '#111827', stock: 10, sku: 'RCK-P01-9X-BLK' },
      { id: 'v-p1-10x', size: '10X', color: 'Onyx Black', colorHex: '#111827', stock: 10, sku: 'RCK-P01-10X-BLK' },
    ],
    isNewArrival: true,
    isBestSeller: true,
    isSale: false,
    tags: ['plus-size', 'oversized', '2x-10x', 'big-fits', 'heavyweight', 'streetwear'],
  },
  {
    id: 'prod-plus-02',
    sku: 'RCK-PLUS-02',
    name: 'Goliath French Terry Streetwear Hoodie (2X - 10X)',
    nameBn: 'গোলিয়াথ ফ্রেঞ্চ টেরি স্ট্রিটওয়্যার হুডি (২X - ১০X)',
    slug: 'goliath-french-terry-streetwear-hoodie-2x-10x',
    description: '400 GSM heavyweight French Terry fleece built with extra torso volume and expansive armholes for true 2X-10X silhouettes. Features a triple-panel deep hood and heavy-duty kangaroo pouch.',
    descriptionBn: '৪০০ জিএসএম প্রিমিয়াম ফ্রেঞ্চ টেরি দিয়ে তৈরি গোলিয়াথ ওভারসাইজড হুডি। ২X থেকে ১০X পর্যন্ত সব সাইজে সর্বোচ্চ আরাম ও আর্বান লুক।',
    category: 'plus-oversized',
    categoryName: 'Big Fits & Oversized (2X - 10X)',
    categoryNameBn: 'ওভারসাইজড প্লাস ফিট (২X - ১০X)',
    price: 2650,
    originalPrice: 3200,
    fabric: '400 GSM Brushed French Terry Fleece',
    fabricBn: '৪০০ জিএসএম ব্রাশড ফ্রেঞ্চ টেরি ফ্লিচ',
    gsm: 400,
    fitType: 'Oversized',
    fitTypeBn: 'ওভারসাইজড হুডি (২X - ১০X)',
    images: [
      {
        id: 'img-plus-2-1',
        url: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80',
        alt: 'Goliath French Terry Hoodie (2X-10X)',
        isPrimary: true,
      },
    ],
    colors: [
      { name: 'Deep Pitch Black', nameBn: 'ডিপ পিচ ব্ল্যাক', hex: '#0F172A' },
    ],
    sizes: ['2X', '3X', '4X', '5X', '6X', '7X', '8X', '9X', '10X'],
    variants: [
      { id: 'v-p2-2x', size: '2X', color: 'Deep Pitch Black', colorHex: '#0F172A', stock: 12, sku: 'RCK-P02-2X-BLK' },
      { id: 'v-p2-3x', size: '3X', color: 'Deep Pitch Black', colorHex: '#0F172A', stock: 14, sku: 'RCK-P02-3X-BLK' },
      { id: 'v-p2-4x', size: '4X', color: 'Deep Pitch Black', colorHex: '#0F172A', stock: 12, sku: 'RCK-P02-4X-BLK' },
      { id: 'v-p2-5x', size: '5X', color: 'Deep Pitch Black', colorHex: '#0F172A', stock: 10, sku: 'RCK-P02-5X-BLK' },
      { id: 'v-p2-6x', size: '6X', color: 'Deep Pitch Black', colorHex: '#0F172A', stock: 10, sku: 'RCK-P02-6X-BLK' },
      { id: 'v-p2-7x', size: '7X', color: 'Deep Pitch Black', colorHex: '#0F172A', stock: 8, sku: 'RCK-P02-7X-BLK' },
      { id: 'v-p2-8x', size: '8X', color: 'Deep Pitch Black', colorHex: '#0F172A', stock: 8, sku: 'RCK-P02-8X-BLK' },
      { id: 'v-p2-9x', size: '9X', color: 'Deep Pitch Black', colorHex: '#0F172A', stock: 6, sku: 'RCK-P02-9X-BLK' },
      { id: 'v-p2-10x', size: '10X', color: 'Deep Pitch Black', colorHex: '#0F172A', stock: 6, sku: 'RCK-P02-10X-BLK' },
    ],
    isNewArrival: true,
    isBestSeller: true,
    isSale: false,
    tags: ['hoodie', 'plus-size', '2x-10x', 'winter', 'heavyweight'],
  },
  {
    id: 'prod-plus-03',
    sku: 'RCK-PLUS-03',
    name: 'Colossus Utility Baggy Cargo Trousers (2X - 10X)',
    nameBn: 'কলোসাস ইউটিলিটি ব্যাগি কার্গো ট্রাউজার্স (২X - ১০X)',
    slug: 'colossus-utility-baggy-cargo-trousers-2x-10x',
    description: 'Heavyweight 100% cotton canvas with full elastic waistband, custom braided drawcords, and 6 spacious 3D bellows pockets. Cut with extra hip and thigh clearance from 2X to 10X.',
    descriptionBn: '১০০% হেভিওয়েট কটন ক্যানভাস কার্গো প্যান্ট। ইলাস্টিক ড্রস্ট্রিং ওয়েস্ট ও প্রশস্ত কাটিং যা ২X থেকে ১০X সাইজের জন্য অত্যন্ত আরামদায়ক।',
    category: 'plus-oversized',
    categoryName: 'Big Fits & Oversized (2X - 10X)',
    categoryNameBn: 'ওভারসাইজড প্লাস ফিট (২X - ১০X)',
    price: 2290,
    originalPrice: 2750,
    fabric: '100% Cotton Heavyweight Canvas',
    fabricBn: '১০০% কটন হেভিওয়েট ক্যানভাস',
    fitType: 'Baggy / Relaxed',
    fitTypeBn: 'ওয়াইড লেগ ব্যাগি (২X - ১০X)',
    images: [
      {
        id: 'img-plus-3-1',
        url: 'https://images.unsplash.com/photo-1517445312882-bc9910d016b7?w=800&auto=format&fit=crop&q=80',
        alt: 'Colossus Utility Cargo (2X-10X)',
        isPrimary: true,
      },
    ],
    colors: [
      { name: 'Stealth Black', nameBn: 'স্টেলথ ব্ল্যাক', hex: '#111827' },
    ],
    sizes: ['2X', '3X', '4X', '5X', '6X', '7X', '8X', '9X', '10X'],
    variants: [
      { id: 'v-p3-2x', size: '2X', color: 'Stealth Black', colorHex: '#111827', stock: 12, sku: 'RCK-P03-2X-BLK' },
      { id: 'v-p3-3x', size: '3X', color: 'Stealth Black', colorHex: '#111827', stock: 15, sku: 'RCK-P03-3X-BLK' },
      { id: 'v-p3-4x', size: '4X', color: 'Stealth Black', colorHex: '#111827', stock: 12, sku: 'RCK-P03-4X-BLK' },
      { id: 'v-p3-5x', size: '5X', color: 'Stealth Black', colorHex: '#111827', stock: 10, sku: 'RCK-P03-5X-BLK' },
      { id: 'v-p3-6x', size: '6X', color: 'Stealth Black', colorHex: '#111827', stock: 10, sku: 'RCK-P03-6X-BLK' },
      { id: 'v-p3-7x', size: '7X', color: 'Stealth Black', colorHex: '#111827', stock: 8, sku: 'RCK-P03-7X-BLK' },
      { id: 'v-p3-8x', size: '8X', color: 'Stealth Black', colorHex: '#111827', stock: 8, sku: 'RCK-P03-8X-BLK' },
      { id: 'v-p3-9x', size: '9X', color: 'Stealth Black', colorHex: '#111827', stock: 6, sku: 'RCK-P03-9X-BLK' },
      { id: 'v-p3-10x', size: '10X', color: 'Stealth Black', colorHex: '#111827', stock: 6, sku: 'RCK-P03-10X-BLK' },
    ],
    isNewArrival: false,
    isBestSeller: true,
    isSale: false,
    tags: ['cargo', 'plus-size', '2x-10x', 'baggy', 'utility'],
  },
  {
    id: 'prod-plus-04',
    sku: 'RCK-PLUS-04',
    name: 'Cyber Oni Anime Oversized Drop Tee (2X - 10X)',
    nameBn: 'সাইবার ওনি অ্যানিমে ওভারসাইজড ড্রপ টি-শার্ট (২X - ১০X)',
    slug: 'cyber-oni-anime-oversized-drop-tee-2x-10x',
    description: 'High-density Japanese Cyberpunk silkscreen artwork printed seamlessly on our 2X to 10X oversized drop canvas. 260 GSM combed cotton with side seam reinforcement.',
    descriptionBn: 'জাপানিজ সাইবারপাংক অ্যানিমে গ্রাফিক্স প্রিন্টেড ড্রপ শোল্ডার টি-শার্ট। ২X থেকে ১০X এর জন্য আকর্ষণীয় স্ট্রিট ড্রপ ফিট।',
    category: 'plus-oversized',
    categoryName: 'Big Fits & Oversized (2X - 10X)',
    categoryNameBn: 'ওভারসাইজড প্লাস ফিট (২X - ১০X)',
    price: 1390,
    originalPrice: 1700,
    fabric: '260 GSM Combed Compact Cotton',
    fabricBn: '২৬০ জিএসএম কম্বড কমপ্যাক্ট কটন',
    gsm: 260,
    fitType: 'Oversized',
    fitTypeBn: 'ড্রপ শোল্ডার (২X - ১০X)',
    images: [
      {
        id: 'img-plus-4-1',
        url: 'https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?w=800&auto=format&fit=crop&q=80',
        alt: 'Cyber Oni Anime Oversized Drop Tee (2X-10X)',
        isPrimary: true,
      },
    ],
    colors: [
      { name: 'Washed Black', nameBn: 'ওয়াশড ব্ল্যাক', hex: '#1C1917' },
    ],
    sizes: ['2X', '3X', '4X', '5X', '6X', '7X', '8X', '9X', '10X'],
    variants: [
      { id: 'v-p4-2x', size: '2X', color: 'Washed Black', colorHex: '#1C1917', stock: 15, sku: 'RCK-P04-2X-WBLK' },
      { id: 'v-p4-3x', size: '3X', color: 'Washed Black', colorHex: '#1C1917', stock: 15, sku: 'RCK-P04-3X-WBLK' },
      { id: 'v-p4-4x', size: '4X', color: 'Washed Black', colorHex: '#1C1917', stock: 15, sku: 'RCK-P04-4X-WBLK' },
      { id: 'v-p4-5x', size: '5X', color: 'Washed Black', colorHex: '#1C1917', stock: 12, sku: 'RCK-P04-5X-WBLK' },
      { id: 'v-p4-6x', size: '6X', color: 'Washed Black', colorHex: '#1C1917', stock: 12, sku: 'RCK-P04-6X-WBLK' },
      { id: 'v-p4-7x', size: '7X', color: 'Washed Black', colorHex: '#1C1917', stock: 10, sku: 'RCK-P04-7X-WBLK' },
      { id: 'v-p4-8x', size: '8X', color: 'Washed Black', colorHex: '#1C1917', stock: 10, sku: 'RCK-P04-8X-WBLK' },
      { id: 'v-p4-9x', size: '9X', color: 'Washed Black', colorHex: '#1C1917', stock: 8, sku: 'RCK-P04-9X-WBLK' },
      { id: 'v-p4-10x', size: '10X', color: 'Washed Black', colorHex: '#1C1917', stock: 8, sku: 'RCK-P04-10X-WBLK' },
    ],
    isNewArrival: true,
    isBestSeller: false,
    isSale: true,
    tags: ['anime', 'plus-size', '2x-10x', 'oversized', 'cyberpunk'],
  },
];

export const SAMPLE_SIZE_GUIDES: Record<string, SizeGuideSpec> = {
  'drop-shoulder': {
    categorySlug: 'drop-shoulder',
    title: 'Drop Shoulder T-Shirt Size Guide',
    titleBn: 'ড্রপ শোল্ডার টি-শার্ট সাইজ গাইড',
    description: 'Our drop shoulder tees feature extended shoulders and a relaxed drape. For an intended streetwear oversized fit, order your normal size. For a tighter fit, size down.',
    descriptionBn: 'আমাদের ড্রপ শোল্ডার টি-শার্টগুলো স্বাভাবিকভাবেই ড্রপ ফিট। সাধারণ সাইজটিই পারফেক্ট ড্রপ লুক দিবে।',
    columns: [
      { key: 'size', label: 'Size', labelBn: 'সাইজ', unit: '' },
      { key: 'chest', label: 'Chest (Inches)', labelBn: 'বুকের মাপ (ইঞ্চি)', unit: 'in' },
      { key: 'length', label: 'Length (Inches)', labelBn: 'দৈর্ঘ্য (ইঞ্চি)', unit: 'in' },
      { key: 'shoulder', label: 'Shoulder (Inches)', labelBn: 'কাধ (ইঞ্চি)', unit: 'in' },
      { key: 'sleeve', label: 'Sleeve (Inches)', labelBn: 'হাতা (ইঞ্চি)', unit: 'in' },
    ],
    rows: [
      { size: 'S', chest: '42"', length: '28"', shoulder: '20.5"', sleeve: '9"' },
      { size: 'M', chest: '44"', length: '29"', shoulder: '21.5"', sleeve: '9.5"' },
      { size: 'L', chest: '46"', length: '30"', shoulder: '22.5"', sleeve: '10"' },
      { size: 'XL', chest: '48"', length: '31"', shoulder: '23.5"', sleeve: '10.5"' },
      { size: 'XXL', chest: '50"', length: '32"', shoulder: '24.5"', sleeve: '11"' },
    ],
    tips: [
      'Chest is measured 1 inch below armhole across flat shirt and doubled.',
      'Length is measured from the highest point of the shoulder down to the bottom hem.',
      'All garments are pre-shrunk, minor variance +/- 0.5 inches is normal.',
    ],
    tipsBn: [
      'বুকের মাপ ফ্লাট টি-শার্টের বগলের ১ ইঞ্চি নিচ থেকে পরিমাপ করা হয়েছে।',
      'দৈর্ঘ্য কাধের উঁচু অংশ থেকে নিচের প্রান্ত পর্যন্ত মাপা।',
      'কাপড়গুলো প্রি-ওয়াশড তাই ধোয়ার পর সংকুচিত হয় না।',
    ],
  },
  'hoodies': {
    categorySlug: 'hoodies',
    title: 'Hoodie & Sweatshirt Size Guide',
    titleBn: 'হুডি ও সোয়েটশার্ট সাইজ গাইড',
    description: 'Crafted in 380 GSM fleece with spacious boxy chest and relaxed arms to comfortably layer over tees.',
    descriptionBn: '৩৮০ জিএসএম ফ্লিচ হুডির জন্য রিল্যাক্সড মেজারমেন্ট।',
    columns: [
      { key: 'size', label: 'Size', labelBn: 'সাইজ', unit: '' },
      { key: 'chest', label: 'Chest', labelBn: 'বুকের মাপ', unit: 'in' },
      { key: 'length', label: 'Length', labelBn: 'দৈর্ঘ্য', unit: 'in' },
      { key: 'shoulder', label: 'Shoulder', labelBn: 'কাধ', unit: 'in' },
      { key: 'sleeve', label: 'Sleeve', labelBn: 'হাতা', unit: 'in' },
    ],
    rows: [
      { size: 'M', chest: '46"', length: '28"', shoulder: '23"', sleeve: '25"' },
      { size: 'L', chest: '49"', length: '29.5"', shoulder: '24"', sleeve: '25.5"' },
      { size: 'XL', chest: '52"', length: '31"', shoulder: '25"', sleeve: '26"' },
      { size: 'XXL', chest: '55"', length: '32"', shoulder: '26"', sleeve: '26.5"' },
    ],
    tips: [
      'Hoodies have generous room for inner layering.',
      'Double lined hood adds structure and keeps its shape.',
    ],
    tipsBn: [
      'ভেতরে টি-শার্ট পরার জন্য হুডিতে যথেষ্ট অতিরিক্ত জায়গা রাখা হয়েছে।',
      'ডাবল লেইয়ার্ড হুড সবসময় নিখুঁত শেপ ধরে রাখে।',
    ],
  },
  'baggy-pants': {
    categorySlug: 'baggy-pants',
    title: 'Baggy & Cargo Pants Size Guide',
    titleBn: 'ব্যাগি ও কার্গো প্যান্ট সাইজ গাইড',
    description: 'Designed with an elastic waist or inner drawcord for flexibility across waist sizes.',
    descriptionBn: 'ইলাস্টিক কোমর ও ড্রকর্ড থাকায় সহজে সাইজ এডজাস্ট করা যায়।',
    columns: [
      { key: 'size', label: 'Size', labelBn: 'সাইজ', unit: '' },
      { key: 'waist', label: 'Waist', labelBn: 'কোমর', unit: 'in' },
      { key: 'hip', label: 'Hip', labelBn: 'হিপ', unit: 'in' },
      { key: 'thigh', label: 'Thigh', labelBn: 'থাই', unit: 'in' },
      { key: 'length', label: 'Length', labelBn: 'লম্বা', unit: 'in' },
    ],
    rows: [
      { size: 'S', waist: '28" - 30"', hip: '42"', thigh: '26"', length: '39.5"' },
      { size: 'M', waist: '31" - 33"', hip: '44"', thigh: '27"', length: '40.5"' },
      { size: 'L', waist: '34" - 36"', hip: '46"', thigh: '28"', length: '41.5"' },
      { size: 'XL', waist: '37" - 39"', hip: '48"', thigh: '29"', length: '42.0"' },
    ],
    tips: [
      'Ankle bungees can be cinched for a tapered look or left open for a wide-leg drape.',
      'Measure your waist where you normally wear your streetwear pants.',
    ],
    tipsBn: [
      'গোড়ালির ড্রস্ট্রিং টেনে টেপার্ড লুক অথবা খুলে ওয়াইড-লেগ ফ্লো রাখা যাবে।',
      'আপনার স্বাভাবিক ট্রাউজার পরার অবস্থানে কোমর মেপে সাইজ নির্বাচন করুন।',
    ],
  },
  'plus-oversized': {
    categorySlug: 'plus-oversized',
    title: 'Big Fits & Oversized (2X - 10X) Size Guide',
    titleBn: 'ওভারসাইজড প্লাস ফিট (২X - ১০X) সাইজ গাইড',
    description: 'Precision engineered for 2X through 10X bodies with reinforced double-needle seams, broader chest widths, and relaxed boxy drape.',
    descriptionBn: '২X থেকে ১০X বডি ফ্রেমের জন্য বিশেষভাবে প্রস্তুত। বড় বুকের মাপ, মজবুত স্টিচ ও স্বাচ্ছন্দ্যময় বক্সি ফিট।',
    columns: [
      { key: 'size', label: 'Size', labelBn: 'সাইজ', unit: '' },
      { key: 'chest', label: 'Chest (Inches)', labelBn: 'বুকের মাপ (ইঞ্চি)', unit: 'in' },
      { key: 'length', label: 'Length (Inches)', labelBn: 'দৈর্ঘ্য (ইঞ্চি)', unit: 'in' },
      { key: 'shoulder', label: 'Shoulder (Inches)', labelBn: 'কাধ (ইঞ্চি)', unit: 'in' },
      { key: 'sleeve', label: 'Sleeve (Inches)', labelBn: 'হাতা (ইঞ্চি)', unit: 'in' },
    ],
    rows: [
      { size: '2X', chest: '52"', length: '32"', shoulder: '25.5"', sleeve: '11"' },
      { size: '3X', chest: '56"', length: '33"', shoulder: '26.5"', sleeve: '11.5"' },
      { size: '4X', chest: '60"', length: '34"', shoulder: '27.5"', sleeve: '12"' },
      { size: '5X', chest: '64"', length: '35"', shoulder: '28.5"', sleeve: '12.5"' },
      { size: '6X', chest: '68"', length: '36"', shoulder: '29.5"', sleeve: '13"' },
      { size: '7X', chest: '72"', length: '36.5"', shoulder: '30.5"', sleeve: '13"' },
      { size: '8X', chest: '76"', length: '37"', shoulder: '31.5"', sleeve: '13.5"' },
      { size: '9X', chest: '80"', length: '37.5"', shoulder: '32.5"', sleeve: '13.5"' },
      { size: '10X', chest: '84"', length: '38"', shoulder: '33.5"', sleeve: '14"' },
    ],
    tips: [
      'Chest is measured around the fullest part of your chest with 2-3 inches ease for an intended streetwear drape.',
      'Constructed with 280+ GSM combed cotton with high tensile thread to prevent distortion.',
    ],
    tipsBn: [
      'বুকের মাপ ফিতার সাহায্যে স্বাভাবিকভাবে মাপুন। ড্রপ ফিটের জন্য ২-৩ ইঞ্চি ছাড় রাখা আছে।',
      '২৮০+ জিএসএম প্রিমিয়াম কটনে তৈরি হওয়ায় দীর্ঘ ব্যবহারে আকার নষ্ট হয় না।',
    ],
  },
};

/**
 * Service Abstraction Class for Part 1 & Part 2 Backend Ready
 */
export function deriveStorefrontProductOptions(p: any): {
  variants: any[];
  colors: { name: string; nameBn?: string; hex: string }[];
  sizes: any[];
  needsManualHexColors?: string[];
} {
  const rawVariants = Array.isArray(p?.variants) ? p.variants : [];
  const activeVariants = rawVariants.filter(
    (v: any) => v && typeof v === 'object' && v.active !== false
  );
  const sourceVariants =
    activeVariants.length > 0
      ? activeVariants
      : rawVariants.filter((v: any) => v && typeof v === 'object');

  const existingColorsRaw = Array.isArray(p?.availableColors) && p.availableColors.length > 0
    ? p.availableColors
    : Array.isArray(p?.colors)
    ? p.colors
    : [];

  const needsManualHexSet = new Set<string>();

  const existingColors: { name: string; nameBn?: string; hex: string }[] = existingColorsRaw
    .filter((c: any) => c !== null && c !== undefined)
    .map((c: any) => {
      const name =
        typeof c === 'string'
          ? c.trim() || 'Standard'
          : typeof c?.name === 'string' && c.name.trim()
          ? c.name.trim()
          : 'Standard';
      const rawHex = typeof c === 'object' && typeof c?.hex === 'string' ? c.hex.trim() : undefined;
      const resolved = resolveMostCommonHexForColor(name, [rawHex], rawHex);
      if (resolved.needsManualHex) {
        needsManualHexSet.add(name);
      }
      return {
        name,
        ...(typeof c === 'object' && typeof c?.nameBn === 'string' && c.nameBn.trim()
          ? { nameBn: c.nameBn.trim() }
          : {}),
        hex: resolved.hex,
      };
    });

  const existingSizesRaw = Array.isArray(p?.availableSizes) && p.availableSizes.length > 0
    ? p.availableSizes
    : Array.isArray(p?.sizes)
    ? p.sizes
    : [];

  const existingSizes = existingSizesRaw
    .filter((s: any) => typeof s === 'string' && s.trim())
    .map((s: string) => s.trim());

  if (sourceVariants.length > 0) {
    const seenSizes = new Set<string>();
    const derivedSizes: string[] = [];
    for (const v of sourceVariants) {
      const sz = typeof v.size === 'string' ? v.size.trim() : '';
      if (sz && !seenSizes.has(sz)) {
        seenSizes.add(sz);
        derivedSizes.push(sz);
      }
    }

    // Group variants by lowercase color name to resolve the most common valid hex
    const colorHexesByKey = new Map<string, (string | undefined)[]>();
    for (const v of sourceVariants) {
      const colName = typeof v.color === 'string' && v.color.trim() ? v.color.trim() : 'Standard';
      const key = colName.toLowerCase();
      const rawHex = typeof v.colorHex === 'string' && v.colorHex.trim() ? v.colorHex.trim() : undefined;
      if (!colorHexesByKey.has(key)) {
        colorHexesByKey.set(key, [rawHex]);
      } else {
        colorHexesByKey.get(key)!.push(rawHex);
      }
    }

    const seenColorKeys = new Set<string>();
    const derivedColors: { name: string; nameBn?: string; hex: string }[] = [];
    const resolvedHexByKey = new Map<string, string>();
    const manualHexColors: string[] = [];

    for (const v of sourceVariants) {
      const colName = typeof v.color === 'string' && v.color.trim() ? v.color.trim() : 'Standard';
      const key = colName.toLowerCase();
      if (!seenColorKeys.has(key)) {
        seenColorKeys.add(key);
        const existingMatch = existingColors.find((ec) => ec.name.toLowerCase() === key);
        const resolved = resolveMostCommonHexForColor(
          colName,
          colorHexesByKey.get(key) || [v.colorHex],
          existingMatch?.hex
        );
        resolvedHexByKey.set(key, resolved.hex);
        if (resolved.needsManualHex) {
          manualHexColors.push(colName);
        }
        derivedColors.push({
          name: colName,
          ...(existingMatch?.nameBn ? { nameBn: existingMatch.nameBn } : {}),
          hex: resolved.hex,
        });
      }
    }

    return {
      variants: sourceVariants.map((v: any, i: number) => {
        const colName = typeof v.color === 'string' && v.color.trim() ? v.color.trim() : 'Standard';
        const unifiedHex = resolvedHexByKey.get(colName.toLowerCase()) || '#111827';
        return {
          ...v,
          id: v.id || v.variantId || `v-${p?.id || 'prod'}-${i}`,
          variantId: v.variantId || v.id || `v-${p?.id || 'prod'}-${i}`,
          size: typeof v.size === 'string' && v.size.trim() ? v.size.trim() : 'M',
          color: colName,
          colorHex: unifiedHex,
          stock: typeof v.stock === 'number' && !isNaN(v.stock) ? Math.max(0, v.stock) : 0,
        };
      }),
      colors: derivedColors.length > 0 ? derivedColors : existingColors,
      sizes: derivedSizes.length > 0 ? derivedSizes : existingSizes,
      ...(manualHexColors.length > 0 ? { needsManualHexColors: manualHexColors } : {}),
    };
  }

  return {
    variants: [],
    colors: existingColors,
    sizes: existingSizes,
    ...(needsManualHexSet.size > 0
      ? { needsManualHexColors: Array.from(needsManualHexSet) }
      : {}),
  };
}

export function formatProduct(p: any, idx: number = 0): Product {
  const safeP = p && typeof p === 'object' ? p : {};
  const { variants, colors, sizes, needsManualHexColors } = deriveStorefrontProductOptions(safeP);

  const sanitizedRawImages = Array.isArray(safeP.images)
    ? safeP.images
        .map((img: any, i: number) => {
          const rawUrl = typeof img === 'string' ? img : img?.url;
          const cleanUrl = normalizeExistingImageUrl(rawUrl);
          if (!cleanUrl) return null;
          return typeof img === 'string'
            ? { id: `img-${i}`, url: cleanUrl, alt: safeP.name || 'Product', isPrimary: i === 0 }
            : { ...img, id: img.id || `img-${i}`, url: cleanUrl, alt: img.alt || safeP.name || 'Product' };
        })
        .filter(Boolean)
    : [];

  const cleanThumb = normalizeExistingImageUrl(safeP.thumbnail);
  const images =
    sanitizedRawImages.length > 0
      ? sanitizedRawImages
      : [
          {
            id: 'img-thumb',
            url:
              cleanThumb ||
              'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800',
            alt: safeP.name || 'Product',
            isPrimary: true,
          },
        ];

  const colorImages = normalizeColorImagesMap(
    safeP.colorImages,
    safeP.images,
    colors.map((c) => c.name),
    true
  );

  const needsImageMigration = Boolean(
    safeP.needsImageMigration || productHasBase64Images(safeP)
  );

  return {
    id: safeP.id || safeP.slug || `prod-${idx}`,
    sku: safeP.sku || `RCK-${idx}`,
    name: safeP.name || 'Streetwear Product',
    nameBn: safeP.nameBn || safeP.name || 'স্ট্রিটওয়্যার পণ্য',
    slug:
      safeP.slug && safeP.slug.trim()
        ? safeP.slug
        : safeP.id
        ? `product-${safeP.id.replace('prod-', '')}`
        : `product-${idx}`,
    description: safeP.description || '',
    descriptionBn: safeP.descriptionBn || safeP.description || '',
    category:
      safeP.category ||
      (typeof safeP.categoryId === 'string'
        ? safeP.categoryId.replace('cat-', '')
        : 'drop-shoulder'),
    categoryName: safeP.categoryName || 'Drop Shoulder T-Shirts',
    categoryNameBn: safeP.categoryNameBn || safeP.categoryName || 'ড্রপ শোল্ডার টি-শার্ট',
    price:
      typeof safeP.price === 'number'
        ? safeP.price
        : typeof safeP.basePrice === 'number'
        ? safeP.basePrice
        : 1250,
    originalPrice:
      typeof safeP.originalPrice === 'number'
        ? safeP.originalPrice
        : typeof safeP.compareAtPrice === 'number'
        ? safeP.compareAtPrice
        : undefined,
    fabric: safeP.fabric || '100% Combed Cotton',
    fabricBn: safeP.fabricBn || safeP.fabric || '১০০% কম্বড কটন',
    gsm: safeP.gsm || 240,
    fitType: safeP.fitType || 'Oversized / Drop Shoulder',
    isNewArrival: Boolean(
      safeP.isNewArrival ||
        safeP.newArrival ||
        (safeP.createdAt &&
          Date.now() - new Date(safeP.createdAt).getTime() < 30 * 24 * 60 * 60 * 1000)
    ),
    isBestSeller: Boolean(safeP.isBestSeller || safeP.bestseller),
    isSale: Boolean(
      safeP.isSale || (safeP.compareAtPrice && safeP.compareAtPrice > safeP.basePrice)
    ),
    advanceAmount:
      typeof safeP.advanceAmount === 'number'
        ? safeP.advanceAmount
        : safeP.advanceAmount
        ? Number(safeP.advanceAmount)
        : 0,
    sizes,
    colors,
    ...(needsManualHexColors && needsManualHexColors.length > 0 ? { needsManualHexColors } : {}),
    ...(needsImageMigration ? { needsImageMigration: true } : {}),
    variants,
    images,
    colorImages,
    rating:
      typeof safeP.reviewCount === 'number' &&
      safeP.reviewCount > 0 &&
      typeof safeP.rating === 'number' &&
      safeP.rating > 0
        ? Number(safeP.rating.toFixed(1))
        : 0,
    reviewCount:
      typeof safeP.reviewCount === 'number' && safeP.reviewCount > 0
        ? Math.floor(safeP.reviewCount)
        : 0,
    tags: Array.isArray(safeP.tags) ? safeP.tags : ['streetwear'],
  };
}

export class ProductService {
  static async getProducts(params?: {
    category?: string;
    search?: string;
    size?: string;
    color?: string;
    minPrice?: number;
    maxPrice?: number;
    isSale?: boolean;
    isNewArrival?: boolean;
    isBestSeller?: boolean;
    sort?: 'newest' | 'price-asc' | 'price-desc' | 'name' | 'best-selling' | 'discount';
  }): Promise<Product[]> {
    try {
      const q = new URLSearchParams();
      if (params?.category && params.category !== 'all') q.set('category', params.category);
      if (params?.search) q.set('search', params.search);
      if (params?.sort) q.set('sort', params.sort);
      if (params?.minPrice !== undefined) q.set('minPrice', params.minPrice.toString());
      if (params?.maxPrice !== undefined) q.set('maxPrice', params.maxPrice.toString());

      const res = await fetch(`/api/products?${q.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.products)) {
          let list: Product[] = data.products.map(formatProduct);
          if (params?.size) {
            list = list.filter((p) => p.sizes && p.sizes.includes(params.size as any));
          }
          if (params?.color) {
            list = list.filter((p) => p.colors && p.colors.some((c) => c.name.toLowerCase() === params.color?.toLowerCase()));
          }
          if (params?.isSale) {
            list = list.filter((p) => p.isSale || (p.originalPrice && p.originalPrice > p.price));
          }
          if (params?.isNewArrival) {
            list = list.filter((p) => p.isNewArrival);
          }
          if (params?.isBestSeller) {
            list = list.filter((p) => p.isBestSeller);
          }
          return list;
        }
      }
    } catch {
      // Graceful fallback to static fixture only if network completely fails
    }

    let list = [...SAMPLE_PRODUCTS];

    if (params?.category && params.category !== 'all') {
      list = list.filter((p) => p.category === params.category || p.tags.includes(params.category!));
    }

    if (params?.search && params.search.trim() !== '') {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.nameBn && p.nameBn.includes(q)) ||
          p.tags.some((t) => t.toLowerCase().includes(q)) ||
          p.categoryName.toLowerCase().includes(q)
      );
    }

    if (params?.size) {
      list = list.filter((p) => p.sizes.includes(params.size as any));
    }

    if (params?.color) {
      list = list.filter((p) => p.colors.some((c) => c.name.toLowerCase() === params.color?.toLowerCase()));
    }

    if (params?.minPrice !== undefined) {
      list = list.filter((p) => p.price >= params.minPrice!);
    }

    if (params?.maxPrice !== undefined) {
      list = list.filter((p) => p.price <= params.maxPrice!);
    }

    if (params?.isSale) {
      list = list.filter((p) => p.isSale || (p.originalPrice && p.originalPrice > p.price));
    }

    if (params?.isNewArrival) {
      list = list.filter((p) => p.isNewArrival);
    }

    if (params?.isBestSeller) {
      list = list.filter((p) => p.isBestSeller);
    }

    // Sorting
    switch (params?.sort) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'name':
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'best-selling':
        list.sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0));
        break;
      case 'discount':
        list.sort((a, b) => {
          const discA = a.originalPrice ? ((a.originalPrice - a.price) / a.originalPrice) : 0;
          const discB = b.originalPrice ? ((b.originalPrice - b.price) / b.originalPrice) : 0;
          return discB - discA;
        });
        break;
      case 'newest':
      default:
        break;
    }

    return list;
  }

  static async getProductBySlug(slug: string): Promise<Product | null> {
    const cleanSlug = (slug || '').trim();
    if (!cleanSlug) return null;
    let decoded = cleanSlug;
    try {
      decoded = decodeURIComponent(cleanSlug).trim();
    } catch {}

    // 1. Try direct API endpoint lookup by cleanSlug
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(cleanSlug)}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.product) return formatProduct(data.product);
      }
    } catch {}

    // 2. Try direct API endpoint lookup by decoded if different
    if (decoded !== cleanSlug) {
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(decoded)}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.product) return formatProduct(data.product);
        }
      } catch {}
    }

    // 3. Fallback: fetch all active products from DB and match flexibly
    try {
      const all = await this.getProducts();
      const lower = cleanSlug.toLowerCase();
      const decodedLower = decoded.toLowerCase();
      const cleanAlpha = lower.replace(/[^a-z0-9]/g, '');

      // Direct exact match
      const exactMatch = all.find(
        (p) =>
          (p.slug && (p.slug.toLowerCase() === lower || p.slug.toLowerCase() === decodedLower)) ||
          (p.id && (p.id.toLowerCase() === lower || p.id.toLowerCase() === decodedLower)) ||
          (p.sku && (p.sku.toLowerCase() === lower || p.sku.toLowerCase() === decodedLower)) ||
          (p.name && (p.name.toLowerCase() === lower || p.name.toLowerCase() === decodedLower)) ||
          (p.nameBn && (p.nameBn === cleanSlug || p.nameBn === decoded))
      );
      if (exactMatch) return exactMatch;

      // Partial / fuzzy match
      const fuzzyMatch = all.find((p) => {
        const pSlug = (p.slug || '').toLowerCase();
        const pId = (p.id || '').toLowerCase();
        const pName = (p.name || '').toLowerCase();
        const pSlugAlpha = pSlug.replace(/[^a-z0-9]/g, '');
        const pNameAlpha = pName.replace(/[^a-z0-9]/g, '');

        return (
          pSlug.includes(lower) ||
          lower.includes(pSlug) ||
          pSlug.includes(decodedLower) ||
          decodedLower.includes(pSlug) ||
          (cleanAlpha && pSlugAlpha.includes(cleanAlpha)) ||
          (cleanAlpha && cleanAlpha.includes(pSlugAlpha)) ||
          (cleanAlpha && pNameAlpha.includes(cleanAlpha)) ||
          (cleanAlpha && cleanAlpha.includes(pNameAlpha)) ||
          pId.replace(/^prod-/, '') === lower.replace(/^prod-/, '')
        );
      });
      if (fuzzyMatch) return fuzzyMatch;
    } catch {}

    return SAMPLE_PRODUCTS.find((p) => p.slug === cleanSlug || p.id === cleanSlug) || null;
  }

  static async getCategories(options?: { homeOnly?: boolean }): Promise<Category[]> {
    try {
      const url = options?.homeOnly ? '/api/categories?home=true' : '/api/categories';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const rawList = options?.homeOnly
          ? Array.isArray(data?.categories)
            ? data.categories
            : []
          : Array.isArray(data?.categories)
          ? data.categories
          : [];
        return rawList.map((c: any) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          nameBn: c.nameBn || c.name,
          description: c.description || '',
          descriptionBn: c.descriptionBn || c.description || '',
          imageUrl: c.resolvedImageUrl ?? c.image ?? '',
          resolvedImageUrl: c.resolvedImageUrl ?? c.image ?? '',
          firstProductImageUrl: c.firstProductImageUrl ?? '',
          itemCount: typeof c.activeProductCount === 'number' ? c.activeProductCount : 0,
          activeProductCount: typeof c.activeProductCount === 'number' ? c.activeProductCount : 0,
          badgeTextEn: c.badgeTextEn !== undefined ? c.badgeTextEn : null,
          badgeTextBn: c.badgeTextBn !== undefined ? c.badgeTextBn : null,
          customBadgeText: c.customBadgeText || '',
          customBadgeTextBn: c.customBadgeTextBn || '',
          showOnHomePage: c.showOnHomePage !== false,
          showWhenEmpty: c.showWhenEmpty === true,
          visibleOnHomePage: Boolean(c.visibleOnHomePage),
          displayOrder: typeof c.displayOrder === 'number' ? c.displayOrder : 99,
          active: c.active !== false,
        }));
      }
    } catch {
      // Fallback
    }
    return options?.homeOnly ? [] : SAMPLE_CATEGORIES;
  }

  static async getHomeCategories(): Promise<Category[]> {
    return this.getCategories({ homeOnly: true });
  }

  static async getCategoryBySlug(slug: string): Promise<Category | null> {
    const cats = await this.getCategories();
    return cats.find((c) => c.slug === slug) || null;
  }

  static async getCollections(): Promise<Collection[]> {
    return SAMPLE_COLLECTIONS;
  }

  static async getRelatedProducts(productId: string): Promise<Product[]> {
    const products = await this.getProducts();
    return products.filter((p) => p.id !== productId).slice(0, 4);
  }

  static getSizeGuideForCategory(categorySlug: string): SizeGuideSpec {
    return SAMPLE_SIZE_GUIDES[categorySlug] || SAMPLE_SIZE_GUIDES['drop-shoulder'];
  }

  static async getPublishedReviews(productId: string): Promise<{
    productId: string;
    averageRating: number;
    reviewCount: number;
    reviews: {
      id: string;
      productId: string;
      rating: number;
      name: string;
      comment: string;
      createdAt: string;
    }[];
  }> {
    const res = await fetch(`/api/reviews/product/${encodeURIComponent(productId)}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Failed to load reviews');
    }
    return {
      productId: data.productId || productId,
      averageRating:
        typeof data.averageRating === 'number' && data.reviewCount > 0 ? data.averageRating : 0,
      reviewCount: typeof data.reviewCount === 'number' ? data.reviewCount : 0,
      reviews: Array.isArray(data.reviews) ? data.reviews : [],
    };
  }

  static async submitReview(payload: {
    productId: string;
    rating: number;
    name: string;
    comment: string;
    phoneOrOrderNumber?: string;
  }): Promise<{
    success: boolean;
    status: 'pending' | 'published' | 'hidden';
    pendingApproval: boolean;
    message: string;
    messageBn: string;
    averageRating: number;
    reviewCount: number;
  }> {
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to submit review');
    }
    return data;
  }
}
