import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { auditCandidateAndFatherName } from '../src/lib/nameAudit.ts';

describe('nameAudit — candidate & father name balancing', () => {
  it('removes embedded father name and keeps <FirstName> सिंह, moving missing surname to fatherName', () => {
    assert.deepEqual(
      auditCandidateAndFatherName('आकाश उदय सिंह शिंदे', 'श्री उदय सिंह शिंदे'),
      { candidateName: 'आकाश सिंह', fatherName: 'श्री उदय सिंह शिंदे' }
    );

    assert.deepEqual(
      auditCandidateAndFatherName('रामचंद्र दरबार सिंह पाटिल', 'श्री दरबार सिंह'),
      { candidateName: 'रामचंद्र सिंह', fatherName: 'श्री दरबार सिंह पाटिल' }
    );

    assert.deepEqual(
      auditCandidateAndFatherName('राज सिंह रवि सिंह ठाकुर', 'श्री रवि सिंह ठाकुर'),
      { candidateName: 'राज सिंह', fatherName: 'श्री रवि सिंह ठाकुर' }
    );

    assert.deepEqual(
      auditCandidateAndFatherName('शुभम सिंह राजपूत (बैस)', 'श्री सुनील सिंह राजपूत'),
      { candidateName: 'शुभम सिंह', fatherName: 'श्री सुनील सिंह राजपूत (बैस)' }
    );
  });

  it('handles female (युवती) names with and without सिंह', () => {
    assert.deepEqual(
      auditCandidateAndFatherName('सेजल विजयसिंह चौहान', 'श्री विजयसिंह चौहान'),
      { candidateName: 'सेजल सिंह', fatherName: 'श्री विजयसिंह चौहान' }
    );

    assert.deepEqual(
      auditCandidateAndFatherName('महिमा सिंह सेंगर', 'स्व. रमेश सिंह सेंगर'),
      { candidateName: 'महिमा सिंह', fatherName: 'स्व. रमेश सिंह सेंगर' }
    );

    assert.deepEqual(
      auditCandidateAndFatherName('नेहा राजेश वर्मा (रघुवंशी)', 'श्री राजेश वर्मा'),
      { candidateName: 'नेहा वर्मा (रघुवंशी)', fatherName: 'श्री राजेश वर्मा' }
    );
  });

  it('keeps single-word names intact', () => {
    assert.deepEqual(
      auditCandidateAndFatherName('कुणाल', 'श्री राधेश्याम सिंह'),
      { candidateName: 'कुणाल', fatherName: 'श्री राधेश्याम सिंह' }
    );
  });

  it('preserves डॉ. title prefix and does not leak middle names or initials to fatherName', () => {
    assert.deepEqual(
      auditCandidateAndFatherName('डॉ. मयूर महेंद्र सिंह ठाकुर', 'श्री महेंद्र सिंह गोकुल सिंह ठाकुर'),
      { candidateName: 'डॉ. मयूर सिंह', fatherName: 'श्री महेंद्र सिंह गोकुल सिंह ठाकुर' }
    );

    assert.deepEqual(
      auditCandidateAndFatherName('आदित्य विक्रम सिंह गौर', 'श्री संजय सिंह गौर'),
      { candidateName: 'आदित्य सिंह', fatherName: 'श्री संजय सिंह गौर' }
    );

    assert.deepEqual(
      auditCandidateAndFatherName('अनिमेष सिंह एम. तंवर', 'श्री महेश सिंह वी. तंवर'),
      { candidateName: 'अनिमेष सिंह', fatherName: 'श्री महेश सिंह वी. तंवर' }
    );
  });
});
