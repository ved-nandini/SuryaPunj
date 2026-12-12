export type BookletPageSize = 'a4' | '8x10';

export interface BookletPageSpec {
  id: BookletPageSize;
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
    labelHi: 'A4 साइज',
    labelEn: 'A4 Size',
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
    labelHi: '8 × 10 इंच',
    labelEn: '8 × 10 Inch',
    shortLabel: '8×10',
    dimensionsText: '203.2 × 254 mm (8 × 10 in)',
    widthPx: 768,
    heightPx: 960,
    widthMm: 203.2,
    heightMm: 254,
    jsPdfFormat: [203.2, 254],
  },
};

export const BOOKLET_PAGE_SIZE_LIST: BookletPageSpec[] = [
  BOOKLET_PAGE_SIZES.a4,
  BOOKLET_PAGE_SIZES['8x10'],
];

export function isBookletPageSize(value: unknown): value is BookletPageSize {
  return value === 'a4' || value === '8x10';
}

export function getBookletPageSpec(size: BookletPageSize): BookletPageSpec {
  return BOOKLET_PAGE_SIZES[size] || BOOKLET_PAGE_SIZES.a4;
}
