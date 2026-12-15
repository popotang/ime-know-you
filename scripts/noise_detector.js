#!/usr/bin/env node
/**
 * 词库噪音检测器
 * 输入: tab分隔的txt文件 (词\t词频\t拼音)
 * 输出: JSON噪音统计报告
 *
 * 检测规则:
 *   1. 超长中文 (>15字)
 *   2. 单字重复3+ (如 "哈哈哈")
 *   3. ABAB式4字 (如 "测试测试")
 *   4. ABCABC式6字 (如 "研究研究研究")
 *   5. 单字异常重复4+ (如 "哈哈哈哈")
 *   6. 纯标点/数字/乱码
 *   7. freq=1的低价值词条
 *
 * Usage: node noise_detector.js <input.txt> [--output report.json]
 */

const fs = require('fs');
const { loadCorpus } = require('./lib/corpus.js');

function analyze(inputPath) {
  const corpus = loadCorpus(inputPath);

  const stats = {
    total: corpus.quality.uniqueEntries,
    dataQuality: corpus.quality,
    noise: {
      ultraLong: { count: 0, examples: [] },
      repeat3plus: { count: 0, examples: [] },
      abab: { count: 0, examples: [] },
      abcabc: { count: 0, examples: [] },
      repeat4plus: { count: 0, examples: [] },
      gibberish: { count: 0, examples: [] },
    },
    lowValue: { count: 0, freq1: 0 },
    clean: 0,
  };

  const noisyWords = new Set();
  for (const { word, freq } of corpus.entries) {
    let isNoise = false;

    // Rule 1: 超长中文 >15字
    if (word.length > 15 && /[\u4e00-\u9fff]/.test(word)) {
      stats.noise.ultraLong.count++;
      if (stats.noise.ultraLong.examples.length < 10) {
        stats.noise.ultraLong.examples.push(word);
      }
      isNoise = true;
    }

    // Rule 2: 单字重复3次
    if (/^(.)\1{2,}$/.test(word)) {
      stats.noise.repeat3plus.count++;
      if (stats.noise.repeat3plus.examples.length < 10) {
        stats.noise.repeat3plus.examples.push(word);
      }
      isNoise = true;
    }

    // Rule 3: ABAB式4字
    if (word.length === 4 && word[0] === word[2] && word[1] === word[3] && word[0] !== word[1]) {
      stats.noise.abab.count++;
      if (stats.noise.abab.examples.length < 10) {
        stats.noise.abab.examples.push(word);
      }
      isNoise = true;
    }

    // Rule 4: ABCABC式6字
    if (word.length === 6 && word[0] === word[3] && word[1] === word[4] && word[2] === word[5]) {
      stats.noise.abcabc.count++;
      if (stats.noise.abcabc.examples.length < 10) {
        stats.noise.abcabc.examples.push(word);
      }
      isNoise = true;
    }

    // Rule 5: 单字异常重复4+
    if (/(.)\1{3,}/.test(word) && !/^(.)\1{2}$/.test(word)) {
      stats.noise.repeat4plus.count++;
      if (stats.noise.repeat4plus.examples.length < 10) {
        stats.noise.repeat4plus.examples.push(word);
      }
      isNoise = true;
    }

    // Rule 6: 纯标点/乱码 (不含中文/英文/数字的正常组合)
    if (/^[^\u4e00-\u9fff\u3400-\u4dbfa-zA-Z0-9]+$/.test(word) && word.length > 1) {
      stats.noise.gibberish.count++;
      if (stats.noise.gibberish.examples.length < 10) {
        stats.noise.gibberish.examples.push(word);
      }
      isNoise = true;
    }

    // Rule 7: freq=1低价值
    if (freq === 1) {
      stats.lowValue.freq1++;
    }

    if (!isNoise) {
      stats.clean++;
    } else {
      noisyWords.add(word);
    }
  }

  const ruleHitTotal =
    stats.noise.ultraLong.count +
    stats.noise.repeat3plus.count +
    stats.noise.abab.count +
    stats.noise.abcabc.count +
    stats.noise.repeat4plus.count +
    stats.noise.gibberish.count;

  const totalNoise = noisyWords.size;
  stats.lowValue.count = stats.lowValue.freq1;
  stats.summary = {
    totalNoise,
    ruleHitTotal,
    noisePercent: ((totalNoise / stats.total) * 100).toFixed(1) + '%',
    cleanPercent: ((stats.clean / stats.total) * 100).toFixed(1) + '%',
    freq1Percent: ((stats.lowValue.freq1 / stats.total) * 100).toFixed(1) + '%',
  };

  if (corpus.quality.frequencyMode === 'presence') {
    delete stats.lowValue;
    delete stats.summary.freq1Percent;
  }
  return stats;
}

if (require.main === module) {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error('Usage: node noise_detector.js <input.txt> [--output report.json]');
    process.exit(1);
  }
  const result = analyze(inputPath);
  const outputIndex = process.argv.indexOf('--output');
  if (outputIndex >= 0 && process.argv[outputIndex + 1]) {
    fs.writeFileSync(process.argv[outputIndex + 1], JSON.stringify(result, null, 2));
    console.log('Report saved to:', process.argv[outputIndex + 1]);
  }
  console.log(JSON.stringify(result.summary, null, 2));
}

module.exports = { analyze };
