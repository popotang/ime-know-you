#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('node:path');
const { renderPrivateReport } = require('./lib/private_report.js');
const { renderShareReport } = require('../assets/share_template.js');
const { loadCorpus, toWordMap } = require('./lib/corpus.js');
const { renderShareImage } = require('./render_share_image.js');
const { buildShareMetrics, selectPublicTitle, collectSensitiveWords, publicInsights } = require('./lib/share_metrics.js');
const { loadShareBrand } = require('./lib/share_brand.js');
const { renderDesign, buildBrief } = require('./lib/share_design.js');

const EVIDENCE_LEVELS = new Set(['strong', 'medium', 'weak', 'insufficient']);
const STATUSES = new Set(['inferred', 'confirmed', 'rejected', 'insufficient']);

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const value = argv[i];
    if (!value.startsWith('--')) args._.push(value);
    else if (value === '--validate' || value === '--share-fallback') args[value.slice(2)] = true;
    else args[value.slice(2)] = argv[++i];
  }
  return args;
}

function validateSchema(data) {
  const errors = [];
  const need = (condition, message) => { if (!condition) errors.push(message); };
  need(data && typeof data === 'object' && !Array.isArray(data), 'data 顶层必须是对象');
  if (!data || typeof data !== 'object') return errors;

  need(data.meta && data.meta.schemaVersion === 2, '缺 meta.schemaVersion=2');
  need(data.meta && Number.isSafeInteger(data.meta.uniqueEntries) && data.meta.uniqueEntries >= 0, 'meta.uniqueEntries 必须是非负安全整数');
  need(data.profile && typeof data.profile.headline === 'string' && data.profile.headline.trim(), '缺 profile.headline');
  need(data.profile && data.profile.role && data.profile.role.label, '缺 profile.role.label');
  need(data.profile && data.profile.role && EVIDENCE_LEVELS.has(data.profile.role.evidenceLevel), 'profile.role.evidenceLevel 无效');
  need(Array.isArray(data.insights) && data.insights.length > 0, 'insights 必须是非空数组');
  need(data.signals && Array.isArray(data.signals.industries) && Array.isArray(data.signals.functions), '缺 signals.industries/functions');
  need(Array.isArray(data.opportunities), 'opportunities 必须是数组');
  need(Array.isArray(data.actions), 'actions 必须是数组');
  if (data.people?.candidates !== undefined) {
    const people = data.people.candidates;
    need(Array.isArray(people) && people.every(item =>
      typeof item?.word === 'string' && item.word.trim() && item.word === item.word.trim() &&
      (item.freq == null || (Number.isSafeInteger(item.freq) && item.freq >= 0))),
    'people.candidates 必须是含原词和可选词频的数组');
  }
  need(data.privacy && Array.isArray(data.privacy.publicWords), '缺 privacy.publicWords');
  need(data.privacy?.publicRole == null || typeof data.privacy.publicRole === 'string', 'privacy.publicRole 必须是字符串');
  need(data.privacy?.publicInsightIds == null || Array.isArray(data.privacy.publicInsightIds), 'privacy.publicInsightIds 必须是数组');
  need(!data.privacy || data.privacy.publicTitle == null || typeof data.privacy.publicTitle === 'string', 'privacy.publicTitle 必须是字符串');
  need(!data.privacy || data.privacy.showPublicTitle == null || typeof data.privacy.showPublicTitle === 'boolean', 'privacy.showPublicTitle 必须是布尔值');
  need(typeof data.profile?.disclaimer === 'string' && data.profile.disclaimer.trim(), '缺 profile.disclaimer');
  need(data.methodology && Array.isArray(data.methodology.limitations) && data.methodology.limitations.length, '缺 methodology.limitations');

  if (errors.length) return errors;
  const ids = new Set();
  (data.insights || []).forEach((insight, index) => {
    const at = `insights[${index}]`;
    if (!insight || typeof insight !== 'object') return errors.push(at + ' 必须是对象');
    need(insight.id && insight.title && insight.claim, `${at} 缺 id/title/claim`);
    need(typeof insight.id === 'string' && !ids.has(insight.id), at + ' 需要唯一字符串 id');
    ids.add(insight.id);
    need(typeof insight.alternativeExplanation === 'string' && insight.alternativeExplanation.trim(),
      at + ' 缺 alternativeExplanation');
    need(STATUSES.has(insight.status), `${at}.status 无效`);
    need(EVIDENCE_LEVELS.has(insight.evidenceLevel), `${at}.evidenceLevel 无效`);
    need(Array.isArray(insight.supportingEvidence), `${at}.supportingEvidence 必须是数组`);
    if (insight.status !== 'insufficient') {
      need(insight.supportingEvidence?.length > 0, at + ' 需要支持证据，证据不足请标为 insufficient');
    }
    need(Array.isArray(insight.counterEvidence), `${at}.counterEvidence 必须是数组`);
    need(Array.isArray(insight.limitations) && insight.limitations.length > 0, `${at}.limitations 至少一条`);
  });

  for (const axis of ['industries', 'functions']) {
    (data.signals && data.signals[axis] || []).forEach((signal, index) => {
      if (!signal || typeof signal !== 'object') return errors.push('无效的信号记录');
      need(signal.name && Number.isFinite(signal.strength), `signals.${axis}[${index}] 缺 name/strength`);
      need(signal.strength >= 0 && signal.strength <= 100, `signals.${axis}[${index}].strength 必须为 0-100`);
      need(EVIDENCE_LEVELS.has(signal.evidenceLevel), `signals.${axis}[${index}].evidenceLevel 无效`);
      need(Array.isArray(signal.evidence), `signals.${axis}[${index}].evidence 必须是数组`);
    });
  }

  (data.opportunities || []).forEach((item, index) => {
    if (!item || typeof item !== 'object') return errors.push('无效的主题记录');
    need(item.topic && ['visible', 'partial', 'low'].includes(item.visibilityLevel), `opportunities[${index}] 缺 topic 或 visibilityLevel 无效`);
    need(EVIDENCE_LEVELS.has(item.evidenceLevel), `opportunities[${index}].evidenceLevel 无效`);
    need(Array.isArray(item.observedTerms) && Array.isArray(item.unseenTerms), `opportunities[${index}] 缺 observedTerms/unseenTerms`);
    need(item.limitation, `opportunities[${index}] 缺 limitation`);
  });

  return errors;
}

