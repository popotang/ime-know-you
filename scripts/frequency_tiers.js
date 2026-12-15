#!/usr/bin/env node
/**
 * 词频分级提取器
 * 将词库按词频分成: 高频(freq>=100) / 次高频(21-99) / 低频(2-20) / 仅一次(freq=1)
 *
 * Usage: node frequency_tiers.js <input.txt> [--output-dir ./output]
 */

const fs = require('fs');
const path = require('path');
const { loadCorpus } = require('./lib/corpus.js');

function extract(inputPath, outputDir) {
  const corpus = loadCorpus(inputPath);

  if (corpus.quality.frequencyMode === 'presence') {
    return {
      stats: { total: corpus.quality.uniqueEntries, dataQuality: corpus.quality, available: false },
      tiers: null,
    };
  }
  const tiers = {
    high: [],    // freq >= 100
    mid: [],     // freq 21-99
    low: [],     // freq 2-20
    once: [],    // freq === 1
  };

  let maxFreq = 0;

  for (const { word, freq } of corpus.entries) {

    if (freq > maxFreq) maxFreq = freq;

    if (freq >= 100) {
      tiers.high.push({ word, freq });
    } else if (freq >= 21) {
      tiers.mid.push({ word, freq });
    } else if (freq >= 2) {
      tiers.low.push({ word, freq });
    } else {
      tiers.once.push({ word, freq });
    }
  }

  // Sort each tier by freq descending
  for (const key of Object.keys(tiers)) {
    tiers[key].sort((a, b) => b.freq - a.freq);
  }

  const stats = {
    total: corpus.quality.uniqueEntries,
    dataQuality: corpus.quality,
    maxFreq,
    tiers: {
      high: { count: tiers.high.length, label: '高频 (freq≥100)' },
      mid: { count: tiers.mid.length, label: '次高频 (freq 21-99)' },
      low: { count: tiers.low.length, label: '低频 (freq 2-20)' },
      once: { count: tiers.once.length, label: '仅一次 (freq=1)' },
    },
  };

  // Write output files
  if (outputDir) {
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

    const baseName = path.basename(inputPath, path.extname(inputPath));

    // High frequency
    let content = tiers.high.map(e => `${e.word}\t${e.freq}`).join('\n');
    fs.writeFileSync(path.join(outputDir, `${baseName}_高频词(freq≥100).txt`), content);

    // Mid frequency
    content = tiers.mid.map(e => `${e.word}\t${e.freq}`).join('\n');
    fs.writeFileSync(path.join(outputDir, `${baseName}_次高频词(freq21-99).txt`), content);
  }

  return { stats, tiers };
}

if (require.main === module) {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error('Usage: node frequency_tiers.js <input.txt> [--output-dir ./output]');
    process.exit(1);
  }
  const outputIndex = process.argv.indexOf('--output-dir');
  const outputDir = outputIndex >= 0 ? process.argv[outputIndex + 1] : null;
  const { stats } = extract(inputPath, outputDir);
  console.log(JSON.stringify(stats, null, 2));
}

module.exports = { extract };
