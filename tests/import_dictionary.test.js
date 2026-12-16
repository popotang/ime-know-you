'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { loadCorpus, parseCorpusText } = require('../scripts/lib/corpus');
const { buildEvidenceBundle } = require('../scripts/build_evidence_bundle');
const { scan } = require('../scripts/topic_visibility_scanner');
const { extract } = require('../scripts/frequency_tiers');
const { generate } = require('../scripts/generate_report');
const { validData } = require('./fixture');

function workspace(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ime-import-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = name => path.join(dir, name);
  function run(...args) {
    return spawnSync(process.env.IME_PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),
      ['-X', 'utf8', 'scripts/parsers/import_dictionary.py', ...args], { encoding: 'utf8' });
  }
  function convert(name, bytes) {
    const input = file(name);
    const output = file(name + '.txt');
    fs.writeFileSync(input, bytes);
    const r = run(input, output);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(fs.readFileSync(input), Buffer.from(bytes));
    assert.doesNotMatch(r.stdout + r.stderr, /需求|代码|测试哥/);
    return { output, stats: JSON.parse(r.stdout), corpus: loadCorpus(output) };
  }
  return { file, run, convert };
}

// Build fixtures in memory. Never commit user dictionaries or generated reports.
function microsoft(words) {
  const bytes = Buffer.alloc(0x2400 + 60 * words.length);
  bytes.write('55aa88810200600055aa55aa', 0, 'hex');
  bytes.writeUInt32LE(words.length, 12);
  words.forEach((word, i) => {
    const start = 0x2400 + 60 * i;
    bytes[start + 10] = word.length;
    bytes.write(word, start + 12, 48, 'utf16le');
  });
  return bytes;
}

function baiduLine(text) {
  const b = Buffer.from(text, 'utf16le');
  for (let i = 0; i + 4 <= b.length; i += 4) {
    const n = b.readUInt32LE(i);
    b.writeUInt32LE(((n >>> 3) | (n << 29)) >>> 0, i);
  }
  for (let i = 0; i < b.length; i++) b[i] ^= [36, 35, 56, 45][i % 4];
  const alphabet = 'qogjOuCRNkfil5p4SQ3LAmxGKZTdesvB6z_YPahMI9t80rJyHW1DEwFbc7nUVX2-';
  let encoded = '';
  for (let i = 0; i < b.length; i += 3) {
    const [a, c = 0, d = 0] = b.subarray(i);
    encoded += alphabet[a & 63] + alphabet[c & 63] + alphabet[d & 63] +
      alphabet[((a >> 6) << 4) | ((c >> 6) << 2) | (d >> 6)];
  }
  return encoded + 'ABC'[b.length % 3] + '\0\n\0';
}

function baidu(words) {
  const lines = ['<cnword>', ...words.map(w => w + '(ci|yu) 99 24 100 N N'),
    '<enword>', 'privateEmail 23 24 100 N N', '<sysusrword>', '系统(sys) 22 24 100 N N'];
  return Buffer.from('\xff\xfe' + lines.map(baiduLine).join(''), 'latin1');
}

function sogou() {
  const b = Buffer.alloc(0x80);
  b.write('SGPU');
  [80, 4, 1, 84, 44, 44].forEach((n, i) => b.writeUInt32LE(n, 56 + 4 * i));
  b.writeUInt16LE(56, 84);
  b.writeUInt16LE(6, 95);
  b.writeUInt16LE(4, 97);
  b.write('需求', 99, 'utf16le');
  return b;
}

test('QQ UTF-16LE, alternatives, UTF-8 and legacy TSV retain real frequencies', t => {
  const { convert } = workspace(t);
  const qq = convert('无扩展名', Buffer.from("\uFEFFxu'qiu 需求 80, xu'q 3\r\nmalformed\r\nxu'qiu 需求 37\r\n", 'utf16le'));
  assert.deepEqual(qq.stats, { source: 'qq', mode: 'frequency', accepted: 2, skipped: 1 });
  assert.deepEqual(qq.corpus.entries, [{ word: '需求', freq: 80, pinyins: ["xu'qiu"], variants: 2 }]);
  assert.equal(convert('qq.txt', "dai'ma 代码 12").corpus.entries[0].freq, 12);
  assert.equal(convert('plain.tsv', '代码\t0\n').corpus.entries[0].freq, 0);
  const sg = convert('renamed.dat', sogou());
  assert.equal(sg.stats.source, 'sogou');
  assert.equal(sg.corpus.entries[0].freq, 56);
});

