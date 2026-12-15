'use strict';

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatNumber(value) {
  return new Intl.NumberFormat('zh-CN').format(Number(value) || 0);
}

function archiveId(collection) {
  return 'IME-' + String(collection.entries).padStart(6, '0');
}

function renderFacts(data) {
  const facts = [
    { value: formatNumber(data.activeDomains), label: '点亮工作领域', detail: '有证据的职能语言' },
    { value: formatNumber(data.professionalWordCount), label: '入榜专业词', detail: '跨职能语义去重' },
  ];
  if (data.representativeWord) {
    facts.push({
      value: data.representativeWord.word,
      label: '代表性高频词',
      detail: Number.isSafeInteger(data.representativeWord.freq)
        ? formatNumber(data.representativeWord.freq) + ' 次'
        : '已通过公开白名单',
    });
  }
  return facts.map((fact) =>
    '<div class="fact"><strong>' + esc(fact.value) + '</strong><span>' + esc(fact.label) +
    '</span><small>' + esc(fact.detail) + '</small></div>'
  ).join('');
}

function renderSignals(signals) {
  if (!signals || !signals.length) return '';
  const rows = signals.map((signal) =>
    '<div class="signal-row"><span>' + esc(signal.name) + '</span><i><b style="width:' +
    Math.max(0, Math.min(100, signal.strength)) + '%"></b></i><strong>' +
    esc(signal.strength) + '</strong></div>'
  ).join('');
  return '<section class="signals" aria-label="词库内相对工作信号">' +
    '<div class="section-label">词库内相对信号 <em>不是能力评分</em></div>' + rows + '</section>';
}

function renderTopWords(words) {
  const items = (Array.isArray(words) ? words : [])
    .filter((item) => item && String(item.word || '').trim())
    .filter((item) => Number.isSafeInteger(item.freq) && item.freq >= 0)
    .slice(0, 3);
  if (!items.length) return '';
  const columns = items.map((item, index) =>
    '<div class="top-word"><span class="top-word-rank">' + String(index + 1).padStart(2, '0') +
    '</span><div><strong>' + esc(item.word) + '</strong><small>' +
    formatNumber(item.freq) + ' 次</small></div></div>'
  ).join('');
  return '<section class="top-words" aria-label="我最常说的三个词">' +
    '<div class="top-words-label">我最常说的三个词 <em>TOP ' + items.length + '</em></div>' +
    '<div class="top-word-grid" style="--top-count:' + items.length + '">' + columns + '</div></section>';
}

function link(content, brand, className) {
  if (!brand.articleUrl) return '<div class="' + className + '">' + content + '</div>';
  return '<a class="' + className + '" href="' + esc(brand.articleUrl) +
    '" target="_blank" rel="noopener noreferrer">' + content + '</a>';
}

function renderBrand(brand) {
  if (!brand || brand.enabled !== true) {
    return '<footer class="plain-footer"><span>数字来自个人词库，不是能力、人格或心理测评</span><b>IME · MIRROR</b></footer>';
  }
  const brandLabel = [brand.companyName, brand.brandName].filter(Boolean).join(' · ');
  let qr = '';
  if (brand.qrDataUrl) {
    qr = link('<img src="' + esc(brand.qrDataUrl) + '" alt="公众号文章二维码">', brand, 'qr');
  } else if (brand.showQrPlaceholder) {
    qr = link('<span>公众号文章二维码<br>占位</span>', brand, 'qr placeholder');
  }
  return '<footer class="brand-footer' + (qr ? '' : ' no-qr') + '">' +
    '<div class="brand-copy"><b>' + esc(brandLabel) + '</b>' +
    '<span>数字来自个人词库，不是能力、人格或心理测评</span>' +
    (brand.cta ? link(esc(brand.cta) + ' →', brand, 'brand-cta') : '') +
    '</div>' + qr + '</footer>';
}

