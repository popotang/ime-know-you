'use strict';

const fs = require('fs');

function parseCorpusText(text, options = {}) {
  const rawLines = String(text == null ? '' : text).split(/\r?\n/);
  const header = rawLines[0].match(/^#ime-know-you\/v1\t(microsoft|baidu)\tpresence$/);
  if (rawLines[0].startsWith('#ime-know-you/') && !header) throw new Error('未知的词库格式或分析模式');
  const presence = Boolean(header);
  if (presence) rawLines.shift();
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
    if (rawLine.startsWith('#ime-know-you/') || presence !== (freqText === '-')) throw new Error('词频模式不一致，请从原始文件重新导入');
    const freq = presence ? null : Number(freqText);

    if (!word || (!presence && (!/^\d+$/.test(freqText) || !Number.isSafeInteger(freq) || freq < 0))) {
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

    if (!presence) current.freq = Math.max(current.freq, freq);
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
  if (presence) warnings.push('没有可靠词频，仅分析词条覆盖，不推断使用次数或频率。');
  if (duplicateRows && presence) warnings.push(`合并了 ${duplicateRows} 条重复记录。`);
  if (duplicateRows && !presence) warnings.push(`检测到 ${duplicateRows} 条重复记录，已按同词最大频次合并。`);
  if (invalidRows) warnings.push(`忽略 ${invalidRows} 条格式或频次无效的记录。`);
  if (saturatedFrequencyEntries) warnings.push(`${saturatedFrequencyEntries} 个词频达到 65535，可能存在格式上限。`);
  if (entries.length < (options.minimumEntries || 30)) warnings.push('可用词条较少，只适合生成信息不足型报告。');

  return {
    entries,
    quality: {
      frequencyMode: presence ? 'presence' : 'frequency',
      ...(presence ? { sourceFormat: header[1] } : {}),
      rawRows: rawLines.length - blankRows,
      validRows,
      uniqueEntries: entries.length,
      duplicateRows,
      invalidRows,
      ...(!presence && {
        saturatedFrequencyEntries,
        zeroFrequencyEntries,
        reliableEntries: entries.filter((entry) => entry.freq >= 2).length,
      }),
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

function evidenceTag({ word, freq }) {
  return freq == null ? word : `${word}(${freq})`;
}

module.exports = { evidenceTag, parseCorpusText, loadCorpus, toWordMap };
