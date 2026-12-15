'use strict';

// 本模块有两个匹配家族，语义不同、不要混用：
// - matchTerm / matchEnglishToken：严格谓词匹配，用于行业/职能信号与英文术语分类扫描。
//   英文按非字母数字 token 边界匹配（HR 不命中 chrome，ROI 不命中 android）。
// - buildFrequencyLookup：主题可见度的“术语 → 词库频次”查找。英文用 \b 词边界，
//   中文允许“词库词包含术语”的单向包含。边界规则与 matchEnglishToken 有意不同，
//   改任一边都会改变扫描结果。

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isEnglishTerm(term) {
  return /[a-z]/i.test(String(term));
}

function matchEnglishToken(word, term) {
  const normalized = String(term || '').trim();
  if (!normalized) return false;
  const re = new RegExp(`(^|[^a-z0-9])${escapeRegExp(normalized)}(?=$|[^a-z0-9])`, 'i');
  return re.test(String(word || ''));
}

function matchTerm(word, spec) {
  const normalizedWord = String(word || '').trim();
  const normalized = typeof spec === 'string' ? { term: spec } : (spec || {});
  const term = String(normalized.term || normalized.kw || '').trim();
  const mode = normalized.mode || 'exact';
  if (!normalizedWord || !term) return false;

  if (isEnglishTerm(term)) return matchEnglishToken(normalizedWord, term);
  if (normalizedWord === term) return true;
  if (mode === 'contains' && term.length >= 2) return normalizedWord.includes(term);
  return false;
}

// 语义去重键：英文词条按大小写归一，中文词条保持原样
function semanticKey(word) {
  return /[a-z]/i.test(word) ? word.toLocaleLowerCase('en-US') : word;
}

// Return the actual matching entry so partial matches can be checked against the source.
// An absent entry is undefined; a present entry can have a null frequency.
function buildEntryLookup(entries, mode = 'auto') {
  const exact = new Map(entries.map(entry => [entry.word, entry]));
  return function match(term) {
    if (!term) return undefined;
    if (mode === 'exact') return exact.get(term);
    const substring = mode === 'substring';
    const english = !substring && isEnglishTerm(term);
    if (!substring && !english && exact.has(term)) return exact.get(term);
    const regex = english ? new RegExp('\\b' + escapeRegExp(term) + '\\b', 'i') : null;
    let best;
    for (const entry of entries) {
      const word = entry.word;
      const hit = regex ? regex.test(word) : word.includes(term) || (substring && term.includes(word));
      if (hit && (!best || entry.freq > best.freq)) best = entry;
    }
    return best;
  };
}

function buildFrequencyLookup(dict, mode) {
  const lookup = buildEntryLookup(Object.entries(dict).map(([word, freq]) => ({ word, freq })), mode);
  return term => lookup(term)?.freq ?? 0;
}

module.exports = {
  escapeRegExp,
  isEnglishTerm,
  matchEnglishToken,
  matchTerm,
  semanticKey,
  buildEntryLookup,
  buildFrequencyLookup,
};
