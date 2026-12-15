# 词典维护规范 / Dictionary Maintenance Guide

本目录存放扫描器使用的语言词典，按 locale 分目录（当前只有 `zh-CN`）。

This directory holds the language dictionaries used by the scanners, organized per locale (currently only `zh-CN`).

## 文件 / Files

| 文件 | 消费者 | 内容 |
|---|---|---|
| `signal-industries.json` | `scripts/signal_scanner.js` | 14 个行业轴关键词 |
| `signal-functions.json` | `scripts/signal_scanner.js` | 13 个职能轴关键词 |
| `english-categories.json` | `scripts/english_scanner.js` | 11 类英文/缩写术语 |
| `name-detector.json` | `scripts/name_detector.js` | 中文姓氏表、排除表、称呼后缀规则 |
| `top-word-stoplist.json` | `scripts/build_evidence_bundle.js` | 高频通用词停用表 |

## 编辑规则 / Editing Rules

- 关键词可以是字符串（默认权重 1），也可以是 `{ "kw": "...", "w": 2.5 }` 加权对象；高判别力词（换行业就不会出现的词）才加权。
- Keywords are plain strings (weight 1) or `{ "kw": "...", "w": 2.5 }` objects; only highly discriminative terms deserve a weight.
- 关键词默认精确匹配；只有显式声明 `"mode": "contains"` 时才允许“词库词包含关键词”的单向包含匹配。
- Keywords match exactly by default; only an explicit `"mode": "contains"` enables one-way corpus-contains-keyword matching.
- 同一行业/职能轴内不要重复收词；高频通用词的跨轴归属需人工去重（例如“架构”仅归技术、“需求”仅归产品、“OKR”仅归管理），以保证信号干净。
- Do not duplicate keywords within an axis; cross-axis ownership of high-frequency generic words is curated by hand to keep signals clean.
- `name-detector.json` 的规则是中文专用的；未来支持其他语言时新增 locale 目录并配套检测器变体，不要在现有文件里混入非中文规则。
- The name-detector rules are Chinese-specific; a future locale means a new directory plus a detector variant — do not mix non-Chinese rules into these files.
- 改动词典时，请用合成词条覆盖命中、误判和大小写变体。不要提交真实词库或报告。
- Use synthetic terms to test matches, false positives and case variants. Keep personal dictionaries and reports out of commits.
