'use strict';

// 词典加载器：从 dicts/<locale>/<name>.json 读取语言词典，带缓存。
// 词典内容见 dicts/README.md。

const fs = require('fs');
const path = require('path');

const DICTS_ROOT = path.resolve(__dirname, '../../dicts');

const cache = new Map();

function loadDict(locale, name) {
  const key = `${locale}/${name}`;
  if (cache.has(key)) return cache.get(key);
  const file = path.join(DICTS_ROOT, locale, `${name}.json`);
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`无法加载词典 ${key}（${file}）: ${e.message}`);
  }
  cache.set(key, parsed);
  return parsed;
}

module.exports = { loadDict, DICTS_ROOT };
