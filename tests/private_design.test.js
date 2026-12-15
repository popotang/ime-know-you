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
