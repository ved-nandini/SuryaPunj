export type BookletPageSize = 'a4' | '8x10' | '8x10-landscape';
export type BookletOrientation = 'portrait' | 'landscape';

export interface BookletPageSpec {
  id: BookletPageSize;
  orientation: BookletOrientation;
  labelHi: string;
  labelEn: string;
  shortLabel: string;
  dimensionsText: string;
  widthPx: number;
  heightPx: number;
  widthMm: number;
  heightMm: number;
  jsPdfFormat: 'a4' | [number, number];
}

export const BOOKLET_PAGE_SIZES: Record<BookletPageSize, BookletPageSpec> = {
  a4: {
    id: 'a4',
    orientation: 'portrait',
    labelHi: 'A4 वर्टिकल',
    labelEn: 'A4 Portrait',
    shortLabel: 'A4',
    dimensionsText: '210 × 297 mm (8.27 × 11.69 in)',
    widthPx: 794,
    heightPx: 1123,
    widthMm: 210,
    heightMm: 297,
    jsPdfFormat: 'a4',
  },
  '8x10': {
    id: '8x10',
    orientation: 'portrait',
    labelHi: '8 × 10 वर्टिकल',
    labelEn: '8 × 10 Portrait',
    shortLabel: '8×10 V',
    dimensionsText: '203.2 × 254 mm (8 × 10 in)',
    widthPx: 768,
    heightPx: 960,
    widthMm: 203.2,
    heightMm: 254,
    jsPdfFormat: [203.2, 254],
  },
  '8x10-landscape': {
    id: '8x10-landscape',
    orientation: 'landscape',
    labelHi: '8 × 10 हॉरिजॉन्टल (LED)',
    labelEn: '8 × 10 Horizontal (LED)',
    shortLabel: '8×10 LED',
    dimensionsText: '254 × 203.2 mm (10 × 8 in LED)',
    widthPx: 960,
    heightPx: 768,
    widthMm: 254,
    heightMm: 203.2,
    jsPdfFormat: [203.2, 254],
  },
};

export const BOOKLET_PAGE_SIZE_LIST: BookletPageSpec[] = [
  BOOKLET_PAGE_SIZES.a4,
  BOOKLET_PAGE_SIZES['8x10'],
  BOOKLET_PAGE_SIZES['8x10-landscape'],
];

export function isBookletPageSize(value: unknown): value is BookletPageSize {
  return value === 'a4' || value === '8x10' || value === '8x10-landscape';
}

export function getBookletPageSpec(size: BookletPageSize): BookletPageSpec {
  return BOOKLET_PAGE_SIZES[size] || BOOKLET_PAGE_SIZES.a4;
}
