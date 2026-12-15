'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomBytes } = require('node:crypto');
const { spawnSync } = require('node:child_process');

// Only this local behavior is shared between reports. The agent supplies all layout and styling.
function corrections() {
  const key = 'ime-review-' + document.currentScript.dataset.report;
  const updates = new Map();
  try {
    const prior = JSON.parse(localStorage.getItem(key) || '{}');
    for (const [id, value] of Object.entries(prior)) updates.set(id, value);
  } catch { /* Local file storage is optional. */ }

  for (const group of document.querySelectorAll('[data-ime-feedback]')) {
    const id = group.dataset.imeFeedback;
    const controls = group.querySelectorAll('button');
    function paint() {
      for (const button of controls) button.setAttribute('aria-pressed', String(button.textContent === updates.get(id)));
    }
    paint();
    for (const button of controls) button.addEventListener('click', () => {
      updates.set(id, button.textContent);
      paint();
      try { localStorage.setItem(key, JSON.stringify(Object.fromEntries(updates))); } catch { /* Export still works. */ }
    });
  }
  for (const button of document.querySelectorAll('[data-ime-export]')) button.addEventListener('click', () => {
    const payload = { schemaVersion: 1, exportedAt: new Date().toISOString(), feedback: Object.fromEntries(updates) };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    link.download = 'ime-analysis-feedback.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
}

// The preview doubles as a manual copy target on file:// or with clipboard access denied.
function personMessages() {
  for (const row of document.querySelectorAll('[data-ime-person]')) {
    const preview = row.querySelector('textarea');
    const link = row.querySelector('input');
    const status = row.querySelector('[role="status"]');
    const base = preview.defaultValue;
    const update = () => {
      preview.value = base + (link.checked ? '\nhttps://github.com/popotang/ime-know-you' : '');
      status.textContent = '';
    };
    update();
    link.addEventListener('change', update);
    row.querySelector('button').addEventListener('click', async () => {
      const message = preview.value;
      try {
        await navigator.clipboard.writeText(message);
        if (preview.value === message) status.textContent = '已复制，去微信粘贴给对方吧';
      } catch {
        preview.focus();
        preview.select();
        status.textContent = '请手动复制选中的文案，再到微信粘贴';
      }
    });
  }
}

function renderPrivateReport(data, designPath) {
  const draft = fs.readFileSync(designPath, 'utf8');
  const result = spawnSync(process.env.IME_PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-X', 'utf8', path.join(__dirname, 'bind_report.py')], {
    input: JSON.stringify({ data, draft }), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw new Error('报告设计需要 Python 3：' + result.error.message);
  if (result.status !== 0) throw new Error('报告设计校验失败：' + result.stderr.trim());
  const nonce = randomBytes(16).toString('base64');
  const id = createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0, 24);
  const hasPeople = result.stdout.includes('<li data-ime-person>');
  const messages = hasPeople ? '(' + personMessages.toString() + ')();' : '';
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>输入法词库 · 私密自查</title>
<style>[data-ime-feedback] button[aria-pressed="true"]{outline:2px solid currentColor}
[data-ime-people] ul{list-style:none;margin:0;padding:0}
[data-ime-person]{padding:.85em 0;border-top:1px solid currentColor;overflow-wrap:anywhere}
[data-ime-person] small{margin-inline-start:.6em}
[data-ime-person] summary,[data-ime-person] button,[data-ime-person] label{cursor:pointer}
[data-ime-person] summary{padding:.4em 0;text-decoration:underline;text-underline-offset:.2em}
[data-ime-person] textarea{display:block;box-sizing:border-box;width:100%;font:inherit;padding:.65em;border:1px solid currentColor;border-radius:.6em;background:transparent;color:inherit;resize:vertical}
[data-ime-person] button{font:inherit;padding:.4em .8em;margin:.6em 0;border-radius:.6em}
[data-ime-person] [role=status]{display:block;font-size:.9em}</style>
</head><body>${result.stdout}
<script nonce="${nonce}" data-report="${id}">(${corrections.toString()})();${messages}</script></body></html>\n`;
}

module.exports = { renderPrivateReport };