function renderShareReport(data) {
  const words = (data.words || []).slice(0, 8)
    .map((word) => '<li>#' + esc(word) + '</li>').join('');
  const title = data.publicTitle
    ? '<div class="title-block"><h2>' + esc(data.publicTitle) + '</h2></div>'
    : '';
  const CSS = [
    ':root{--acid:#efff55;--ink:#121412;--paper:#f8f7ef;--muted:rgba(18,20,18,.62)}',
    '*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#c9c9c1;color:var(--ink);font-family:"PingFang SC","Noto Sans SC",sans-serif}',
    '.page{width:min(100%,900px);min-height:1200px;margin:0 auto;padding:58px 62px 44px;background:var(--acid);position:relative;overflow:hidden}',
    '.page:before{content:"";position:absolute;width:470px;height:470px;border:62px solid rgba(255,255,255,.38);border-radius:50%;right:-280px;top:190px}',
    '.page>*{position:relative;z-index:1}.kicker{font-size:13px;font-weight:900;letter-spacing:.16em;border-bottom:6px solid var(--ink);padding-bottom:15px}',
    '.role{display:inline-block;margin-top:22px;padding:7px 11px;background:var(--ink);color:var(--acid);font-size:12px;font-weight:800}',
    'h1{font-size:52px;line-height:1.02;letter-spacing:-.055em;margin:22px 0 8px;max-width:680px}',
    '.collection{display:flex;align-items:baseline;gap:12px}.collection strong{font-family:Georgia,serif;font-size:92px;line-height:.92;letter-spacing:-.07em}.collection span{font-size:13px;font-weight:800}',
    '.title-block{display:flex;align-items:flex-end;margin:22px 0 20px}.title-block h2{font-size:34px;line-height:1;margin:0;max-width:620px}',
    '.facts{display:grid;grid-template-columns:repeat(3,1fr);border:3px solid var(--ink);background:rgba(255,255,255,.12)}.fact{min-height:112px;padding:17px 15px;border-right:3px solid var(--ink)}.fact:last-child{border-right:0}.fact strong{display:block;font-family:Georgia,"PingFang SC",serif;font-size:31px;line-height:1;overflow-wrap:anywhere}.fact span{display:block;font-size:12px;font-weight:900;margin-top:11px}.fact small{display:block;font-size:9px;color:var(--muted);margin-top:4px}',
    '.signals{margin-top:21px}.section-label{font-size:11px;font-weight:900;margin-bottom:9px}.section-label em{font-style:normal;font-weight:600;color:var(--muted);margin-left:8px}.signal-row{display:grid;grid-template-columns:94px 1fr 34px;gap:10px;align-items:center;margin:8px 0;font-size:11px;font-weight:800}.signal-row i{height:7px;background:rgba(18,20,18,.18)}.signal-row i b{display:block;height:100%;background:var(--ink)}.signal-row strong{font-family:Georgia,serif;text-align:right}',
    '.words{display:flex;gap:7px;flex-wrap:wrap;list-style:none;padding:0;margin:17px 0 0}.words li{padding:5px 8px;border:1px solid rgba(18,20,18,.35);font-size:10px;font-weight:700}',
    '.challenge{font-size:16px;font-weight:900;margin:18px 0 0}.archive-id{margin-top:24px;display:inline-flex;flex-direction:column;border-left:7px solid var(--ink);padding-left:14px}.archive-id span{font-size:9px;font-weight:900;letter-spacing:.14em}.archive-id strong{font-family:Georgia,serif;font-size:31px;line-height:1.05;margin-top:4px}',
    '.top-words{margin-top:20px}.top-words-label{display:flex;justify-content:space-between;align-items:baseline;font-size:11px;font-weight:900;margin-bottom:8px}.top-words-label em{font-family:Georgia,serif;font-size:10px;font-style:normal;letter-spacing:.12em}.top-word-grid{display:grid;grid-template-columns:repeat(var(--top-count),minmax(0,1fr));border:3px solid var(--ink);background:rgba(255,255,255,.12)}.top-word{min-width:0;display:grid;grid-template-columns:34px minmax(0,1fr);gap:8px;align-items:center;padding:10px 12px;border-right:3px solid var(--ink)}.top-word:last-child{border-right:0}.top-word-rank{font-family:Georgia,serif;font-size:27px;font-weight:900;line-height:1}.top-word strong{display:block;font-size:18px;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.top-word small{display:block;font-family:Georgia,"PingFang SC",serif;font-size:10px;font-weight:700;margin-top:5px;color:var(--muted)}',
    '.brand-footer,.plain-footer{position:absolute;left:62px;right:62px;bottom:38px;border-top:3px solid var(--ink);padding-top:13px}.brand-footer{display:grid;grid-template-columns:1fr 84px;gap:18px;align-items:center}.brand-footer.no-qr{grid-template-columns:1fr}.brand-copy>b{display:block;font-size:15px}.brand-copy>span{display:block;font-size:9px;color:var(--muted);margin-top:4px}.brand-cta{display:inline-block;margin-top:7px;color:var(--ink);font-size:10px;font-weight:900;text-decoration:none}.qr{width:84px;height:84px;border:3px solid var(--ink);background:#fff;display:grid;place-items:center;color:var(--ink);text-align:center;text-decoration:none;overflow:hidden}.qr img{display:block;width:100%;height:100%;object-fit:cover}.qr span{font-size:9px;font-weight:900;line-height:1.3}.plain-footer{display:flex;justify-content:space-between;font-size:9px}.plain-footer b{font-family:Georgia,serif}',
    '@media(max-width:640px){.page{min-height:100dvh;padding:38px 26px 175px}.kicker{font-size:10px}h1{font-size:39px}.collection strong{font-size:65px}.title-block h2{font-size:26px}.facts{grid-template-columns:1fr}.fact{min-height:auto;border-right:0;border-bottom:2px solid var(--ink)}.fact:last-child{border-bottom:0}.top-word{grid-template-columns:1fr;gap:4px;padding:9px 7px}.top-word-rank{font-size:19px}.top-word strong{font-size:14px}.top-word small{font-size:9px}.brand-footer,.plain-footer{left:26px;right:26px;bottom:26px}.signal-row{grid-template-columns:76px 1fr 30px}}',
    '@media print{body{background:#fff}.page{width:900px;height:1200px;margin:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}}',
  ].join('\n');

  return '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc(data.publicTitle || data.headline) + ' · 输入法养成报告</title>' +
    '<meta name="description" content="基于输入法词库生成的脱敏语言收藏战报">' +
    '<style>' + CSS + '</style></head><body><main class="page">' +
    '<div class="kicker">MY IME ARCHIVE · 输入法养成报告</div>' +
    (data.roleLabel ? '<div class="role">' + esc(data.roleLabel) + '</div>' : '') +
    '<h1>我的输入法养了</h1>' +
    '<div class="collection"><strong>' + formatNumber(data.collection.entries) +
    '</strong><span>个词</span></div>' + title +
    '<section class="facts" aria-label="公开词库数据战报">' + renderFacts(data) + '</section>' +
    renderSignals(data.signals) +
    (words ? '<ul class="words" aria-label="公开代表词">' + words + '</ul>' : '') +
    '<p class="challenge">你会把输入法养成什么职业角色？</p>' +
    '<div class="archive-id"><span>LANGUAGE ARCHIVE ID · 词库档案号</span><strong>' +
    esc(archiveId(data.collection)) + '</strong></div>' +
    (data.frequencyMode === 'presence'
      ? '<p>仅展示词条覆盖，无可靠词频。</p>'
      : renderTopWords(data.topPublicWords)) +
    renderBrand(data.brand) +
    '</main></body></html>';
}

module.exports = { renderShareReport, renderTopWords };
