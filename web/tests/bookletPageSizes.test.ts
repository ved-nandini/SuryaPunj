import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOKLET_PAGE_SIZES,
  BOOKLET_PAGE_SIZE_LIST,
  getBookletPageSpec,
  isBookletPageSize,
} from '../src/lib/bookletPageSizes.ts';

describe('bookletPageSizes', () => {
  it('exposes A4, 8x10 Vertical, and 8x10 Horizontal (LED) presets with accurate geometry', () => {
    assert.equal(BOOKLET_PAGE_SIZE_LIST.length, 3);

    const a4 = getBookletPageSpec('a4');
    assert.equal(a4.orientation, 'portrait');
    assert.equal(a4.widthPx, 794);
    assert.equal(a4.heightPx, 1123);
    assert.equal(a4.widthMm, 210);
    assert.equal(a4.heightMm, 297);
    assert.equal(a4.jsPdfFormat, 'a4');

    const eightByTenV = getBookletPageSpec('8x10');
    assert.equal(eightByTenV.orientation, 'portrait');
    assert.equal(eightByTenV.widthPx, 768);
    assert.equal(eightByTenV.heightPx, 960);
    assert.equal(eightByTenV.widthMm, 203.2);
    assert.equal(eightByTenV.heightMm, 254);
    assert.deepEqual(eightByTenV.jsPdfFormat, [203.2, 254]);
    assert.equal(eightByTenV.widthPx / eightByTenV.heightPx, 0.8);

    const eightByTenH = getBookletPageSpec('8x10-landscape');
    assert.equal(eightByTenH.orientation, 'landscape');
    assert.equal(eightByTenH.widthPx, 960);
    assert.equal(eightByTenH.heightPx, 768);
    assert.equal(eightByTenH.widthMm, 254);
    assert.equal(eightByTenH.heightMm, 203.2);
    assert.deepEqual(eightByTenH.jsPdfFormat, [203.2, 254]);
    assert.equal(eightByTenH.widthPx / eightByTenH.heightPx, 1.25);
    assert.equal(Number((eightByTenH.widthMm / eightByTenH.heightMm).toFixed(4)), 1.25);
  });

  it('validates persisted size keys safely and falls back to A4', () => {
    assert.equal(isBookletPageSize('a4'), true);
    assert.equal(isBookletPageSize('8x10'), true);
    assert.equal(isBookletPageSize('8x10-landscape'), true);
    assert.equal(isBookletPageSize('letter'), false);
    assert.equal(BOOKLET_PAGE_SIZES.a4.shortLabel, 'A4');
    assert.equal(BOOKLET_PAGE_SIZES['8x10'].shortLabel, '8×10 V');
    assert.equal(BOOKLET_PAGE_SIZES['8x10-landscape'].shortLabel, '8×10 LED');
  });
});
