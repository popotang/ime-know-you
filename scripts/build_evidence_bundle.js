#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { loadCorpus } = require('./lib/corpus.js');
const { scan: scanSignals } = require('./signal_scanner.js');
const { scan: scanEnglish } = require('./english_scanner.js');
const { detect: detectPeople } = require('./name_detector.js');
const { analyze: analyzeNoise } = require('./noise_detector.js');
const { extract: extractFrequency } = require('./frequency_tiers.js');

// 高频通用词停用表见 dicts/zh-CN/top-word-stoplist.json
const { loadDict } = require('./lib/dicts.js');
const TOP_WORD_STOPLIST = new Set(loadDict('zh-CN', 'top-word-stoplist'));

function rankedSignals(items, limit = 6) {
  return items
    .filter((item) => item.score > 0)
    .slice(0, limit)
    .map((item) => ({
      name: item.name,
      relativeStrength: item.relativeStrength,
      evidenceLevel: item.evidenceLevel,
      evidence: item.evidence,
      evidenceDetails: item.evidenceDetails,
    }));
}

function buildEvidenceBundle(inputPath, options = {}) {
  const minFreq = Number(options.minFreq) || 5;
  const corpus = loadCorpus(inputPath);
  const signals = scanSignals(inputPath, minFreq);
  const english = scanEnglish(inputPath, minFreq);
  const people = detectPeople(inputPath, Number(options.peopleMinFreq) || 30);
  const noise = analyzeNoise(inputPath);
  const frequency = extractFrequency(inputPath, null);
  const personWords = new Set(people.all.map((item) => item.word));
  const noiseWords = new Set(Object.values(noise.noise).flatMap((rule) => rule.examples));
  const presence = corpus.quality.frequencyMode === 'presence';
  const candidates = presence ? corpus.entries : [...frequency.tiers.high, ...frequency.tiers.mid];
  const selectedWords = candidates
    .filter((entry) => entry.word.length > 1 || /[a-z]/i.test(entry.word))
    .filter((entry) => !personWords.has(entry.word) && !noiseWords.has(entry.word))
    .filter((entry) => !TOP_WORD_STOPLIST.has(entry.word))
    .slice(0, 50);

  return {
    schemaVersion: 1,
    source: { fileName: path.basename(inputPath), uniqueEntries: corpus.quality.uniqueEntries },
    dataQuality: corpus.quality,
    observations: {
      topWords: presence ? [] : selectedWords,
      ...(presence && { sampleWords: selectedWords.map(item => item.word) }),
      industries: rankedSignals(signals.topIndustries),
      functions: rankedSignals(signals.topFunctions),
      english: {
        totalEntries: english.summary.totalEnglishEntries,
        categories: english.summary.categories,
        topUncategorized: english.summary.topUncategorized,
      },
      noise: noise.summary,
    },
    privatePeopleCandidates: {
      interpretation: people.interpretation,
      highConfidence: people.all.filter((item) => item.candidateConfidence === 'high'),
      lowConfidenceCount: people.all.filter((item) => item.candidateConfidence !== 'high').length,
      usage: '仅供用户确认，不得参与岗位、人格或关系推理，不得进入公开分享。',
    },
    reasoningContract: {
      requiredInsightFields: [
        'id', 'type', 'title', 'claim', 'status', 'evidenceLevel', 'supportingEvidence',
        'counterEvidence', 'alternativeExplanation', 'limitations', 'reflectionQuestion', 'public',
      ],
      evidenceLevels: ['strong', 'medium', 'weak', 'insufficient'],
      forbiddenClaims: [
        '人格或心理诊断', '能力百分比', '未经校准的概率', '词条缺失等于认知缺陷', '人物频次等于关系亲密度',
      ],
      ...(presence && { frequencyCaution: '仅可比较词条覆盖。样本按字面排序，禁止使用次数、排名、频次差或熟练度评分。' }),
      topWordCaution: '高频词中仍可能包含未识别的姓名、品牌或项目专名；陌生专名必须先让用户确认，不得直接用于人格或岗位推断。',
    },
  };
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const value = argv[i];
    if (!value.startsWith('--') && !args.input) args.input = value;
    else if (value.startsWith('--')) args[value.slice(2)] = argv[++i];
  }
  return args;
}

if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  if (!args.input || !args.output) {
    console.error('Usage: node scripts/build_evidence_bundle.js <input.txt> --output <evidence_bundle.json> [--min-freq 5]');
    process.exit(1);
  }
  try {
    const bundle = buildEvidenceBundle(args.input, { minFreq: args['min-freq'], peopleMinFreq: args['people-min-freq'] });
    fs.writeFileSync(args.output, JSON.stringify(bundle, null, 2));
    console.log(`Evidence bundle: ${args.output}`);
    console.log(`Unique entries: ${bundle.dataQuality.uniqueEntries}`);
    console.log(`Top industry: ${bundle.observations.industries[0]?.name || '信息不足'}`);
    console.log(`Top function: ${bundle.observations.functions[0]?.name || '信息不足'}`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

module.exports = { buildEvidenceBundle, rankedSignals, TOP_WORD_STOPLIST };