test('Baidu extracts only personal Chinese words and never interprets rank as frequency', t => {
  const { convert } = workspace(t);
  const result = convert('backup.bin', baidu(['代码', '需求', '代码', '活动页']));
  assert.equal(result.stats.source, 'baidu');
  assert.equal(result.stats.accepted, 4);
  assert.equal(result.corpus.quality.uniqueEntries, 3);
  assert.equal(result.corpus.quality.sourceFormat, 'baidu');
  assert.ok(result.corpus.entries.every(e => e.freq === null));
  assert.doesNotMatch(fs.readFileSync(result.output, 'utf8'), /99|privateEmail|系统/);
});

test('Microsoft UDL handles an invalid record without losing alignment', t => {
  const { convert } = workspace(t);
  const result = convert('new.bin', microsoft(['需求', '十三个字就会超过记录容量限制', '代码', '代码']));
  assert.deepEqual(result.stats, { source: 'microsoft', mode: 'presence', accepted: 3, skipped: 1 });
  assert.equal(result.corpus.quality.duplicateRows, 1);
  assert.equal(result.corpus.entries.length, 2);
  assert.ok(result.corpus.entries.every(e => e.freq === null));
});

test('missing exports get actionable guidance before any output is created', t => {
  const { run, file } = workspace(t);
  const output = file('new/parsed.txt');
  const missing = file('私人词库.bin');
  for (const [result, reason] of [
    [run(), /请提供个人词库文件的路径/],
    [run(missing, output), /未找到指定文件/],
    [run(file('.')), /文件夹/],
  ]) {
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, reason);
    assert.match(result.stderr, /搜狗.*百度.*微软.*ChsPinyinUDL.*QQ/);
    assert.doesNotMatch(result.stderr, /私人词库|ime-import-|Traceback/);
  }
  fs.writeFileSync(missing, '');
  const empty = run(missing, output);
  assert.notEqual(empty.status, 0);
  assert.match(empty.stderr, /文件为空.*重新导出/);
  assert.equal(fs.existsSync(file('new')), false);
});

test('rejects unsupported, damaged, empty and mixed inputs without overwriting', t => {
  const { run, file } = workspace(t);
  const input = file('个人备份.bin'), output = file('parsed.txt');
  const badIndex = sogou();
  badIndex.writeUInt32LE(0xffffffff, 64);
  for (const data of ['not pinyin 42', 'SGSG', 'mschxudp', 'SGPU', '未知格式', '', "ci 词 10\n代码\t5", '词\t-',
    microsoft(['代码']).subarray(0, -1), microsoft(['']), baidu(['需求']).subarray(0, -20),
    badIndex, Buffer.from([255, 254, 255])]) {
    fs.writeFileSync(input, data);
    const r = run(input, output);
    assert.notEqual(r.status, 0, "invalid input bytes: " + data.length + " " + r.stdout);
    assert.ok(r.stderr.length);
    assert.doesNotMatch(r.stderr, /Traceback|个人备份|需求|代码/);
    assert.equal(fs.existsSync(output), false);
  }
  fs.writeFileSync(input, '代码\t10');
  fs.writeFileSync(output, 'existing');
  assert.notEqual(run(input, input).status, 0);
  assert.notEqual(run(input, output).status, 0);
  assert.equal(fs.readFileSync(output, 'utf8'), 'existing');
  assert.equal(fs.readFileSync(input, 'utf8'), '代码\t10');
  assert.throws(() => parseCorpusText('代码\t20\n#ime-know-you/v1\tbaidu\tpresence'), /模式/);
  assert.throws(() => parseCorpusText('代码\t-\n'), /模式/);
  assert.throws(() => parseCorpusText('#ime-know-you/v1\tbaidu\tpresence\n代码\t5'), /模式/);
});

