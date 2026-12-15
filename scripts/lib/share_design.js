'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

// Keep QR bytes, paths, raw evidence and the private report out of the creative brief.
function buildBrief(share) {
  const { headline, roleLabel, insights, publicWords, publicTitle, collection, activeDomains,
    professionalWordCount, signals, brand } = share;
  return {
    frequencyMode: share.frequencyMode,
    headline, roleLabel, insights, publicTitle, publicWords,
    entries: collection.entries, activeDomains, professionalWordCount, signals,
    brand: brand.enabled ? {
      name: [brand.companyName, brand.brandName].filter(Boolean).join(' · '),
      cta: brand.cta, hasQr: Boolean(brand.qrDataUrl), placeholder: brand.showQrPlaceholder,
    } : null,
  };
}

function renderDesign(designPath, brief, brand, sensitive) {
  const result = spawnSync(process.env.IME_PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-X', 'utf8', path.join(__dirname, 'bind_svg.py')], {
    input: JSON.stringify({
      svg: fs.readFileSync(designPath, 'utf8'), brief, sensitive: [...sensitive], qr: brand.qrDataUrl,
    }),
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw new Error('SVG 需要 Python 3：' + result.error.message);
  if (result.status !== 0) throw new Error('SVG 校验失败：' + result.stderr.trim());

  const svg = result.stdout.trim();
  const link = brand.articleUrl?.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const card = link ? `<a href="${link}" rel="noopener noreferrer">${svg}</a>` : svg;
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'">
<title>我的输入法词库</title>
<style>body{margin:0;background:#eee}main{max-width:900px;margin:auto}svg{display:block;width:100%;height:auto}</style>
</head><body><main>${card}</main></body></html>\n`;
}

module.exports = { buildBrief, renderDesign };
