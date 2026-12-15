'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCorpusText, toWordMap } = require('../scripts/lib/corpus.js');

test('deduplicates with max frequency and records variants', () => {
  const corpus = parseCorpusText('数据\t5\n数据\t12\n坏词\tfoo\n');
  assert.deepEqual(corpus.entries, [{ word: '数据', freq: 12, variants: 2 }]);
  assert.equal(corpus.quality.duplicateRows, 1);
  assert.equal(corpus.quality.invalidRows, 1);
});

test('preserves zero-frequency entries and exposes one canonical map', () => {
  const corpus = parseCorpusText('甲\t0\n乙\t2\tyi\n');
  assert.equal(corpus.quality.zeroFrequencyEntries, 1);
  assert.equal(toWordMap(corpus).get('乙').freq, 2);
});

test('reports small-corpus and saturated-frequency warnings', () => {
  const corpus = parseCorpusText('的\t65535\n');
  assert.equal(corpus.quality.saturatedFrequencyEntries, 1);
  assert.match(corpus.quality.warnings.join(' '), /信息不足型报告/);
});
