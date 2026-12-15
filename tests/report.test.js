'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { validateSchema, validateEvidenceWords, buildShareData, generate } = require('../scripts/generate_report.js');
const { renderShareReport, renderTopWords } = require('../assets/share_template.js');

const { validData } = require('./fixture.js');

test('strict schema accepts evidence-grounded v2 data and rejects pseudo schemas', () => {
  assert.deepEqual(validateSchema(validData()), []);
  assert.ok(validateSchema({ header: { title: 'legacy' } }).length > 3);
  const negative = validData();
  negative.meta.uniqueEntries = -1;
  assert.match(validateSchema(negative).join(' '), /非负安全整数/);
});

test('validates every frequency-bearing evidence tag against canonical source', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ime-report-'));
  const source = path.join(dir, 'words.txt');
  fs.writeFileSync(source, '需求\t20\n代码\t10\n测试哥\t30\n');
  assert.deepEqual(validateEvidenceWords(validData(), source), []);
  const bad = validData();
  bad.insights[0].supportingEvidence = ['需求(21)'];
  assert.match(validateEvidenceWords(bad, source).join(' '), /频次不符/);
});

test('share data is built from a whitelist and removes people and source paths', () => {
  const data = validData();
  data.privacy.publicHeadline = '测试哥和我的工作语言';
  data.insights[0].claim = '测试哥经常和我讨论工程路径。';
  const share = buildShareData(data);
  const serialized = JSON.stringify(share);
  assert.doesNotMatch(serialized, /测试哥|private|source\.txt/);
  assert.match(share.headline, /某位相关人/);
  assert.deepEqual(share.words, ['需求', '代码']);
  assert.equal(share.insights.length, 1);
  assert.deepEqual(share.collection, { entries: 3 });
  assert.equal(share.activeDomains, 1);
  assert.equal(share.professionalWordCount, 1);
  assert.deepEqual(share.topPublicWords, [
    { word: '需求', freq: 20 },
    { word: '代码', freq: 10 },
  ]);
  assert.deepEqual(share.representativeWord, share.topPublicWords[0]);
  assert.equal(share.publicTitle, '系统化翻译者');
  assert.deepEqual(share.signals, [{ name: '技术/研发', strength: 90 }]);
});

test('public word frequency mismatch fails before writing reports', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ime-public-word-preflight-'));
  const dataPath = path.join(dir, 'data.json');
  const wordSource = path.join(dir, 'words.txt');
  const outputPath = path.join(dir, 'report.html');
  const shareOutputPath = path.join(dir, 'share.html');
  const data = validData();
  data.privacy.publicWords = ['需求(21)', '代码(10)'];
  fs.writeFileSync(dataPath, JSON.stringify(data));
  fs.writeFileSync(wordSource, '需求\t20\n代码\t10\n');
  assert.throws(
    () => generate({ dataPath, outputPath, shareOutputPath, wordSource }),
    /证据词“需求”频次不符/,
  );
  assert.equal(fs.existsSync(outputPath), false);
  assert.equal(fs.existsSync(shareOutputPath), false);
});

test('share report is a standalone 3:4 challenge poster without private content', () => {
  const brand = {
    enabled: true, companyName: '示例公司', brandName: 'Example Brand',
    articleUrl: '', qrDataUrl: '', cta: '扫码生成你的词库战报', showQrPlaceholder: true,
  };
  const html = renderShareReport(buildShareData(validData(), brand));
  assert.match(html, /MY IME ARCHIVE/);
  assert.match(html, /min-height:1200px/);
  assert.match(html, /我的输入法养了/);
  assert.match(html, /个词/);
  assert.doesNotMatch(html, /LV\.|等级/);
  assert.match(html, /点亮工作领域/);
  assert.match(html, /入榜专业词/);
  assert.match(html, /代表性高频词/);
  assert.match(html, /词库内相对信号/);
  assert.match(html, /我最常说的三个词/);
  assert.match(html, /top-word-rank">01/);
  assert.match(html, /需求/);
  assert.match(html, /20 次/);
  assert.match(html, /top-word-rank">02/);
  assert.match(html, /代码/);
  assert.match(html, /10 次/);
  assert.doesNotMatch(html, /top-word-rank">03/);
  assert.match(html, /你会把输入法养成什么职业角色/);
  assert.match(html, /IME-000003/);
  assert.match(html, /示例公司/);
  assert.match(html, /Example Brand/);
  assert.match(html, /公众号文章二维码/);
  assert.doesNotMatch(html, /测试哥|source\.txt|人物称呼/);
});

test('top word podium hides empty data and renders only one-to-three safe columns', () => {
  assert.equal(renderTopWords([]), '');
  assert.equal(renderTopWords(null), '');

  const one = renderTopWords([{ word: '<需求>', freq: 3200 }]);
  assert.match(one, /--top-count:1/);
  assert.match(one, /top-word-rank">01/);
  assert.match(one, /&lt;需求&gt;/);
  assert.match(one, /3,200 次/);
  assert.doesNotMatch(one, /top-word-rank">02/);

  const three = renderTopWords([
    { word: '业务', freq: 24349 },
    { word: '前端', freq: 17408 },
    { word: '团队', freq: 12318 },
    { word: '不会出现', freq: 99999 },
  ]);
  assert.match(three, /--top-count:3/);
  assert.match(three, /top-word-rank">01/);
  assert.match(three, /top-word-rank">02/);
  assert.match(three, /top-word-rank">03/);
  assert.match(three, /24,349 次/);
  assert.match(three, /17,408 次/);
  assert.match(three, /12,318 次/);
  assert.doesNotMatch(three, /不会出现|99,999/);
});

test('generation fails before writing when schema is invalid', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ime-generate-'));
  const dataPath = path.join(dir, 'bad.json');
  const outputPath = path.join(dir, 'report.html');
  fs.writeFileSync(dataPath, JSON.stringify({ header: { title: 'legacy' } }));
  assert.throws(() => generate({ dataPath, outputPath }), /校验失败/);
  assert.equal(fs.existsSync(outputPath), false);
});

test('invalid brand config fails before writing private or share reports', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ime-brand-preflight-'));
  const dataPath = path.join(dir, 'data.json');
  const outputPath = path.join(dir, 'report.html');
  const shareOutputPath = path.join(dir, 'share.html');
  const wordSource = path.join(dir, 'words.txt');
  fs.writeFileSync(wordSource, '需求\t20\n代码\t10\n测试哥\t30\n');
  const brandConfigPath = path.join(dir, 'brand.json');
  fs.writeFileSync(dataPath, JSON.stringify(validData()));
  fs.writeFileSync(brandConfigPath, JSON.stringify({
    enabled: true, companyName: '测试', brandName: 'Test',
    articleUrl: 'javascript:alert(1)', cta: '测试',
  }));
  assert.throws(() => generate({ dataPath, wordSource, shareOutputPath, brandConfigPath, shareFallback: true }), /HTTP\/HTTPS/);
  assert.equal(fs.existsSync(outputPath), false);
  assert.equal(fs.existsSync(shareOutputPath), false);
});
