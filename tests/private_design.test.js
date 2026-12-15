'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { generate } = require('../scripts/generate_report.js');
const { validData } = require('./fixture.js');

function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ime-self-review-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = name => path.join(dir, name);
  const options = { dataPath: file('data.json'), wordSource: file('words.txt'),
    reportDesignPath: file('draft.html'), outputPath: file('report.html') };
  fs.writeFileSync(options.wordSource, '需求\t20\n代码\t10\n测试哥\t30\n');
  const data = validData();
  fs.writeFileSync(options.dataPath, JSON.stringify(data));
  const facts = ['claim', 'status', 'evidenceLevel', 'supportingEvidence', 'counterEvidence',
    'alternativeExplanation', 'limitations'].map(key => '{{insights.0.' + key + '}}').join(' ');
  const content = facts + ' {{profile.disclaimer}} {{meta.uniqueEntries}} {{methodology.limitations}} {{feedback.0}} {{exportFeedback}}';
  function run(draft) {
    fs.writeFileSync(options.dataPath, JSON.stringify(data));
    fs.writeFileSync(options.reportDesignPath, draft);
    generate(options);
    return fs.readFileSync(options.outputPath, 'utf8');
  }
  return { data, options, content, run };
}

test('agent chooses the structure and styling, data is escaped, feedback is local', t => {
  const { data, content, run } = setup(t);
  data.insights[0].claim = '<script>不可执行</script>';
  const html = run('<style>article{color:teal}</style><article>' + content + '</article>{{people}}');
  assert.match(html, /article\{color:teal\}/);
  assert.match(html, /&lt;script&gt;不可执行/);
  assert.match(html, /需求\(20\)/);
  assert.match(html, /<details><summary>[^<]+<\/summary>.*测试哥/);
  assert.match(html, /部分像/);
  assert.match(html, /ime-analysis-feedback.json/);
  assert.match(html, /Content-Security-Policy/);
  assert.doesNotMatch(html, /source\.txt|雷达|<script>不可执行/);
  const second = run('<main><h1>另一个角度</h1>' + content + '</main>');
  assert.match(second, /另一个角度/);
  assert.doesNotMatch(second, /测试哥|article\{/);
});

test('missing evidence, private fields and active drafts fail before writes', t => {
  const { run, content, options } = setup(t);
  for (const fragment of ['{{meta.sourceFile}}', '{{privacy.publicWords}}', '{{people.candidates.0.word}}',
    '{{insights.3.claim}}', '<script>alert(1)</script>', '<img src="https://example.org"/>',
    '<style>@import "evil.css"</style>', '<a href="https://example.org">链接</a>', '<p onclick="x()">']) {
    assert.throws(() => run(content + fragment), /报告设计/);
  }
  assert.throws(() => run(content.replace('{{insights.0.supportingEvidence}}','')), /supportingEvidence/);
  assert.throws(() => run(content.replace('{{insights.0.counterEvidence}}','')), /counterEvidence/);
  assert.equal(fs.existsSync(options.outputPath), false);
  assert.throws(() => generate({ ...options, reportDesignPath: null }), /report-design/);
  assert.throws(() => generate({ ...options, wordSource: null }), /word-source/);
});

test('CLI can check evidence without writing, then compile the private report', t => {
  const { options, content } = setup(t);
  fs.writeFileSync(options.reportDesignPath, '<main>' + content + '</main>');
  const cli = (...args) => spawnSync(process.execPath, ['scripts/generate_report.js',
    '--data', options.dataPath, '--word-source', options.wordSource, ...args], { encoding: 'utf8' });
  const checked = cli('--validate');
  assert.equal(checked.status, 0, checked.stderr);
  assert.equal(fs.existsSync(options.outputPath), false);
  const compiled = cli('--report-design', options.reportDesignPath, '--output', options.outputPath);
  assert.equal(compiled.status, 0, compiled.stderr);
  assert.match(fs.readFileSync(options.outputPath, 'utf8'), /需求\(20\)/);
});

test('share-only generation leaves an existing private report untouched and cannot overwrite its inputs', t => {
  const { run, content, options } = setup(t);
  const original = run('<article>' + content + '</article>');
  const { dataPath, wordSource, outputPath } = options;
  generate({ dataPath, wordSource, shareBriefPath: outputPath + '.json' });
  assert.equal(fs.readFileSync(outputPath, 'utf8'), original);
  assert.throws(() => generate({ dataPath, wordSource, shareBriefPath: wordSource }), /路径不能重复/);
});

test('claims need evidence unless explicitly marked insufficient', t => {
  const { run, content, data } = setup(t);
  data.insights[0].supportingEvidence = [];
  assert.throws(() => run(content), /insufficient/);
  data.insights[0].status = 'insufficient';
  data.insights[0].evidenceLevel = 'insufficient';
  assert.match(run(content), /证据不足/);
});

test('local feedback continues to work with storage disabled and exports only corrections', t => {
  const { run, content } = setup(t);
  const html = run(content);
  const script = html.match(/<script [^>]*>([\s\S]+)<\/script>/)[1];
  const listeners = new Map();
  const button = textContent => ({
    textContent, setAttribute(key, value) { this[key] = value; },
    addEventListener(event, cb) { listeners.set(textContent, cb); },
  });
  const controls = [button('像我'), button('不像')];
  const group = { dataset: { imeFeedback: 'anchor' }, querySelectorAll: () => controls };
  const link = { click() {} };
  const document = {
    currentScript: { dataset: { report: 'review' } },
    querySelectorAll: selector => selector === '[data-ime-feedback]' ? [group] : [button('export')],
    createElement: () => link,
  };
  let exported;
  require('node:vm').runInNewContext(script, {
    document, setTimeout() {}, Blob: class { constructor(parts) { exported = JSON.parse(parts[0]); } },
    URL: { createObjectURL: () => 'blob:local' },
  });
  listeners.get('不像')();
  assert.equal(controls[1]['aria-pressed'], 'true');
  listeners.get('export')();
  assert.equal(link.download, 'ime-analysis-feedback.json');
  assert.deepEqual(exported.feedback, { anchor: '不像' });
  assert.doesNotMatch(JSON.stringify(exported), /需求|测试哥|source.txt/);
});

test('private names are deduplicated, ordered by source frequency and isolated from public output', t => {
  const { data, options, content, run } = setup(t);
  fs.appendFileSync(options.wordSource, '老陈\t40\n老陈\t92\n');
  data.meta.uniqueEntries++;
  data.people.candidates.push({ word: '老陈' }, { word: '测试哥' });
  data.privacy.publicWords.push('老陈(92)');
  data.privacy.publicHeadline = '老陈和测试哥';
  options.shareBriefPath = options.outputPath + '.json';
  const html = run(content + '{{people}}');
  assert.match(html, /<details><summary>我常提到谁？.*老陈<\/strong> <small>词频 92.*测试哥<\/strong> <small>词频 30/);
  assert.equal(html.match(/<li data-ime-person>/g).length, 2);
  assert.doesNotMatch(fs.readFileSync(options.shareBriefPath, 'utf8'), /老陈|测试哥|分享给他|你的输入法认识我/);
  data.people.candidates = [];
  assert.doesNotMatch(run(content + '{{people}}'), /分享给他|clipboard|我常提到谁/);
});

test('unverified candidates and fabricated frequencies fail without echoing names', t => {
  const { data, content, run } = setup(t);
  for (const item of [null, {}, { word: '  ' }, { word: '老陈' }, { word: '测试哥', freq: 9000 }]) {
    data.people.candidates = [item];
    assert.throws(() => run(content + '{{people}}'), e =>
      /人物候选|people.candidates/.test(e.message) && !/老陈|测试哥/.test(e.message));
  }
});

test('WeChat copy uses one preview, optional link and manual fallback without sending anything', async t => {
  const { data, options, content, run } = setup(t);
  fs.appendFileSync(options.wordSource, '老陈\t99\n');
  data.meta.uniqueEntries++;
  data.people.candidates.push({ word: '老陈' });
  const html = run(content + '{{people}}');
  const copied = [];
  const rows = Array.from(html.matchAll(/<textarea [^>]+>([^<]+)<\/textarea>/g), match => {
    const preview = { defaultValue: match[1], focus() {}, select() { this.selected = true; } };
    const control = () => ({ addEventListener(event, fn) { this[event] = fn; } });
    const ui = { textarea: preview, input: control(), button: control(), '[role="status"]': {} };
    return { ...ui, querySelector: key => ui[key] };
  });
  const document = {
    currentScript: { dataset: { report: 'review' } },
    querySelectorAll: selector => selector === '[data-ime-person]' ? rows : [],
  };
  const navigator = { clipboard: { writeText: async text => copied.push(text) } };
  const script = html.match(/<script [^>]*>([\s\S]+)<\/script>/)[1];
  require('node:vm').runInNewContext(script, { document, navigator });
  const [first, second] = rows;
  assert.deepEqual(copied, []);
  await first.button.click();
  assert.equal(copied[0], first.textarea.value);
  assert.match(copied[0], /^老陈，.*IME Know You.*认识我吗？$/);
  assert.doesNotMatch(copied[0], /测试哥|99|需求|https:|source/);
  second.input.checked = true;
  second.input.change();
  await second.button.click();
  assert.equal(copied[1], second.textarea.value);
  assert.match(copied[1], /^测试哥，.*\nhttps:\/\/github.com\/popotang\/ime-know-you$/);
  second.input.checked = false;
  second.input.change();
  assert.doesNotMatch(second.textarea.value, /https:|老陈/);
  delete navigator.clipboard;
  await second.button.click();
  assert.equal(second.textarea.selected, true);
  assert.match(second['[role="status"]'].textContent, /手动复制/);
  assert.equal(copied.length, 2);
});
