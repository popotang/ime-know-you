#!/usr/bin/env node
'use strict';
/**
 * 主题可见度扫描器（topic_visibility_scanner）
 *
 * 对一份与用户岗位和目标有关的话题清单（--topics）做中英文联合扫描，
 * 输出每个话题在当前词库中的可见度；不把低可见解释为知识或认知缺陷。
 *
 * 匹配模式可选 auto（中文精确或单向包含，英文 token 边界）、exact、substring。
 * 输出 visibilityScore / visibilityLevel / evidenceLevel 与解释限制。
 *
 * topics.json 格式（数组）：
 *   [{ "topic": "...", "severity": "高|中", "description": "...",
 *      "chinese": ["..."], "english": ["..."] }, ...]
 *
 * Usage:
 *   node topic_visibility_scanner.js <input.txt> --topics <topics.json>
 *                                    [--match-mode auto|exact|substring] [--output report.json]
 */

const fs = require('fs');
const { loadCorpus } = require('./lib/corpus.js');
const { buildFrequencyLookup } = require('./lib/matcher.js');

function loadTopics(path) {
  const raw = JSON.parse(fs.readFileSync(path, 'utf8'));
  // 支持数组 [{topic,...}] 或对象 {<topic>:{...}} 两种格式
  if (Array.isArray(raw)) {
    return raw.map((t) => ({
      topic: t.topic,
      severity: t.severity || '中',
      description: t.description || '',
      chinese: t.chinese || [],
      english: t.english || [],
    }));
  }
  return Object.entries(raw).map(([topic, t]) => ({
    topic,
    severity: t.severity || '中',
    description: t.description || '',
    chinese: t.chinese || [],
    english: t.english || [],
  }));
}

function scan(inputPath, topics, mode) {
  const corpus = loadCorpus(inputPath);

  const dict = {};
  for (const { word, freq } of corpus.entries) dict[word] = freq;
  const match = buildFrequencyLookup(dict, mode);

  const results = {};
  for (const t of topics) {
    const cnHits = [];
    const cnMisses = [];
    for (const w of t.chinese) {
      const freq = match(w);
      if (freq > 0) cnHits.push({ word: w, freq });
      else cnMisses.push(w);
    }

    const enHits = [];
    const enMisses = [];
    for (const w of t.english) {
      const freq = match(w);
      if (freq > 0) enHits.push({ word: w, freq });
      else enMisses.push(w);
    }

    const totalChecked = t.chinese.length + t.english.length;
    const totalHit = cnHits.length + enHits.length;
    const visibilityScore = totalChecked > 0 ? Math.round((totalHit / totalChecked) * 100) : 0;
    const visibilityLevel = visibilityScore >= 60 ? 'visible' : visibilityScore >= 25 ? 'partial' : 'low';
    const topicEvidenceLevel = totalHit >= 4 || visibilityScore >= 50
      ? 'strong'
      : totalHit >= 2
        ? 'medium'
        : totalHit === 1
          ? 'weak'
          : 'insufficient';

    const significantHits = [...cnHits, ...enHits].filter((h) => h.freq >= 10);

    results[t.topic] = {
      severity: t.severity,
      description: t.description,
      totalTerms: totalChecked,
      observedCount: totalHit,
      visibilityScore,
      visibilityLevel,
      evidenceLevel: topicEvidenceLevel,
      observedTerms: [...cnHits, ...enHits].map((h) => `${h.word}(${h.freq})`),
      unseenTerms: [...cnMisses, ...enMisses],
      significantCount: significantHits.length,
      limitation: '词库中未出现某个术语，只能说明它在当前输入法数据中低可见，不能证明用户不了解或不关注。',
    };
  }

  const ordered = Object.entries(results).sort(
    (a, b) => a[1].visibilityScore - b[1].visibilityScore
  );

  return {
    matchMode: mode,
    dataQuality: corpus.quality,
    interpretation: '这是主题在当前词库中的可见度扫描，不是知识、能力或认知缺陷测量。',
    summary: ordered.map(([topic, r]) => ({
      topic,
      severity: r.severity,
      visibilityScore: r.visibilityScore,
      visibilityLevel: r.visibilityLevel,
      evidenceLevel: r.evidenceLevel,
      keyUnseenTerms: r.unseenTerms.slice(0, 6),
      keyObservedTerms: r.observedTerms.slice(0, 5),
    })),
    detailed: Object.fromEntries(ordered),
  };
}

// ============================================================
// main
// ============================================================
if (require.main === module) {
  const args = process.argv.slice(2);
  const inputPath = args.find((a) => !a.startsWith('--'));
  const topicsIdx = args.indexOf('--topics');
  const topicsPath = topicsIdx >= 0 ? args[topicsIdx + 1] : null;
  if (!inputPath || !topicsPath) {
    console.error('Usage: node topic_visibility_scanner.js <input.txt> --topics <topics.json> [--match-mode auto|exact|substring] [--output report.json]');
    console.error('错误：--topics 为必填。');
    process.exit(1);
  }

  const modeIdx = args.indexOf('--match-mode');
  const mode = modeIdx >= 0 ? args[modeIdx + 1] : 'auto';
  if (!['auto', 'exact', 'substring'].includes(mode)) {
    console.error(`不支持的 --match-mode: ${mode}（可选 auto|exact|substring）`);
    process.exit(1);
  }

  let topics;
  try {
    topics = loadTopics(topicsPath);
  } catch (e) {
    console.error(`读取 topics 失败: ${e.message}`);
    process.exit(1);
  }
  if (!topics.length) {
    console.error('topics 为空，无法扫描。');
    process.exit(1);
  }

  const result = scan(inputPath, topics, mode);
  const outputIdx = args.indexOf('--output');
  if (outputIdx >= 0 && args[outputIdx + 1]) fs.writeFileSync(args[outputIdx + 1], JSON.stringify(result, null, 2));
  console.log(`主题可见度扫描（match-mode=${mode}，${topics.length} 个话题）：`);
  result.summary.forEach((r) => {
    const label = r.visibilityLevel === 'visible' ? '较可见' : r.visibilityLevel === 'partial' ? '部分可见' : '低可见';
    console.log(`  ${r.topic.padEnd(12)} ${label} (${r.visibilityScore}) · ${r.evidenceLevel}`);
  });
}

module.exports = { scan };
