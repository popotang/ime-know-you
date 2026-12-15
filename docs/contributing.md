# Contributing to IME Know You · 参与开发

For everyday use, follow the [skill installation guide](../README.md#install). To change the skill or its scripts, clone the repository and run the checks with Node.js 18+ and Python 3.

日常使用请看[安装说明](../README.zh-CN.md#安装)。要修改 Skill 或脚本，请准备 Node.js 18+ 和 Python 3，在源码目录运行检查。

```bash
git clone https://github.com/popotang/ime-know-you.git
cd ime-know-you
npm run verify
```

| Command | Purpose | 用途 |
|---|---|---|
| `npm run verify` | Syntax checks and full test suite | 语法检查和完整测试 |
| `npm run smoke` | Private report and share card workflows | 私密报告与分享卡流程测试 |
| `npm pack --dry-run --ignore-scripts` | Preview distribution files | 查看源码分发清单 |

Tests use synthetic data and need no model account or browser. Use synthetic inputs in issues and tests. Remove personal words and file paths from error messages before posting.

测试使用合成数据，无需模型账号或浏览器。提交问题和测试时请使用合成数据，先从错误信息中移除私人词条及路径。

## Guides · 开发资料

- [Agent workflow · 分析流程](../SKILL.md)
- [Parser contract · 解析器契约](parser-contract.md) · [Dictionary guide · 词典维护](../dicts/README.md)
- [Data and design contract · 数据与设计接口](report-contract.md) · [Private review criteria · 私密报告验收](../references/private-report.md)
- [Choosing a finding · 分享选题](../references/insight-methodology.md) · [Art direction · 创意方向](../references/creative-direction.md) · [Poster checks · 分享卡验收](../references/design-principles.md)

## Optional branding · 可选品牌配置

Brand settings grant no commercial rights. See [license terms](../README.md#license).

品牌配置不授予商用权限。请参阅[使用许可](../README.zh-CN.md#使用许可)。

Copy the [brand configuration](../config/share-brand.json) to your working directory. Set `enabled` to true, provide a company or brand name and a call to action, then pass the copy via `--brand-config` when generating both the brief and the poster. QR image paths resolve relative to the configuration file.

将[品牌配置](../config/share-brand.json)复制到工作目录，设置 `enabled` 为 true，填写公司或品牌名和引导语。生成创作素材和分享卡时均通过 `--brand-config` 指向同一份配置。二维码图片路径相对配置文件解析。
