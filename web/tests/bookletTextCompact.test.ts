import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { compactBookletAddress, compactBookletOccupation } from '../src/lib/bookletTextCompact.ts';

describe('bookletTextCompact', () => {
  it('abbreviates मध्य प्रदेश / Madhya Pradesh to मप्र and shortens जिला / वार्ड क्रमांक', () => {
    assert.equal(
      compactBookletAddress('वार्ड क्रमांक 10, ग्राम इच्छापुर, जिला बुरहानपुर (मध्य प्रदेश)'),
      'वार्ड 10, ग्राम इच्छापुर, जि. बुरहानपुर मप्र'
    );
    assert.equal(
      compactBookletAddress('Khandwa, Madhya Pradesh'),
      'Khandwa, मप्र'
    );
  });

  it('removes embedded monetary figures (like ₹ 50,000) and balances long occupation text', () => {
    assert.equal(
      compactBookletOccupation('खेती एवं केला सप्लायर (5 एकड़ भूमि) (₹ 50,000)'),
      'खेती एवं केला सप्लायर (5 एकड़ भूमि)'
    );
    assert.equal(
      compactBookletOccupation('कमर्शियल ऑफिस कार्य — पतंजलि फ़ूड एंड हर्बल पार्क, नागपुर, ₹ 30,000').includes('30,000'),
      false
    );
  });
});
