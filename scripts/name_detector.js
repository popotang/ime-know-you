#!/usr/bin/env node
/**
 * 人名检测器
 * 从词库中识别可能的人物称呼，按词库词频分组（不推断关系）
 *
 * 检测规则:
 *   1. X哥/X姐/X叔/X总/X老师 等称呼后缀
 *   2. 小、老、阿加姓氏的昵称
 *   3. 2-4字、首字为常见姓氏的中文词
 *   4. 排除常见功能词和技术术语
 *
 * Usage: node name_detector.js <input.txt> [--min-freq 30] [--output report.json]
 */

const fs = require('fs');
const { loadCorpus } = require('./lib/corpus.js');

// 人名规则（姓氏表、排除表、称呼后缀）是中文专用的，词典见
// dicts/zh-CN/name-detector.json；其他语言需新增 locale 词典与检测器变体。
const { loadDict } = require('./lib/dicts.js');
const NAME_DICT = loadDict('zh-CN', 'name-detector');

const SURNAMES = new Set(NAME_DICT.surnames.split(''));

// Common tech/biz terms that look like names but aren't
const NON_NAME_TERMS = new Set(NAME_DICT.nonNameTerms);

const SUFFIX_MAP = NAME_DICT.suffixMap;

function detect(inputPath, minFreq) {
  const corpus = loadCorpus(inputPath);

  const presence = corpus.quality.frequencyMode === 'presence';
  const names = [];

  for (const { word, freq } of corpus.entries) {
    if (!presence && freq < minFreq) continue;
    if (NON_NAME_TERMS.has(word) || word.endsWith('汇总')) continue;

    if (!/^(?:\p{Script=Han}{2,6}|[a-zA-Z]{1,16}\p{Script=Han}{1,2})$/u.test(word)) continue;

    let suffixType;
    for (const [suffix, label] of Object.entries(SUFFIX_MAP)) {
      if (word.endsWith(suffix) && word !== suffix) {
        suffixType = label;
        break;
      }
    }
    if (!suffixType && word.length === 2 && /^[小老阿]/.test(word) && SURNAMES.has(word[1])) {
      suffixType = '昵称式称呼';
    }
    if (!suffixType && word.length <= 4 && SURNAMES.has(word[0])) suffixType = '姓名';

    if (suffixType) {
      names.push({
        word,
        freq,
        candidateType: suffixType,
        candidateConfidence: suffixType === '姓名' ? 'low' : 'high',
        limitation: '候选称呼不能证明真实身份或关系亲密度。',
      });
    }
  }

  const high = names.filter(n => n.freq >= 2000);
  const medium = names.filter(n => n.freq >= 200 && n.freq < 2000);
  const low = names.filter(n => n.freq >= minFreq && n.freq < 200);

  return {
    dataQuality: corpus.quality,
    total: names.length,
    interpretation: presence ? '仅供核对称呼，无法判断提及频率或关系。' : '按称呼的词库词频排列，无法还原提及次数，不代表亲密度、组织关系或真实身份。',
    mentionBands: presence ? {} : {
      high: { count: high.length, people: high },
      medium: { count: medium.length, people: medium },
      low: { count: low.length, people: low },
    },
    byType: {
      '昵称式称呼': names.filter(n => n.candidateType === '昵称式称呼'),
      '职衔': names.filter(n => n.candidateType === '职衔'),
      '姓名': names.filter(n => n.candidateType === '姓名'),
      '尊称': names.filter(n => n.candidateType === '尊称'),
    },
    all: names,
  };
}

if (require.main === module) {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error('Usage: node name_detector.js <input.txt> [--min-freq 30] [--output report.json]');
    process.exit(1);
  }
  const freqIndex = process.argv.indexOf('--min-freq');
  const minFreq = freqIndex >= 0 ? parseInt(process.argv[freqIndex + 1]) : 30;
  const result = detect(inputPath, minFreq);
  const outputIndex = process.argv.indexOf('--output');
  if (outputIndex >= 0 && process.argv[outputIndex + 1]) fs.writeFileSync(process.argv[outputIndex + 1], JSON.stringify(result, null, 2));
  console.log(JSON.stringify({
    total: result.total,
    interpretation: result.interpretation,
    mentionBands: Object.fromEntries(Object.entries(result.mentionBands).map(([key, band]) => [key, {
      count: band.count,
    }])),
  }, null, 2));
}

module.exports = { detect, NON_NAME_TERMS, SURNAMES };
