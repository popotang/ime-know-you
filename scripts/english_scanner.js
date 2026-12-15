#!/usr/bin/env node
/**
 * 英文/缩写词扫描器
 * 扫描词库中所有含英文字母的词条，并按类别分组
 *
 * 用途:
 *   - 发现用户使用英文/缩写的习惯
 *   - 修正中文关键词分析中的误判(如OKR/HR用英文写)
 *   - 为主题可见度扫描提供英文侧证据
 *
 * Usage: node english_scanner.js <input.txt> [--min-freq 5] [--output report.json]
 */

const fs = require('fs');
const { loadCorpus, evidenceTag } = require('./lib/corpus.js');
const { matchEnglishToken, semanticKey } = require('./lib/matcher.js');

// 英文术语分类词典见 dicts/zh-CN/english-categories.json，维护规范见 dicts/README.md
const { loadDict } = require('./lib/dicts.js');
const categories = loadDict('zh-CN', 'english-categories');

function scan(inputPath, minFreq) {
  const corpus = loadCorpus(inputPath);
  const semanticEntries = new Map();
  for (const entry of corpus.entries) {
    if ((entry.freq !== null && entry.freq < minFreq) || !/[a-zA-Z]/.test(entry.word)) continue;
    const key = semanticKey(entry.word);
    const current = semanticEntries.get(key);
    if (!current || entry.freq > current.freq) semanticEntries.set(key, entry);
  }

  const englishWords = [];
  const categorized = {};
  const uncategorized = [];

  for (const cat of Object.keys(categories)) {
    categorized[cat] = [];
  }

  for (const { word, freq } of semanticEntries.values()) {

    englishWords.push({ word, freq });

    const matchedCategories = [];
    for (const [cat, terms] of Object.entries(categories)) {
      for (const term of terms) {
        if (matchEnglishToken(word, term)) {
          categorized[cat].push({ word, freq, matchedTerm: term });
          matchedCategories.push(cat);
          break;
        }
      }
    }

    if (!matchedCategories.length) {
      uncategorized.push({ word, freq });
    }
  }

  // Sort
  englishWords.sort((a, b) => b.freq - a.freq);
  for (const cat of Object.keys(categorized)) {
    categorized[cat].sort((a, b) => b.freq - a.freq);
  }
  uncategorized.sort((a, b) => b.freq - a.freq);

  // Compute stats
  const total = list => corpus.quality.frequencyMode === 'presence' ? null :
    list.reduce((sum, item) => sum + item.freq, 0);
  const summary = {
    totalEnglishEntries: englishWords.length,
    totalEnglishFreq: total(englishWords),
    categories: {},
    topUncategorized: uncategorized.slice(0, 20).map(evidenceTag),
  };

  for (const [cat, entries] of Object.entries(categorized)) {
    if (entries.length > 0) {
      summary.categories[cat] = {
        count: entries.length,
        totalFreq: total(entries),
        top: entries.slice(0, 10).map(evidenceTag),
      };
    }
  }

  return {
    dataQuality: corpus.quality,
    summary,
    allEnglish: englishWords.map(evidenceTag),
    byCategory: categorized,
    uncategorized: uncategorized.map(evidenceTag),
  };
}

if (require.main === module) {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error('Usage: node english_scanner.js <input.txt> [--min-freq 5] [--output report.json]');
    process.exit(1);
  }
  const freqIndex = process.argv.indexOf('--min-freq');
  const minFreq = freqIndex >= 0 ? parseInt(process.argv[freqIndex + 1]) : 5;
  const result = scan(inputPath, minFreq);
  const outputIndex = process.argv.indexOf('--output');
  if (outputIndex >= 0 && process.argv[outputIndex + 1]) fs.writeFileSync(process.argv[outputIndex + 1], JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ totalEnglishEntries: result.summary.totalEnglishEntries }));
}

module.exports = { scan, categories };
