'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { matchTerm, matchEnglishToken, semanticKey, buildFrequencyLookup } = require('../scripts/lib/matcher.js');
const { contribution, evidenceLevel } = require('../scripts/lib/evidence.js');

test('does not reverse-match single Chinese characters', () => {
  assert.equal(matchTerm('的', { term: '标的', mode: 'contains' }), false);
});

test('supports explicit one-way Chinese contains', () => {
  assert.equal(matchTerm('月度需求评审', { term: '需求评审', mode: 'contains' }), true);
  assert.equal(matchTerm('需求', { term: '需求评审', mode: 'contains' }), false);
});

test('does not classify chrome as HR', () => {
  assert.equal(matchEnglishToken('chrome', 'HR'), false);
});

test('matches standalone and multiword English terms', () => {
  assert.equal(matchEnglishToken('HR BP', 'HR'), true);
  assert.equal(matchEnglishToken('monthly burn rate review', 'burn rate'), true);
});

test('scores logarithmically and labels evidence without fake probability', () => {
  assert.ok(contribution(10000) < contribution(100) * 2);
  assert.equal(evidenceLevel({ evidenceCount: 5, score: 25, dominance: 0.5 }), 'strong');
  assert.equal(evidenceLevel({ evidenceCount: 0, score: 0 }), 'insufficient');
});

test('semanticKey lowercases English words and keeps Chinese as-is', () => {
  assert.equal(semanticKey('React'), 'react');
  assert.equal(semanticKey('架构'), '架构');
});

test('buildFrequencyLookup exact mode only hits identical words', () => {
  const match = buildFrequencyLookup({ 需求: 100, 需求评审: 50 }, 'exact');
  assert.equal(match('需求'), 100);
  assert.equal(match('评审'), 0);
  assert.equal(match(''), 0);
  assert.equal(match(null), 0);
});

test('buildFrequencyLookup substring mode is bidirectional and takes max freq', () => {
  const match = buildFrequencyLookup({ 需求: 100, 需求评审: 50, 月度需求评审: 80 }, 'substring');
  assert.equal(match('需求'), 100);
  assert.equal(match('需求评审'), 100);
});

test('buildFrequencyLookup auto mode uses word boundaries for English', () => {
  const match = buildFrequencyLookup({ generate: 300, rate: 40, RATE: 60 }, 'auto');
  assert.equal(match('rate'), 60);
  assert.equal(match('gen'), 0);
});

test('buildFrequencyLookup auto mode: Chinese exact hit wins, else one-way contains', () => {
  const match = buildFrequencyLookup({ 需求评审: 50, 月度需求评审会议: 70 }, 'auto');
  assert.equal(match('需求评审'), 50);
  assert.equal(match('需求评审会'), 70);
  // 单向包含：词库词包含术语即命中（与 matchTerm 的反向禁配规则不同）
  assert.equal(match('评审'), 70);
  assert.equal(match('财务'), 0);
});
