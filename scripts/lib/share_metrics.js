'use strict';

const { semanticKey } = require('./matcher.js');

function parseEvidenceTag(value) {
  const text = String(value || '').trim();
  const match = text.match(/^(.*)\((\d+)\)$/);
  if (!match) return { word: text };
  return { word: match[1].trim(), freq: Number(match[2]) };
}

function collectSensitiveWords(data) {
  const source = String(data.meta?.sourceFile || '');
  return new Set([
    source, source.split(/[\\/]/).pop(),
    ...((data.privacy && data.privacy.sensitiveWords) || []),
    ...((data.people && data.people.candidates) || []).map((item) => item.word),
  ].map((word) => String(word || '').trim()).filter(Boolean));
}

function containsSensitive(value, sensitiveWords) {
  const text = String(value || '').toLowerCase();
  return [...sensitiveWords].some((word) => text.includes(word.toLowerCase()));
}

function validTitle(value, sensitiveWords) {
  const title = String(value || '').trim();
  const length = [...title].length;
  return length >= 2 && length <= 8 && !containsSensitive(title, sensitiveWords);
}

function publicInsights(data) {
  const ids = data.privacy?.publicInsightIds;
  return (data.insights || []).filter(item => item.public === true &&
    ['confirmed', 'inferred'].includes(item.status) &&
    (ids === undefined || (Array.isArray(ids) && ids.includes(item.id))));
}

function selectPublicTitle(data) {
  if (data.privacy && data.privacy.showPublicTitle === false) return '';
  const sensitiveWords = collectSensitiveWords(data);
  const publicInsight = publicInsights(data).find(item => validTitle(item.title, sensitiveWords));
  const candidates = [
    data.privacy && data.privacy.publicTitle,
    publicInsight && publicInsight.title,
  ];
  return candidates.find((value) => validTitle(value, sensitiveWords)) || '语言收藏家';
}

function activeFunctionSignals(data) {
  return (((data.signals || {}).functions) || [])
    .filter((item) => Number.isFinite(item.strength) && item.strength > 0)
    .filter((item) => item.evidenceLevel !== 'insufficient')
    .filter((item) => Array.isArray(item.evidence) && item.evidence.length > 0);
}

function buildShareMetrics(data) {
  const entries = data.meta && data.meta.uniqueEntries;
  const sensitiveWords = collectSensitiveWords(data);
  const activeSignals = activeFunctionSignals(data).filter(item => !containsSensitive(item.name, sensitiveWords));
  const professionalWords = [];
  const seen = new Set();

  activeSignals.forEach((signal) => {
    signal.evidence.forEach((tag) => {
      const { word } = parseEvidenceTag(tag);
      if (!word || sensitiveWords.has(word) || containsSensitive(word, sensitiveWords)) return;
      const key = semanticKey(word);
      if (seen.has(key)) return;
      seen.add(key);
      professionalWords.push(word);
    });
  });

  const presence = data.methodology?.quality?.frequencyMode === 'presence';
  const publicCandidates = new Map();
  ((data.privacy && data.privacy.publicWords) || []).forEach((tag, index) => {
    const parsed = parseEvidenceTag(tag);
    if (!parsed.word || sensitiveWords.has(parsed.word) || containsSensitive(parsed.word, sensitiveWords)) return;
    const key = semanticKey(parsed.word);
    if (presence) {
      if (parsed.freq === undefined && !publicCandidates.has(key)) {
        publicCandidates.set(key, { word: parsed.word, freq: null });
      }
      return;
    }
    if (!Number.isSafeInteger(parsed.freq) || parsed.freq < 0) return;
    const existing = publicCandidates.get(key);
    if (!existing) {
      publicCandidates.set(key, { word: parsed.word, freq: parsed.freq, index });
      return;
    }
    existing.freq = Math.max(existing.freq, parsed.freq);
  });
  const candidates = [...publicCandidates.values()];
  if (!presence) candidates.sort((a, b) => b.freq - a.freq || a.index - b.index);
  const publicWords = candidates.map(({ word, freq }) => ({ word, freq }));

  const topPublicWords = presence ? [] : publicWords.slice(0, 3);

  return {
    publicWords,
    collection: { entries },
    activeDomains: activeSignals.length,
    professionalWords,
    professionalWordCount: professionalWords.length,
    topPublicWords,
    representativeWord: topPublicWords[0] || null,
    signals: activeSignals
      .slice()
      .sort((a, b) => b.strength - a.strength)
      .slice(0, 3)
      .map((item) => ({ name: item.name, strength: Math.round(item.strength) })),
  };
}

module.exports = {
  parseEvidenceTag,
  collectSensitiveWords,
  publicInsights,
  selectPublicTitle,
  buildShareMetrics,
};