function parseTag(tag) {
  const match = String(tag).match(/^(.*)\((\d+)\)$/);
  return match ? { word: match[1], freq: Number(match[2]) } : { word: String(tag), freq: undefined };
}

function validateEvidenceWords(data, wordSource) {
  const corpus = loadCorpus(wordSource);
  return checkEvidence(data, corpus, toWordMap(corpus));
}

function checkEvidence(data, corpus, wordMap) {
  const errors = [];
  if (data.meta?.uniqueEntries !== corpus.quality.uniqueEntries) errors.push('去重词条数与词库不符');
  const mode = corpus.quality.frequencyMode;
  const declared = data.methodology?.quality?.frequencyMode ?? 'frequency';
  if (declared !== mode) errors.push('报告的 methodology.quality.frequencyMode 与原始词库模式不一致');
  for (const item of data.people?.candidates || []) {
    const entry = wordMap.get(item.word);
    if (!entry) errors.push('人物候选不在词库');
    else if (mode === 'presence' && item.freq != null) errors.push('词条覆盖模式不能提供人物频次');
    else if (item.freq != null && entry.freq !== item.freq) errors.push('人物候选词频与词库不符');
  }
  const tags = [];
  (data.insights || []).forEach((item) => tags.push(...(item.supportingEvidence || [])));
  for (const axis of ['industries', 'functions']) {
    (data.signals && data.signals[axis] || []).forEach((item) => tags.push(...(item.evidence || [])));
  }
  (data.languageMap && data.languageMap.groups || []).forEach((group) => tags.push(...(group.items || [])));
  (data.opportunities || []).forEach((item) => tags.push(...(item.observedTerms || [])));
  tags.push(...(data.privacy && data.privacy.publicWords || []));

  for (const tag of tags) {
    const { word, freq } = parseTag(tag);
    const entry = wordMap.get(word);
    if (mode === 'presence' && freq !== undefined) errors.push('词条覆盖模式不能提供词频标签');
    else if (!entry) errors.push(`证据词“${word}”不在词库`);
    else if (freq !== undefined && entry.freq !== freq) errors.push(`证据词“${word}”频次不符：data=${freq}, corpus=${entry.freq}`);
  }
  return errors;
}

function redactText(value, sensitiveWords) {
  let output = String(value || '');
  const words = [...sensitiveWords].filter(Boolean).sort((a, b) => b.length - a.length);
  for (const word of words) output = output.replace(new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '某位相关人');
  return output;
}

function buildShareData(data, brand = { enabled: false }) {
  const sensitive = collectSensitiveWords(data);
  const selected = publicInsights(data)
    .slice(0, 3)
    .map((item) => ({
      title: redactText(item.title, sensitive),
      claim: redactText(item.claim, sensitive),
      evidenceLevel: item.evidenceLevel,
      status: item.status,
    }));
  const metrics = buildShareMetrics(data);

  return {
    frequencyMode: data.methodology?.quality?.frequencyMode ?? 'frequency',
    headline: redactText(data.privacy.publicHeadline, sensitive),
    roleLabel: redactText(data.privacy.publicRole, sensitive),
    insights: selected,
    words: metrics.publicWords.slice(0, 8).map(item => item.word),
    publicWords: metrics.publicWords,
    publicTitle: selectPublicTitle(data),
    collection: metrics.collection,
    activeDomains: metrics.activeDomains,
    professionalWordCount: metrics.professionalWordCount,
    topPublicWords: metrics.topPublicWords,
    representativeWord: metrics.representativeWord,
    signals: metrics.signals,
    brand,
    methodologyNote: redactText(data.privacy.methodologyNote || '基于输入法词库的探索性工作语言分析，不是心理或能力测评。', sensitive),
    generatedAt: data.meta.generatedAt,
  };
}

