# 解析器契约 / Parser Contract

输入法词库解析器把厂商导出的私有格式转换成下游流水线消费的通用文本。
新增一个输入法的支持 = 在 `scripts/parsers/` 下新增一个解析器，满足本契约即可，无需改动任何扫描器。

IME dictionary parsers convert vendor-specific export formats into the generic text
consumed by the analysis pipeline. Supporting a new IME means adding one parser under
`scripts/parsers/` that satisfies this contract — no scanner changes required.

## 输入 / Input

- 位置参数：`<input> [output]`。省略 `output` 时写到与输入同目录的 `<basename>.txt`。
- Positional arguments: `<input> [output]`. When `output` is omitted, write to `<basename>.txt` next to the input.
- 无法识别的格式（magic 不符、版本不支持）必须响亮失败：非零退出码 + 清晰的 stderr 信息。绝不猜测格式、绝不输出“尽力而为”的结果。
- Unrecognized formats (wrong magic, unsupported version) must fail loudly: non-zero exit code plus a clear stderr message. Never guess the format, never emit best-effort output.

## 输出 / Output

UTF-8 编码、LF 换行的文本，每行一个词条：

UTF-8, LF line endings, one entry per line:

```text
词<TAB>词频
词<TAB>词频<TAB>拼音
```

- `词` 非空；`词频` 为 ≥ 0 的整数；`拼音` 可选，音节间用 `'` 连接。
- `word` is non-empty; `freq` is an integer ≥ 0; `pinyin` is optional, syllables joined by `'`.
- 允许重复词（下游 `scripts/lib/corpus.js` 按最大频次合并）。
- Duplicates are allowed (downstream `scripts/lib/corpus.js` merges by max frequency).

## 实现约定 / Implementation Conventions

- 文件命名：`scripts/parsers/<ime>_parser.<ext>`。
- File naming: `scripts/parsers/<ime>_parser.<ext>`.
- 只使用所选语言的标准库，不引入第三方依赖。
- Standard library only — no third-party dependencies.
- 单条词条损坏时跳过并计数，结束时汇总报告；文件级损坏直接失败。
- Skip and count corrupted entries, report a summary at the end; fail on file-level corruption.

## 当前解析器 / Current Parsers

| 输入法 IME | 格式 | 解析器 |
|---|---|---|
| 搜狗 Sogou | `SGPU` `.bin`（新版导出） | `scripts/parsers/sogou_bin_parser.py` |

搜狗旧版 `SGSG` 格式**不受支持**；请先用可靠工具转成文本再走通用文本入口。

The legacy Sogou `SGSG` format is **not supported**; convert it to text with a reliable
tool first and use the generic text input instead.
