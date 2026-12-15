#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

function findChrome(candidates = CHROME_CANDIDATES) {
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

function buildChromeArgs(input, output) {
  return [
    '--headless=new',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--window-size=900,1200',
    `--screenshot=${output}`,
    pathToFileURL(input).href,
  ];
}

function renderShareImage(htmlPath, outputPath, options = {}) {
  const input = path.resolve(htmlPath);
  const output = path.resolve(outputPath);
  const chrome = options.chromePath || findChrome();
  if (!fs.existsSync(input)) throw new Error(`分享页面不存在：${input}`);
  if (!chrome) throw new Error('未找到 Chrome/Chromium。可通过 CHROME_PATH 指定浏览器路径。');

  fs.mkdirSync(path.dirname(output), { recursive: true });
  const result = spawnSync(chrome, buildChromeArgs(input, output), { encoding: 'utf8' });

  if (result.error) throw result.error;
  if (result.status !== 0 || !fs.existsSync(output) || fs.statSync(output).size === 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    throw new Error(`分享图生成失败${detail ? `：${detail}` : ''}`);
  }
  return output;
}

// Optional rasterization for the single inline SVG produced by renderDesign.
async function renderSvgImage(htmlPath, outputPath) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const svg = html.match(/<svg\b[^>]*>[\s\S]*?<\/svg>/g);
  if (svg?.length !== 1) throw new Error('--sharp 仅支持单幅 SVG 创作卡');
  let sharp;
  try {
    sharp = require('sharp');
  } catch (error) {
    throw new Error('请先安装可选的 sharp 模块或使用 Chrome 渲染：' + error.message);
  }
  fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
  await sharp(Buffer.from(svg[0])).resize(900, 1200).png().toFile(outputPath);
  return path.resolve(outputPath);
}

if (require.main === module) {
  const [htmlPath, outputPath] = process.argv.slice(2);
  if (!htmlPath || !outputPath) {
    console.error('Usage: node scripts/render_share_image.js <share.html> <share.png> [--sharp]');
    process.exit(1);
  }
  const render = process.argv.includes('--sharp') ? renderSvgImage : renderShareImage;
  Promise.resolve().then(() => render(htmlPath, outputPath))
    .then(file => console.log(`Share image: ${file}`))
    .catch(error => {
      console.error(error.message);
      process.exitCode = 1;
    });
}

module.exports = { findChrome, buildChromeArgs, renderShareImage, renderSvgImage };
