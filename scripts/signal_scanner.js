#!/usr/bin/env node
'use strict';
/**
 * 行业·职能信号扫描器（signal_scanner）
 *
 * 使用显式关键词匹配 + 对数频次评分，扫描两个正交轴：
 *   - 行业轴（INDUSTRIES）：业务领域专有词（DRG/OEE/流式——换行业就不会出现的高判别力词）
 *   - 职能轴（FUNCTIONS）：工作活动词（架构/招聘/投放——跨行业共存）
 * 关键词可加权，强度只在各自轴内归一化。
 *
 * Usage: node signal_scanner.js <input.txt> [--output report.json] [--min-freq 5]
 */

const fs = require('fs');
const { loadCorpus, evidenceTag } = require('./lib/corpus.js');
const { matchTerm, semanticKey } = require('./lib/matcher.js');
const { contribution, evidenceLevel } = require('./lib/evidence.js');
const { loadDict } = require('./lib/dicts.js');

const DEFAULT_MIN_FREQ = 5;

// keyword 规范化：字符串 → {kw, w:1}；对象 → {kw, w}
function normKw(k) {
  if (typeof k === 'string') return { kw: k, w: 1, mode: 'exact' };
  return { kw: k.kw, w: k.w == null ? 1 : k.w, mode: k.mode || 'exact' };
}

// ============================================================
// 行业轴（14）与职能轴（13）词典见 dicts/zh-CN/，维护规范见 dicts/README.md。
// 行业轴：业务领域专有词；职能轴：工作活动词。行业 × 职能 笛卡尔积即岗位空间。
// ============================================================
const INDUSTRIES = loadDict('zh-CN', 'signal-industries');
const FUNCTIONS = loadDict('zh-CN', 'signal-functions');

// ============================================================
// 单轴扫描：显式匹配 + log1p(freq) 加权 + 轴内相对强度
// ============================================================
function scanAxis(entries, dict, minFreq) {
  const scores = {};
  const matched = {};
  for (const name of Object.keys(dict)) {
    scores[name] = 0;
    matched[name] = new Map();
  }

  for (const entry of entries) {
    const { word, freq } = entry;
    if (freq !== null && freq < minFreq) continue;
    if (!word) continue;

    for (const [name, entry] of Object.entries(dict)) {
      for (const k of entry.keywords) {
        const { kw, w, mode } = normKw(k);
        if (!kw) continue;
        if (matchTerm(word, { term: kw, mode })) {
          const value = freq === null ? w : contribution(freq, w);
          const key = semanticKey(word);
          const current = matched[name].get(key);
          if (!current || value > current.contribution) {
            if (current) scores[name] -= current.contribution;
            scores[name] += value;
            matched[name].set(key, { word, freq, keyword: kw, mode, contribution: value });
          }
          break; // 该域命中一次即止；该词仍可继续匹配其它域
        }
      }
    }
  }

  const maxScore = Math.max(...Object.values(scores), 1);
  const totalScore = Object.values(scores).reduce((sum, value) => sum + value, 0);
  const result = {};
  for (const name of Object.keys(dict)) {
    const evidenceItems = [...matched[name].values()]
      .sort((a, b) => b.contribution - a.contribution)
      .slice(0, 12);
    const wordCount = matched[name].size;
    const dominance = totalScore > 0 ? scores[name] / totalScore : 0;
    result[name] = {
      score: Number(scores[name].toFixed(3)),
      wordCount,
      relativeStrength: Math.round((scores[name] / maxScore) * 100),
      evidenceLevel: evidenceLevel({ evidenceCount: wordCount, score: scores[name], dominance }),
      evidence: evidenceItems.map(evidenceTag),
      evidenceDetails: evidenceItems
        .map((e) => ({
          word: e.word,
          freq: e.freq,
          keyword: e.keyword,
          matchMode: e.mode,
          contribution: Number(e.contribution.toFixed(3)),
        })),
    };
  }
  return result;
}

function rank(obj) {
  return Object.entries(obj)
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.score - a.score);
}

function scan(inputPath, minFreq) {
  const corpus = loadCorpus(inputPath);

  const industries = scanAxis(corpus.entries, INDUSTRIES, minFreq);
  const functions = scanAxis(corpus.entries, FUNCTIONS, minFreq);

  return {
    totalEntries: corpus.quality.uniqueEntries,
    minFreq: corpus.quality.frequencyMode === 'presence' ? null : minFreq,
    dataQuality: corpus.quality,
    industries,
    functions,
    topIndustries: rank(industries),
    topFunctions: rank(functions),
  };
}

// ============================================================
// main
// ============================================================
if (require.main === module) {
  const args = process.argv.slice(2);
  const inputPath = args.find((a) => !a.startsWith('--'));
  if (!inputPath) {
    console.error('Usage: node signal_scanner.js <input.txt> [--output report.json] [--min-freq 5]');
    process.exit(1);
  }

  const minFreqIdx = args.indexOf('--min-freq');
  const minFreq = minFreqIdx >= 0 ? parseInt(args[minFreqIdx + 1], 10) || DEFAULT_MIN_FREQ : DEFAULT_MIN_FREQ;
  const result = scan(inputPath, minFreq);
  const outputIdx = args.indexOf('--output');
  if (outputIdx >= 0 && args[outputIdx + 1]) fs.writeFileSync(args[outputIdx + 1], JSON.stringify(result, null, 2));

  const fmt = (r) => `${r.name} ${r.evidenceLevel}/${r.relativeStrength} (${r.wordCount}词)`;
  console.log('行业信号 top5:');
  result.topIndustries.slice(0, 5).filter((r) => r.score > 0).forEach((r) => console.log('  ' + fmt(r)));
  console.log('\n职能信号 top5:');
  result.topFunctions.slice(0, 5).filter((r) => r.score > 0).forEach((r) => console.log('  ' + fmt(r)));
}

module.exports = { scan, scanAxis, INDUSTRIES, FUNCTIONS };
