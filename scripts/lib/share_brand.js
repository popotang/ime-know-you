'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_CONFIG = path.resolve(__dirname, '../../config/share-brand.json');
const IMAGE_TYPES = new Map([
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
]);

function publicText(value, field, required = false) {
  if (value == null) value = '';
  if (typeof value !== 'string') throw new Error('品牌配置 ' + field + ' 必须是字符串');
  const text = value.trim();
  if (required && !text) throw new Error('品牌配置缺少 ' + field);
  return text;
}

function validateHttpUrl(value) {
  const text = publicText(value, 'articleUrl');
  if (!text) return '';
  let parsed;
  try {
    parsed = new URL(text);
  } catch {
    throw new Error('品牌配置 articleUrl 必须是有效的 HTTP/HTTPS 地址');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('品牌配置 articleUrl 只允许 HTTP/HTTPS 地址');
  }
  return text;
}

function embedRasterImage(configPath, imagePath) {
  const relativePath = publicText(imagePath, 'qrImage');
  if (!relativePath) return '';
  const extension = path.extname(relativePath).toLowerCase();
  const mime = IMAGE_TYPES.get(extension);
  if (!mime) throw new Error('二维码图片只支持 PNG、JPEG 或 WebP');
  const resolved = path.resolve(path.dirname(configPath), relativePath);
  let bytes;
  try {
    bytes = fs.readFileSync(resolved);
  } catch {
    throw new Error('无法读取二维码图片：' + relativePath);
  }
  if (!bytes.length) throw new Error('无法读取二维码图片：' + relativePath);
  return 'data:' + mime + ';base64,' + bytes.toString('base64');
}

function loadShareBrand(configPath) {
  const resolved = configPath ? path.resolve(configPath) : DEFAULT_CONFIG;
  if (!fs.existsSync(resolved)) throw new Error('品牌配置不存在：' + (configPath || resolved));
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(resolved, 'utf8'));
  } catch {
    throw new Error('品牌配置 JSON 无效：' + (configPath || resolved));
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('品牌配置顶层必须是对象');
  }
  if (raw.enabled === false) return { enabled: false };
  if (raw.enabled != null && raw.enabled !== true) throw new Error('品牌配置 enabled 必须是布尔值');
  if (raw.showQrPlaceholder != null && typeof raw.showQrPlaceholder !== 'boolean') {
    throw new Error('品牌配置 showQrPlaceholder 必须是布尔值');
  }
  const companyName = publicText(raw.companyName, 'companyName');
  const brandName = publicText(raw.brandName, 'brandName');
  if (!companyName && !brandName) throw new Error('品牌配置至少需要 companyName 或 brandName');

  return {
    enabled: true,
    companyName,
    brandName,
    articleUrl: validateHttpUrl(raw.articleUrl),
    qrDataUrl: embedRasterImage(resolved, raw.qrImage),
    cta: publicText(raw.cta, 'cta', true),
    showQrPlaceholder: raw.showQrPlaceholder === true,
  };
}

module.exports = {
  DEFAULT_CONFIG,
  IMAGE_TYPES,
  validateHttpUrl,
  embedRasterImage,
  loadShareBrand,
};
