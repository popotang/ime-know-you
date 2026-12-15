'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadDict } = require('../scripts/lib/dicts.js');

test('zh-CN dictionaries load and have expected shape', () => {
  const industries = loadDict('zh-CN', 'signal-industries');
  const functions = loadDict('zh-CN', 'signal-functions');
  const english = loadDict('zh-CN', 'english-categories');
  const nameDetector = loadDict('zh-CN', 'name-detector');
  const stoplist = loadDict('zh-CN', 'top-word-stoplist');

  assert.equal(Object.keys(industries).length, 14);
  assert.equal(Object.keys(functions).length, 13);
  assert.equal(Object.keys(english).length, 11);

  for (const axis of [industries, functions]) {
    for (const [name, entry] of Object.entries(axis)) {
      assert.ok(Array.isArray(entry.keywords), `${name} keywords must be an array`);
      for (const kw of entry.keywords) {
        if (typeof kw === 'string') {
          assert.ok(kw.length > 0, `${name} has an empty keyword`);
        } else {
          assert.equal(typeof kw.kw, 'string', `${name} weighted keyword needs kw`);
          assert.equal(typeof kw.w, 'number', `${name} weighted keyword needs numeric w`);
        }
      }
    }
  }

  for (const [cat, terms] of Object.entries(english)) {
    assert.ok(Array.isArray(terms) && terms.length > 0, `${cat} must be a non-empty array`);
  }

  assert.equal(typeof nameDetector.surnames, 'string');
  assert.ok(nameDetector.surnames.length > 50);
  assert.ok(Array.isArray(nameDetector.nonNameTerms));
  assert.equal(typeof nameDetector.suffixMap, 'object');

  assert.ok(Array.isArray(stoplist) && stoplist.length > 0);
  for (const word of stoplist) assert.ok(typeof word === 'string' && word.length > 0);
});

test('loadDict caches results and fails loudly on unknown dicts', () => {
  assert.equal(loadDict('zh-CN', 'signal-industries'), loadDict('zh-CN', 'signal-industries'));
  assert.throws(() => loadDict('zh-CN', 'no-such-dict'), /无法加载词典/);
});
