'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  buildShareMetrics,
  selectPublicTitle,
} = require('../scripts/lib/share_metrics.js');

function sampleData() {
  return {
    meta: { uniqueEntries: 12846 },
    profile: { role: { label: 'AI 创业公司 CEO' } },
    insights: [
      { title: '跨域操盘手', public: true, status: 'inferred' },
      { title: '私密称号', public: false, status: 'inferred' },
    ],
    signals: {
      functions: [
        { name: '技术/研发', strength: 100, evidenceLevel: 'strong', evidence: ['架构(1850)', 'React(920)', 'react(800)', '测试哥(90)'] },
        { name: '产品', strength: 58, evidenceLevel: 'medium', evidence: ['需求(3200)', '架构(1850)'] },
        { name: '管理/领导', strength: 33, evidenceLevel: 'weak', evidence: ['团队(1620)'] },
        { name: '空信号', strength: 20, evidenceLevel: 'weak', evidence: [] },
        { name: '不足', strength: 10, evidenceLevel: 'insufficient', evidence: ['忽略(10)'] },
      ],
    },
    people: { candidates: [{ word: '测试哥', freq: 90 }] },
    privacy: {
      publicWords: ['需求(3200)', '架构(1850)', '团队(1620)', '测试哥(90)'],
      sensitiveWords: ['内部项目'],
    },
  };
}

test('share metrics stay deterministic, deduplicated and public-safe', () => {
  const metrics = buildShareMetrics(sampleData());
  assert.deepEqual(metrics.collection, { entries: 12846 });
  assert.equal(metrics.activeDomains, 3);
  assert.deepEqual(metrics.professionalWords, ['架构', 'React', '需求', '团队']);
  assert.equal(metrics.professionalWordCount, 4);
  assert.deepEqual(metrics.topPublicWords, [
    { word: '需求', freq: 3200 },
    { word: '架构', freq: 1850 },
    { word: '团队', freq: 1620 },
  ]);
  assert.deepEqual(metrics.representativeWord, { word: '需求', freq: 3200 });
  assert.deepEqual(metrics.representativeWord, metrics.topPublicWords[0]);
  assert.deepEqual(metrics.signals, [
    { name: '技术/研发', strength: 100 },
    { name: '产品', strength: 58 },
    { name: '管理/领导', strength: 33 },
  ]);
  assert.doesNotMatch(JSON.stringify(metrics), /测试哥|内部项目/);
});

test('public top words require safe non-negative integer frequencies', () => {
  const data = sampleData();
  data.privacy.publicWords = [
    '公开词',
    '负数(-1)',
    '小数(1.5)',
    '超大(9007199254740992)',
    '零频(0)',
  ];
  const metrics = buildShareMetrics(data);
  assert.deepEqual(metrics.topPublicWords, [{ word: '零频', freq: 0 }]);
  assert.deepEqual(metrics.representativeWord, { word: '零频', freq: 0 });
});

test('public top words deduplicate semantically, keep max frequency and preserve tie order', () => {
  const data = sampleData();
  data.privacy.publicWords = [
    'React(800)',
    '架构(1850)',
    'react(920)',
    '需求(1850)',
    '架构(1700)',
    '团队(820)',
    '产品(500)',
  ];
  const metrics = buildShareMetrics(data);
  assert.deepEqual(metrics.topPublicWords, [
    { word: '架构', freq: 1850 },
    { word: '需求', freq: 1850 },
    { word: 'React', freq: 920 },
  ]);
});

test('public top words exclude people, sensitive words and sensitive fragments', () => {
  const data = sampleData();
  data.privacy.publicWords = [
    '测试哥(9999)',
    '内部项目(8000)',
    '内部项目方案(7000)',
    '架构(1850)',
  ];
  const metrics = buildShareMetrics(data);
  assert.deepEqual(metrics.topPublicWords, [{ word: '架构', freq: 1850 }]);
  assert.deepEqual(metrics.representativeWord, metrics.topPublicWords[0]);
});

test('public top words expose only the actual zero-to-three candidates', () => {
  const cases = [
    [[], []],
    [['甲(1)'], [{ word: '甲', freq: 1 }]],
    [['甲(1)', '乙(2)'], [{ word: '乙', freq: 2 }, { word: '甲', freq: 1 }]],
    [['甲(1)', '乙(2)', '丙(3)'], [{ word: '丙', freq: 3 }, { word: '乙', freq: 2 }, { word: '甲', freq: 1 }]],
    [['甲(1)', '乙(2)', '丙(3)', '丁(4)'], [{ word: '丁', freq: 4 }, { word: '丙', freq: 3 }, { word: '乙', freq: 2 }]],
  ];
  cases.forEach(([publicWords, expected]) => {
    const data = sampleData();
    data.privacy.publicWords = publicWords;
    const metrics = buildShareMetrics(data);
    assert.deepEqual(metrics.topPublicWords, expected);
    assert.deepEqual(metrics.representativeWord, expected[0] || null);
  });
});

test('public title follows opt-out, whitelist and safe fallback rules', () => {
  const data = sampleData();
  assert.equal(selectPublicTitle(data), '跨域操盘手');
  data.privacy.publicTitle = '技术收藏家';
  assert.equal(selectPublicTitle(data), '技术收藏家');
  data.privacy.publicTitle = '测试哥搭档';
  assert.equal(selectPublicTitle(data), '跨域操盘手');
  data.insights[0].public = false;
  assert.equal(selectPublicTitle(data), '语言收藏家');
  data.privacy.showPublicTitle = false;
  assert.equal(selectPublicTitle(data), '');
});

test('share metrics tolerate missing signal evidence without inventing values', () => {
  const data = sampleData();
  data.signals.functions = [];
  data.privacy.publicWords = [];
  const metrics = buildShareMetrics(data);
  assert.equal(metrics.activeDomains, 0);
  assert.equal(metrics.professionalWordCount, 0);
  assert.deepEqual(metrics.topPublicWords, []);
  assert.equal(metrics.representativeWord, null);
  assert.deepEqual(metrics.signals, []);
});
