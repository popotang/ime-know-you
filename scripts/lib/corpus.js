'use strict';

const fs = require('fs');

function parseCorpusText(text, options = {}) {
  const rawLines = String(text == null ? '' : text).split(/\r?\n/);
  const byWord = new Map();
  let invalidRows = 0;
  let blankRows = 0;
  let validRows = 0;

  for (const rawLine of rawLines) {
    if (!rawLine.trim()) {
      blankRows++;
      continue;
    }

    const [rawWord, rawFreq, rawPinyin = ''] = rawLine.split('\t');
    const word = String(rawWord || '').trim();
    const freqText = String(rawFreq == null ? '' : rawFreq).trim();
    const freq = Number(freqText);

    if (!word || !/^\d+$/.test(freqText) || !Number.isSafeInteger(freq) || freq < 0) {
      invalidRows++;
      continue;
    }

    validRows++;
    const current = byWord.get(word);
    if (!current) {
      byWord.set(word, {
        word,
        freq,
        variants: 1,
        pinyins: rawPinyin ? new Set([rawPinyin]) : new Set(),
      });
      continue;
    }

    current.freq = Math.max(current.freq, freq);
    current.variants++;
    if (rawPinyin) current.pinyins.add(rawPinyin);
  }

  const entries = [...byWord.values()]
    .map((entry) => ({
      word: entry.word,
      freq: entry.freq,
      variants: entry.variants,
      ...(entry.pinyins.size ? { pinyins: [...entry.pinyins] } : {}),
    }))
    .sort((a, b) => b.freq - a.freq || a.word.localeCompare(b.word, 'zh-CN'));

  const duplicateRows = validRows - entries.length;
  const saturatedFrequencyEntries = entries.filter((entry) => entry.freq === 65535).length;
  const zeroFrequencyEntries = entries.filter((entry) => entry.freq === 0).length;
  const warnings = [];
  if (duplicateRows) warnings.push(`检测到 ${duplicateRows} 条重复记录，已按同词最大频次合并。`);
  if (invalidRows) warnings.push(`忽略 ${invalidRows} 条格式或频次无效的记录。`);
  if (saturatedFrequencyEntries) warnings.push(`${saturatedFrequencyEntries} 个词频达到 65535，可能存在格式上限。`);
  if (entries.length < (options.minimumEntries || 30)) warnings.push('可用词条较少，只适合生成信息不足型报告。');

  return {
    entries,
    quality: {
      rawRows: rawLines.length - blankRows,
      validRows,
      uniqueEntries: entries.length,
      duplicateRows,
      invalidRows,
      saturatedFrequencyEntries,
      zeroFrequencyEntries,
      reliableEntries: entries.filter((entry) => entry.freq >= 2).length,
      warnings,
    },
  };
}

function loadCorpus(inputPath, options = {}) {
  const corpus = parseCorpusText(fs.readFileSync(inputPath, 'utf8'), options);
  return { ...corpus, sourcePath: inputPath };
}

function toWordMap(corpusOrEntries) {
  const entries = Array.isArray(corpusOrEntries) ? corpusOrEntries : corpusOrEntries.entries;
  return new Map(entries.map((entry) => [entry.word, entry]));
}

module.exports = { parseCorpusText, loadCorpus, toWordMap };