test('presence mode keeps topic and role evidence, hides frequencies, filters people', t => {
  const { convert, file } = workspace(t);
  const { output } = convert('ChsPinyinUDL.dat', microsoft(['代码','需求评审','测试哥','ROI','API']));
  const bundle = buildEvidenceBundle(output);
  assert.deepEqual(bundle.observations.topWords, []);
  assert.ok(!bundle.observations.sampleWords.includes('测试哥'));
  assert.ok(bundle.privatePeopleCandidates.highConfidence.some(x => x.word === '测试哥'));
  assert.ok(bundle.observations.functions.some(x => x.evidence.includes('代码')));
  assert.equal(bundle.observations.english.totalEntries, 2);
  assert.doesNotMatch(JSON.stringify(bundle), /代码\(|ROI\(|freq1Percent|reliableEntries/);
  const result = scan(output, [{ topic: '产品', chinese: ['需求','复购'], english: ['ROI'] }], 'auto');
  assert.deepEqual(result.detailed['产品'].observedTerms, ['需求评审', 'ROI']);
  assert.deepEqual(result.detailed['产品'].unseenTerms, ['复购']);
  assert.equal(result.detailed['产品'].significantCount, null);
  assert.equal(extract(output, file('tiers')).stats.available, false);
  assert.equal(fs.existsSync(file('tiers')), false);
});

for (const format of ['microsoft','baidu','qq']) {
  test(format + ' to private report, public brief, SVG and fallback', t => {
    const { convert, file } = workspace(t);
    const words = ['需求','代码','测试哥', ...Array.from({ length: 32 }, (_, i) => '样本' + i)];
    const presence = format !== 'qq';
    const bytes = format === 'microsoft' ? microsoft(words) : format === 'baidu' ? baidu(words) :
      words.map((word,i) => 'pin ' + word + ' ' + ([20,10,30][i] || 1)).join('\n');
    const { output } = convert('backup', bytes);
    const evidence = buildEvidenceBundle(output);
    const data = validData();
    data.meta.uniqueEntries = words.length;
    data.methodology.quality = evidence.dataQuality;
    if (presence) {
      data.profile.narrative = '工作词条覆盖';
      data.people.candidates = [{ word: '测试哥' }];
      data.insights[0].supportingEvidence = ['需求','代码'];
      data.signals.industries[0].evidence = ['需求'];
      data.signals.functions[0].evidence = ['代码'];
      data.languageMap.groups[0].items = ['代码'];
      data.privacy.publicWords = ['需求','代码','测试哥'];
    }
    const opts = { dataPath: file('data.json'), wordSource: output, reportDesignPath: file('draft.html'),
      outputPath: file('report.html'), shareBriefPath: file('brief.json'),
      shareDesignPath: file('design.svg'), shareOutputPath: file('share.html') };
    const fields = ['claim','status','evidenceLevel','supportingEvidence','counterEvidence','alternativeExplanation','limitations'];
    fs.writeFileSync(opts.reportDesignPath, fields.map(k => '{{insights.0.'+k+'}}').join(' ') +
      ' {{profile.disclaimer}} {{meta.uniqueEntries}} {{methodology.limitations}} {{feedback.0}} {{exportFeedback}} {{people}}');
    const draw = content => fs.writeFileSync(opts.shareDesignPath,
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200"><text>'+content+'</text></svg>');
    const run = () => {
      fs.writeFileSync(opts.dataPath, JSON.stringify(data));
      generate(opts);
    };
    draw('{{word:需求}}');
    run();
    const brief = JSON.parse(fs.readFileSync(opts.shareBriefPath));
    assert.equal(brief.frequencyMode, presence ? 'presence' : 'frequency');
    assert.deepEqual(brief.publicWords[0], { word: '需求', freq: presence ? null : 20 });
    assert.doesNotMatch(JSON.stringify(brief), /测试哥/);
    const html = fs.readFileSync(opts.outputPath, 'utf8');
    assert.match(html, /分享给他.*测试哥，我用 IME Know You/);
    assert.doesNotMatch(fs.readFileSync(opts.shareOutputPath, 'utf8'), /测试哥|复制微信文案/);
    if (presence) {
      assert.match(html, /没有可靠词频/);
      assert.match(html, /我的输入法记住了谁/);
      assert.doesNotMatch(html, /<small>词频|我常提到谁/);
    }
    else assert.match(html, /需求\(20\)/);
    assert.match(fs.readFileSync(opts.shareOutputPath, 'utf8'), /需求/);
    generate({ ...opts, shareDesignPath: null, shareFallback: true });
    if (presence) {
      assert.doesNotMatch(fs.readFileSync(opts.shareOutputPath, 'utf8'), /高频词|我最常说|\d+ 次/);
      for (const invalid of ['{{freq:需求}}','{{gap:需求|代码}}']) {
        draw(invalid);
        assert.throws(run, /无可靠词频/);
      }
      data.privacy.publicWords = ['需求(1)'];
      assert.throws(run, /不能提供词频/);
      data.methodology.quality.frequencyMode = 'frequency';
      assert.throws(run, /frequencyMode/);
    }
  });
}
