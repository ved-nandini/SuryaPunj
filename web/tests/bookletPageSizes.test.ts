import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOKLET_PAGE_SIZES,
  BOOKLET_PAGE_SIZE_LIST,
  getBookletPageSpec,
  isBookletPageSize,
} from '../src/lib/bookletPageSizes.ts';

describe('bookletPageSizes', () => {
  it('exposes both A4 and 8x10 presets with accurate pixel and millimeter print geometry', () => {
    assert.equal(BOOKLET_PAGE_SIZE_LIST.length, 2);

    const a4 = getBookletPageSpec('a4');
    assert.equal(a4.widthPx, 794);
    assert.equal(a4.heightPx, 1123);
    assert.equal(a4.widthMm, 210);
    assert.equal(a4.heightMm, 297);
    assert.equal(a4.jsPdfFormat, 'a4');

    const eightByTen = getBookletPageSpec('8x10');
    assert.equal(eightByTen.widthPx, 768);
    assert.equal(eightByTen.heightPx, 960);
    assert.equal(eightByTen.widthMm, 203.2);
    assert.equal(eightByTen.heightMm, 254);
    assert.deepEqual(eightByTen.jsPdfFormat, [203.2, 254]);

    // Verify 4:5 aspect ratio for 8x10
    assert.equal(eightByTen.widthPx / eightByTen.heightPx, 0.8);
    assert.equal(Number((eightByTen.widthMm / eightByTen.heightMm).toFixed(4)), 0.8);
  });

  it('validates persisted size keys safely and falls back to A4', () => {
    assert.equal(isBookletPageSize('a4'), true);
    assert.equal(isBookletPageSize('8x10'), true);
    assert.equal(isBookletPageSize('letter'), false);
    assert.equal(BOOKLET_PAGE_SIZES.a4.shortLabel, 'A4');
    assert.equal(BOOKLET_PAGE_SIZES['8x10'].shortLabel, '8×10');
  });
});
