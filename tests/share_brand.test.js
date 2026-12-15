'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadShareBrand } = require('../scripts/lib/share_brand.js');

function tempConfig(overrides = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ime-brand-'));
  const configPath = path.join(dir, 'brand.json');
  fs.writeFileSync(configPath, JSON.stringify({
    enabled: true,
    companyName: '测试公司',
    brandName: 'Test Brand',
    articleUrl: '',
    qrImage: '',
    cta: '生成我的战报',
    showQrPlaceholder: true,
    ...overrides,
  }));
  return { dir, configPath };
}

test('default config disables the share brand', () => {
  assert.deepEqual(loadShareBrand(), { enabled: false });
});

test('disabled brand removes all public brand fields', () => {
  const { configPath } = tempConfig({ enabled: false, articleUrl: 'javascript:alert(1)' });
  assert.deepEqual(loadShareBrand(configPath), { enabled: false });
});

test('embeds a supported QR image and never exposes its local path', () => {
  const { dir, configPath } = tempConfig({ articleUrl: 'https://example.com/article', qrImage: 'article.png' });
  fs.writeFileSync(path.join(dir, 'article.png'), Buffer.from([1, 2, 3]));
  const brand = loadShareBrand(configPath);
  assert.equal(brand.articleUrl, 'https://example.com/article');
  assert.equal(brand.qrDataUrl, 'data:image/png;base64,AQID');
  assert.equal(JSON.stringify(brand).includes(dir), false);
});

test('supports JPEG and WebP QR image MIME types', () => {
  for (const [fileName, mime] of [['qr.jpg', 'image/jpeg'], ['qr.jpeg', 'image/jpeg'], ['qr.webp', 'image/webp']]) {
    const { dir, configPath } = tempConfig({ qrImage: fileName });
    fs.writeFileSync(path.join(dir, fileName), Buffer.from([4, 5, 6]));
    assert.equal(loadShareBrand(configPath).qrDataUrl.startsWith('data:' + mime + ';base64,'), true);
  }
});

test('rejects unsafe URLs, unsupported images and missing files', () => {
  assert.throws(() => loadShareBrand(tempConfig({ articleUrl: 'javascript:alert(1)' }).configPath), /HTTP\/HTTPS/);
  const unsupported = tempConfig({ qrImage: 'qr.svg' });
  fs.writeFileSync(path.join(unsupported.dir, 'qr.svg'), '<svg/>');
  assert.throws(() => loadShareBrand(unsupported.configPath), /PNG、JPEG 或 WebP/);
  assert.throws(() => loadShareBrand(tempConfig({ qrImage: 'missing.png' }).configPath), /无法读取二维码图片/);
});

test('rejects missing and malformed explicit config files', () => {
  assert.throws(() => loadShareBrand('/definitely/missing/brand.json'), /品牌配置不存在/);
  const { configPath } = tempConfig();
  fs.writeFileSync(configPath, '{bad');
  assert.throws(() => loadShareBrand(configPath), /品牌配置 JSON 无效/);
});
