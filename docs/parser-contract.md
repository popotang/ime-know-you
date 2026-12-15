# Personal dictionary import · 个人词库导入

Run the importer once in a fresh private working directory. Pass the same normalized file to every scanner and to `--word-source`. The command uses only Python's standard library. On Windows, `py -3` can replace `python3`. The binders use `python` on Windows and `python3` elsewhere. If necessary, set `IME_PYTHON` to the path of the Python 3 interpreter for Node's HTML/SVG binders.

在独立的私密目录运行一次导入。后续扫描和报告回查始终使用同一份输出，不要删除文件头、改写次数或拼接词库。脚本路径相对于技能安装目录。

```bash
python3 scripts/parsers/import_dictionary.py "<input>" "parsed.txt"
node scripts/build_evidence_bundle.js parsed.txt --output evidence_bundle.json
```

## Inputs · 输入

[import_dictionary.py](../scripts/parsers/import_dictionary.py) dispatches by content. The file extension alone cannot distinguish Baidu from Sogou, or QQ from a word list. Export paths and screenshots are in the [English](../README.md#1-export-your-personal-dictionary) and [Chinese](../README.zh-CN.md#1-导出个人词库) guides.

| Source | Accepted layout | Mode |
| --- | --- | --- |
| Sogou 搜狗 | `SGPU` binary, delegated to the [standalone converter](../scripts/parsers/sogou_bin_parser.py). Legacy `SGSG` is unsupported. | frequency |
| QQ 拼音 | Personal text, UTF-16LE or UTF-8, `pinyin word frequency`. Ignore pronunciation variants after the comma. | frequency |
| Microsoft 微软拼音 | `ChsPinyinUDL.dat` self-learning export with header `55 aa 88 81 02 00 60 00 55 aa 55 aa` and 60-byte records at `0x2400`. Excludes custom phrases. | presence |
| Baidu 百度拼音 | [Desktop backup](../scripts/parsers/baidu_bak_parser.py) with encoded `cnword`, `enword`, `sysusrword` sections. Only personal Chinese entries are imported. | presence |
| TSV 通用词频表 | UTF-8, tab-separated word, nonnegative integer frequency and optional pinyin. | frequency |

Microsoft records do not provide a verified usage count. The numeric rank in Baidu backups has not been established as a usage count either. Do not use either as a proxy for frequency. Mobile backups, downloaded vocabulary packs, personal phrase shortcuts and arbitrary binary files are outside this contract.

微软的自学习词汇不等同于用户自定义短语。百度备份中的数值未确认是使用次数。两者都只分析收录词条。不要将分类词库、手机备份或任意改名的二进制文件用作个人数据。

## Output · 输出

The optional second positional argument defaults to `<stem>.txt` or `<stem>.normalized.txt` for a text input. Use a **new** destination. Exit code zero means success. Stdout contains one JSON summary with `source`, `mode`, `accepted` and `skipped`. Bad records are skipped and counted. Unknown versions, unsupported layouts, empty results and structural failures exit nonzero with a diagnostic on stderr. Never log individual words or overwrite the input.

输出是 UTF-8、LF 换行的文本。成功摘要只包含来源、模式、有效行数和跳过行数。有效行数在去重前统计。文件级错误时停止，不复用旧输出。

- **frequency** — `word<TAB>frequency[<TAB>pinyin]`. A real zero is preserved. Duplicates keep the maximum count. Unmarked legacy TSV files still work.
- **presence** — first line `#ime-know-you/v1<TAB>microsoft<TAB>presence` or `#ime-know-you/v1<TAB>baidu<TAB>presence`. Each following line is `word<TAB>-[<TAB>pinyin]`. The dash maps to JSON `null`. Mixed modes are invalid.

[corpus.js](../scripts/lib/corpus.js) sets `dataQuality.frequencyMode`. For presence data, each distinct semantic keyword match contributes its keyword weight once. Topic coverage counts matched search terms. There are no frequency cutoffs, mention bands, ranked public words, frequency totals or frequency-based SVG placeholders. Plain words are checked against the source. See the [report contract](report-contract.md).

新增解析器只使用标准库。为新格式添加可验证的内容特征、错误样本、合成数据端到端测试，并检查 `npm pack --dry-run` 包含所有需要的文件。禁止提交用户词库。

## Format references and compatibility checks · 格式资料与验证范围

The layout references below are external. The automated tests use synthetic records generated in memory. Public test exports were also checked separately, without adding them to this repository.

- [QQ text layout](https://github.com/nopdan/rose/issues/16) and [QQ user dictionary help](https://skin.qq.pinyin.cn/help/pinyin05.html).
- [Microsoft record layout](https://github.com/studyzy/imewlconverter/blob/dea5ada69bda7fad958e722ccf3f9c24ebb486eb/src/ImeWlConverter.Formats/Win10MsSelfStudy/Win10MsPinyinSelfStudyImporter.cs) and [UDL example](https://github.com/nopdan/rose/tree/a02adcdd39a08ad417f9fa1bb6343f9e77d9d9ee/format/mspy_udl).
- [Baidu backup encoding](https://github.com/nopdan/rose/tree/a02adcdd39a08ad417f9fa1bb6343f9e77d9d9ee/format/baidu_bak) and [section layout](https://github.com/studyzy/imewlconverter/tree/dea5ada69bda7fad958e722ccf3f9c24ebb486eb/src/ImeWlConverter.Formats/BaiduPinyinBackup).
- [imewlconverter test exports](https://github.com/studyzy/imewlconverter/tree/dea5ada69bda7fad958e722ccf3f9c24ebb486eb/src/ImeWlConverterCoreTest/Test) and [rose test exports](https://github.com/nopdan/rose/tree/a02adcdd39a08ad417f9fa1bb6343f9e77d9d9ee/testdata). Tested layouts do not guarantee compatibility with every client version.
