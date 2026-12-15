'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { validData } = require('./fixture.js');
const { generate } = require('../scripts/generate_report.js');

function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ime-design-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = name => path.join(dir, name);
  const data = validData();
  data.privacy.publicWords.push('团队(15)', 'React(12)', '部署(8)');
  data.meta.uniqueEntries = 6;
  fs.writeFileSync(file('words.txt'), '需求\t20\n代码\t10\n测试哥\t30\n团队\t15\nReact\t12\n部署\t8\n');
  const options = {
    dataPath: file('data.json'), wordSource: file('words.txt'),
    shareBriefPath: file('brief.json'), shareOutputPath: file('share.html'), shareDesignPath: file('art.svg'),
  };
  function run(body = '<text>{{entries}}</text>') {
    fs.writeFileSync(options.dataPath, JSON.stringify(data));
    if (options.shareDesignPath) fs.writeFileSync(options.shareDesignPath,
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200">' + body + '</svg>');
    generate(options);
  }
  return { options, data, run, read: key => fs.readFileSync(options[key], 'utf8') };
}

test('brief contains only public material and can be produced before designing', t => {
  const { options, data, run, read } = setup(t);
  delete options.shareDesignPath;
  delete options.shareOutputPath;
  data.people.candidates.push({ word: '团队' });
  data.privacy.sensitiveWords = ['码', 'react'];
  data.privacy.publicInsightIds = [];
  data.privacy.showPublicTitle = false;
  delete data.privacy.publicHeadline;
  data.profile.role.label = '私人职位';
  data.profile.headline = '私人标题';
  run();
  const raw = read('shareBriefPath');
  assert.doesNotMatch(raw, /代码|团队|React|私人|系统化翻译者|source.txt|跨域操盘手/);
  assert.deepEqual(JSON.parse(raw).publicWords[0], { word: '需求', freq: 20 });
});

test('independent designs resolve source-backed text and differences, without legacy layout', t => {
  const { run, read } = setup(t);
  run('<text>{{word:代码}} {{freq:代码}} · {{gap:团队|代码}}</text>');
  assert.match(read('shareOutputPath'), /代码 10 · 5/);
  run('<circle cx="450" cy="600" r="300"/><text>这次只说{{word:部署}}</text>');
  const html = read('shareOutputPath');
  assert.match(html, /这次只说部署/);
  assert.doesNotMatch(html, /MY IME ARCHIVE|代码|1,850|跨域操盘手|source.txt/);
});

test('rejects stale, private or active designs before writing files', t => {
  const { run, data, options } = setup(t);
  data.privacy.sensitiveWords.push('机密');
  for (const body of ['<text>{{freq:Vue}}</text>', '<text>999次</text>', '<title>{{entries}}</title>',
    '<text>source.txt {{entries}}</text>', '<svg><text>{{entries}}</text></svg>', '<text>机密内容{{entries}}</text>',
    '<text>机&#23494;{{entries}}</text>', '<text>无依据</text>', '<script/>', '<foreignObject/>',
    '<text onclick="alert()">{{entries}}</text>', '<image href="https://example.org"/><text>{{entries}}</text>',
    '<rect fill="url(https://example.org)"/><text>{{entries}}</text>']) {
    assert.throws(() => run(body), /SVG/, body);
  }
  assert.equal(fs.existsSync(options.shareOutputPath), false);
  delete options.wordSource;
  assert.throws(() => run(), /word-source/);
});

test('a missing design never silently switches to the fallback', t => {
  const { run, options, read } = setup(t);
  delete options.shareDesignPath;
  assert.throws(() => run(), /share-design/);
  options.shareFallback = true;
  run();
  assert.match(read('shareOutputPath'), /MY IME ARCHIVE/);
});

test('creative cards use configured branding and embed QR bytes without exposing the path', t => {
  const { options, run, read } = setup(t);
  options.brandConfigPath = path.join(path.dirname(options.dataPath), 'brand.json');
  fs.writeFileSync(options.brandConfigPath, JSON.stringify({
    enabled: true, brandName: 'A & B', cta: '查看文章', articleUrl: 'https://example.org/', qrImage: 'private-qr.png',
  }));
  fs.writeFileSync(path.join(path.dirname(options.dataPath), 'private-qr.png'), 'bytes');
  assert.throws(() => run(), /brand/);
  run('<text>{{entries}} {{brand}} {{cta}}</text><image width="100" height="100" href="{{qr}}"/>');
  const html = read('shareOutputPath');
  assert.match(html, /A &amp; B/);
  assert.match(html, /data:image\/png;base64,/);
  assert.match(html, /https:\/\/example.org/);
  assert.doesNotMatch(html + read('shareBriefPath'), /private-qr/);
});

test('CLI accepts the explicit fallback and rejects conflicting modes', t => {
  const { options, run } = setup(t);
  run();
  const { spawnSync } = require('node:child_process');
  const cli = (...extra) => spawnSync(process.execPath, ['scripts/generate_report.js',
    '--data', options.dataPath, '--word-source', options.wordSource,
    '--share-output', options.shareOutputPath, '--share-fallback', ...extra], { encoding: 'utf8' });
  const result = cli();
  assert.equal(result.status, 0, result.stderr);
  assert.match(cli('--share-design', options.shareDesignPath).stderr, /不能同时使用/);
});

test('word count must match the source for creative work', t => {
  const { data, run } = setup(t);
  data.meta.uniqueEntries++;
  assert.throws(() => run(), /去重词条数/);
});
