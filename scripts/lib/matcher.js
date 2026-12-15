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

// 构造词频查找器：给定术语，返回词库中的命中频次（0 表缺失）。
// mode: exact（全精确）| substring（全双向包含）| auto（中英分治，默认）
function buildFrequencyLookup(dict, mode) {
  const entries = Object.entries(dict); // [[word, freq], ...]

  return function match(term) {
    if (term == null || term === '') return 0;

    if (mode === 'exact') {
      return dict[term] || 0;
    }

    if (mode === 'substring') {
      let best = 0;
      for (const [w, f] of entries) {
        if (w === term || w.includes(term) || term.includes(w)) best = Math.max(best, f);
      }
      return best;
    }

    // auto：中英文分治
    if (isEnglishTerm(term)) {
      // 英文：大小写不敏感 + 词边界，避免 "rate" 误命中 "generate"
      const re = new RegExp('\\b' + escapeRegExp(term) + '\\b', 'i');
      let best = 0;
      for (const [w, f] of entries) {
        if (re.test(w)) best = Math.max(best, f);
      }
      return best;
    }

    // 中文：精确 || 词库词包含术语（单向，避免短术语误吞长词库词的反向包含）
    if (dict[term]) return dict[term];
    let best = 0;
    for (const [w, f] of entries) {
      if (w.includes(term)) best = Math.max(best, f);
    }
    return best;
  };
}

module.exports = {
  escapeRegExp,
  isEnglishTerm,
  matchEnglishToken,
  matchTerm,
  semanticKey,
  buildFrequencyLookup,
};