function generate({ dataPath, outputPath, reportDesignPath, validate = false, shareOutputPath, shareImagePath, wordSource, brandConfigPath,
  shareBriefPath, shareDesignPath, shareFallback = false }) {
  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  const errors = validateSchema(data);
  if (wordSource && !errors.length) {
    const corpus = loadCorpus(wordSource);
    const wordMap = toWordMap(corpus);
    errors.push(...checkEvidence(data, corpus, wordMap));
    if (!errors.length && data.people?.candidates) {
      const words = new Set(data.people.candidates.map(item => item.word));
      data.people.candidates = Array.from(words, word => ({ word, freq: wordMap.get(word).freq }))
        .sort((a, b) => (b.freq ?? 0) - (a.freq ?? 0) || a.word.localeCompare(b.word, 'zh-CN'));
    }
  }
  if (errors.length) throw new Error(`报告数据校验失败：\n${errors.map((item) => `- ${item}`).join('\n')}`);
  if (data.methodology.quality?.frequencyMode === 'presence') {
    const note = '本次仅分析词条覆盖，没有可靠词频，无法判断使用次数。';
    if (!data.methodology.limitations.includes(note)) data.methodology.limitations.push(note);
  }
  if (shareImagePath && !shareOutputPath) throw new Error('生成分享图时必须同时提供 --share-output');
  if (!wordSource) throw new Error('请提供 --word-source 回查词库');
  if (Boolean(outputPath) !== Boolean(reportDesignPath)) throw new Error('请同时提供 --report-design <draft.html> 和 --output <report.html>');
  const outputs = [outputPath, shareBriefPath, shareOutputPath, shareImagePath].filter(Boolean).map(p => path.resolve(p));
  const inputs = [dataPath, reportDesignPath, wordSource, shareDesignPath, brandConfigPath].filter(Boolean).map(p => path.resolve(p));
  if (new Set(outputs).size !== outputs.length || inputs.some(p => outputs.includes(p))) {
    throw new Error('输入、设计稿和各项输出路径不能重复');
  }
  if (validate && outputs.length) throw new Error('--validate 仅校验数据，请勿指定输出');
  if (!validate && !outputs.length) throw new Error('请指定 --validate、--output、--share-brief 或 --share-output');
  const brand = (shareOutputPath || shareBriefPath || brandConfigPath) ? loadShareBrand(brandConfigPath) : { enabled: false };
  if ((shareDesignPath || shareFallback) && !shareOutputPath) throw new Error('请指定 --share-output');
  if (shareOutputPath && Boolean(shareDesignPath) === shareFallback) {
    throw new Error('请提供 --share-design <design.svg> 或明确选择 --share-fallback，两者不能同时使用');
  }

  const share = (shareOutputPath || shareBriefPath) && buildShareData(data, brand);
  const brief = (shareDesignPath || shareBriefPath) && buildBrief(share);
  const report = reportDesignPath && renderPrivateReport(data, reportDesignPath);
  const html = shareDesignPath
    ? renderDesign(shareDesignPath, brief, brand, collectSensitiveWords(data))
    : shareFallback && renderShareReport(share);

  if (outputPath) fs.writeFileSync(outputPath, report);
  if (shareBriefPath) fs.writeFileSync(shareBriefPath, JSON.stringify(brief, null, 2) + '\n');
  if (shareOutputPath) fs.writeFileSync(shareOutputPath, html);
  if (shareImagePath) renderShareImage(shareOutputPath, shareImagePath);
  return { privateOutput: outputPath, shareBrief: shareBriefPath || null, shareOutput: shareOutputPath || null, shareImage: shareImagePath || null };
}

if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  if (!args.data) {
    console.error('Usage: node scripts/generate_report.js --data <data.json> --word-source <词库.txt> [--validate] [--report-design <draft.html> --output <report.html>] [--share-brief <brief.json>] [--share-output <share.html> (--share-design <design.svg> | --share-fallback)] [--share-image <share.png>] [--brand-config <品牌.json>]');
    process.exit(1);
  }
  try {
    const result = generate({
      dataPath: args.data,
      outputPath: args.output,
      validate: args.validate,
      reportDesignPath: args['report-design'],
      shareBriefPath: args['share-brief'],
      shareDesignPath: args['share-design'],
      shareFallback: args['share-fallback'],
      shareOutputPath: args['share-output'],
      shareImagePath: args['share-image'],
      wordSource: args['word-source'],
      brandConfigPath: args['brand-config'],
    });
    console.log('✓ Validation OK');
    if (result.privateOutput) console.log(`Private report: ${result.privateOutput}`);
    if (result.shareBrief) console.log(`Share brief: ${result.shareBrief}`);
    if (result.shareOutput) console.log(`Share report: ${result.shareOutput}`);
    if (result.shareImage) console.log(`Share image: ${result.shareImage}`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

module.exports = { parseArgs, validateSchema, validateEvidenceWords, redactText, buildShareData, generate };
