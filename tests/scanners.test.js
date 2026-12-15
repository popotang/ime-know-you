'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { scan: scanSignals } = require('../scripts/signal_scanner.js');
const { scan: scanEnglish } = require('../scripts/english_scanner.js');
const { detect: detectNames } = require('../scripts/name_detector.js');
const { analyze: analyzeNoise } = require('../scripts/noise_detector.js');
const { scan: scanVisibility } = require('../scripts/topic_visibility_scanner.js');
const { buildEvidenceBundle } = require('../scripts/build_evidence_bundle.js');

function fixture(content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ime-scan-'));
  const file = path.join(dir, 'words.txt');
  fs.writeFileSync(file, content);
  return file;
}

test('signal scanner rejects reverse substring noise and deduplicates corpus', () => {
  const file = fixture([
    '的\t65535', '对\t13061', '算\t1065', '保险\t388',
    '代码\t4733', '代码\t4', '部署\t935', '接口\t700', '产品\t500',
  ].join('\n'));
  const result = scanSignals(file, 5);
  assert.equal(result.dataQuality.duplicateRows, 1);
  assert.deepEqual(result.industries['金融'].evidence, ['保险(388)']);
  assert.ok(result.functions['技术/研发'].evidence.every((tag) => !/^的|^对|^算/.test(tag)));
});

test('English scanner uses token boundaries and supports valid multi-category terms', () => {
  const file = fixture('chrome\t55\nHR BP\t30\nandroid\t70\nROI\t29\nPR review\t20\n');
  const result = scanEnglish(file, 5);
  assert.ok(!JSON.stringify(result.byCategory['人事招聘']).includes('chrome'));
  assert.ok(result.byCategory['人事招聘'].some((entry) => entry.word === 'HR BP'));
  assert.ok(!JSON.stringify(result.byCategory['数据财务']).includes('android'));
  assert.ok(result.byCategory['数据财务'].some((entry) => entry.word === 'ROI'));
});

test('English and signal scanners do not double count case variants', () => {
  const file = fixture('Agent\t100\nagent\t50\nAPI\t80\napi\t40\n');
  const english = scanEnglish(file, 5);
  const signals = scanSignals(file, 5);
  assert.equal(english.summary.totalEnglishEntries, 2);
  assert.equal(signals.functions['AI/算法'].wordCount, 1);
  assert.equal(signals.functions['技术/研发'].wordCount, 1);
});

test('people scanner describes candidates without claiming intimacy', () => {
  const file = fixture('方面\t1882\n周五\t1231\n任务\t865\n测试哥\t2876\n示例哥\t722\n');
  const result = detectNames(file, 30);
  assert.ok(!result.all.some((entry) => ['方面', '周五', '任务'].includes(entry.word)));
  assert.ok(result.all.some((entry) => entry.word === '测试哥' && entry.candidateConfidence === 'high'));
  assert.match(result.interpretation, /不代表亲密度/);
  assert.equal(result.tiers, undefined);
});

test('noise percentage counts unique noisy entries instead of overlapping rules', () => {
  const file = fixture('哈哈哈哈\t20\n正常词\t10\n');
  const result = analyzeNoise(file);
  assert.equal(result.summary.totalNoise, 1);
  assert.equal(result.summary.noisePercent, '50.0%');
  assert.ok(result.summary.ruleHitTotal >= result.summary.totalNoise);
});

test('topic scanner reports visibility and mandatory limitation', () => {
  const file = fixture('现金流\t20\nmonthly burn rate review\t15\n');
  const topics = [{
    topic: '经营语言', severity: '中', description: '经营数字的可见程度',
    chinese: ['现金流', '毛利率'], english: ['burn rate', 'ARR'],
  }];
  const result = scanVisibility(file, topics, 'auto');
  const detail = result.detailed['经营语言'];
  assert.equal(detail.visibilityScore, 50);
  assert.equal(detail.visibilityLevel, 'partial');
  assert.equal(detail.evidenceLevel, 'strong');
  assert.match(detail.limitation, /不能证明/);
  assert.equal(detail.missRate, undefined);
});

test('evidence bundle gives AI one clean contract and excludes people from top words', () => {
  const file = fixture('可以\t5000\n需求\t3200\n架构\t1850\n测试哥\t2200\n代码\t480\n团队\t300\nReact\t200\n');
  const bundle = buildEvidenceBundle(file, { minFreq: 5, peopleMinFreq: 30 });
  assert.equal(bundle.source.uniqueEntries, 7);
  assert.ok(bundle.observations.topWords.every((entry) => !['测试哥', '可以'].includes(entry.word)));
  assert.ok(bundle.reasoningContract.requiredInsightFields.includes('counterEvidence'));
  assert.match(bundle.privatePeopleCandidates.usage, /不得参与岗位/);
});

test('normal CLI summaries do not print candidate names or individual words', t => {
  const { spawnSync } = require('node:child_process');
  const input = fixture('测试哥\t220\nPrivateToken\t180\n哈哈哈哈\t170\n部署\t160\n');
  t.after(() => fs.rmSync(path.dirname(input), { recursive: true, force: true }));
  for (const name of ['name_detector', 'english_scanner', 'noise_detector', 'signal_scanner', 'frequency_tiers']) {
    const result = spawnSync(process.execPath, ['scripts/' + name + '.js', input], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.doesNotMatch(result.stdout, /测试哥|PrivateToken|哈哈哈哈|部署/);
  }
});

test('private candidates include surname nicknames but skip generic titles and work terms', () => {
  const file = fixture('老陈\t102\n小王\t98\n周老师\t75\n小于\t110\n副总\t80\n销售汇总\t90\nAlex哥\t72\n王五\t66\n');
  const people = buildEvidenceBundle(file).privatePeopleCandidates;
  assert.deepEqual(people.highConfidence.map(item => item.word), ['老陈', '小王', '周老师', 'Alex哥']);
  assert.equal(people.lowConfidenceCount, 1);
});
