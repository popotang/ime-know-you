# IME Know You · 输入法词库自查

[English](README.md) · [分析方法](SKILL.md) · [隐私说明](#隐私与边界) · [参与开发](#参与开发)

**你的输入法记住了哪些工作细节？** 一份个人词库里，可能同时有「架构」「部署」和「团队」「排期」。这些词源自日常编码、项目评审，还是跨团队协作？这个 Skill 帮你找出证据，再由你判断哪种解释更贴近实际。

适用于 Claude Code 和 Codex。主要面向中文工作语境，也能识别英文术语和缩写。脚本在本地解析词库、统计频次、核对证据。AI 根据你的自查目标组织分析，独立设计私密报告和可选的分享卡。每份报告的叙事、图表和视觉风格都可以不同。

## 快速开始

### 1. 安装

准备 Node.js 18+ 和 Python 3。核心分析和 HTML 生成无需安装第三方包。[下载源码](https://github.com/popotang/ime-know-you/archive/refs/heads/main.zip) 并进入解压后的目录，或用 Git 克隆仓库。

```bash
git clone https://github.com/popotang/ime-know-you.git
cd ime-know-you
```

在 macOS 或 Linux 上，选择使用的客户端，执行对应的安装命令。已有同名目录时请先检查原版本。

```bash
# Codex
target="$HOME/.agents/skills/ime-know-you"
# 使用 Claude Code 时，改用下一行
# target="$HOME/.claude/skills/ime-know-you"

mkdir -p "$(dirname "$target")"
mkdir "$target" && cp -R SKILL.md scripts assets config dicts docs references "$target/"
```

也可手动把上面的文件和目录复制到客户端的同名 Skill 目录。重新开启会话后使用。需要本地生成 PNG 时，可在安装目录运行 `npm install --no-save --no-package-lock sharp@0.33.5`，或使用 Chrome/Chromium 渲染。

### 2. 准备输入

在源码目录以外新建一个私密工作目录，只放本次要分析的文件。支持以下两种格式。

| 来源 | 要求 |
|---|---|
| 搜狗输入法个人词库 | 在词库设置中导出 `.bin`。只支持文件头为 `SGPU` 的版本。旧版 `SGSG` 请先转换为文本 |
| 其他输入法或自有词表 | UTF-8 文本，每行依次为词、非负整数词频和可选拼音，字段用 Tab 分隔 |

同一词条重复出现时保留最大频次。词频反映输入法保存的记录，不能直接换算成实际敲击次数、时间投入或工作占比。

### 3. 开始自查

在私密工作目录中打开客户端，把文件名和目标换成自己的。

```text
使用 ime-know-you 分析 ./words.bin，输出到 ./output/。
我想知道，词库里有哪些技术工作和团队协作同时出现的迹象？
先说明数据质量和可能的岗位，等我确认后再继续。
生成私密自查报告和一张脱敏分享卡，保留可编辑的设计稿。
```

Agent 会请你确认行业、岗位和自查目标。你可以否定所有候选。只想自查时，直接说明「只生成私密报告」。只想重新设计分享卡时，指定已有的分析记录和词库即可。

## 如何阅读结果

| 文件 | 用途 |
|---|---|
| `report.html` | 本人离线阅读。逐条查看证据、反证、其他解释和局限，标记「像我 / 部分像 / 不像」并导出校正 |
| `share.html`、`share.png` | 由公开素材独立创作的分享页和 900×1200 海报。发布前核对文字、数据和身份线索 |
| `report-design.html`、`design.svg` | 本次创作的工作稿，含数据引用。修改后可再次生成成品 |
| `data.json`、`evidence_bundle.json`、`share-brief.json` | 分析记录、证据包和分享素材。按私密工作文件保存 |

私密报告不规定章节或图表。AI 可以围绕一个问题展开，也可以对照几种不同解释。分享卡则从允许公开的材料里挑选一个发现，独立决定标题和构图。生成脚本不调用模型，直接运行脚本不会自动得到设计稿。

## 隐私与边界

- 只分析本人或已获授权的词库。原始词库交给本地脚本，Agent 读取的证据包仍可能含人名、项目名和词频。使用云端模型时，先确认相应服务和组织的数据处理政策。
- 分享素材使用公开词白名单，过滤已知人物和敏感词。未知专名仍可能漏检。不要公开私密报告、设计稿、原始文件、校正记录或完整输出目录。折叠内容没有加密。
- 校正保存在浏览器允许的本地存储中。需要长期保留时请导出。分析无法确定人格、能力、真实岗位、人际关系或知识缺口，请勿用于招聘、绩效、医疗或信用决策。
- 提交问题时请提供最小合成数据。报错信息可能包含原词和路径，请先脱敏。

## 参与开发

```bash
npm run verify                     # 语法检查和完整测试
npm run smoke                      # 私密报告及分享卡流程测试
npm pack --dry-run --ignore-scripts # 检查源码分发清单
```

测试使用临时合成数据，无需个人词库、模型账号或浏览器。修改解析器请参考[输入格式契约](docs/parser-contract.md)，扩展行业词典请看[词典维护说明](dicts/README.md)。

- [分析流程与命令](SKILL.md) · [数据和设计接口](docs/report-contract.md)
- [私密报告质量要求](references/private-report.md) · [分享选题](references/insight-methodology.md) · [创意方向](references/creative-direction.md) · [分享卡验收](references/design-principles.md)
- [品牌配置](config/share-brand.json)默认关闭。将配置复制到工作目录，按需指定品牌、文章地址和二维码。图片路径相对配置文件解析。

## 许可与致谢

采用 [MIT 许可证](LICENSE)。搜狗 SGPU 解析逻辑和拼音索引表参考了 [imewlconverter](https://github.com/studyzy/imewlconverter) 的 SougouBinParser。
