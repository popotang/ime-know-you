# IME Know You

[简体中文](README.zh-CN.md) · [Install](#install) · [First review](#first-review) · [Privacy](#privacy)

**What does your keyboard remember about your work?**

IME Know You is an Agent Skill that turns your Chinese input method dictionary into a private review of the language you use at work. It looks at recurring words, technical terms and English abbreviations. You can also turn one finding into a poster to share.

Suppose your dictionary includes 架构 (architecture), 部署 (deployment), 排期 (scheduling) and 评审 (review). Did those terms come from writing code or reviewing engineering plans? Ask the skill to show the evidence for each explanation, then decide which fits your experience.

## Install

Run the following command in your terminal and choose your agents when prompted. The `-g` flag makes the skill available across projects.

```bash
npx skills add popotang/ime-know-you -g
```

To install for [all agents that support global installation](https://github.com/vercel-labs/skills/blob/main/docs/agents.md), use this command instead.

```bash
npx skills add popotang/ime-know-you -g -a '*'
```

Start a new session after installation. Your agent needs to support Agent Skills, read and write local files, and run Node.js 18+ and Python 3 scripts. Only PNG export requires Chrome, Chromium or sharp.

## First review

### 1. Export your Sogou IME dictionary

Already have a `.bin` file or a [word frequency list](#supported-dictionaries)? Skip to step 2.

In Sogou IME for macOS, open **搜狗输入法设置 → 我的 → 词库设置** (Settings → My → Dictionary Settings). On the **中文用户词库** (Chinese user dictionary) row, click **导出** (Export), marked by the red arrow.

<img src="docs/images/sogou-export-macos.png" width="536" alt="Sogou IME dictionary settings on macOS. The red arrow points to Export at the right end of the Chinese user dictionary row.">

Save the exported `.bin` file in a private folder. The prompt below uses `my-dictionary.bin` as the file name.

### 2. Ask a question

Open the folder containing your dictionary in your agent. Replace the file name below with yours.

```text
Use ime-know-you to analyze ./my-dictionary.bin.
What signs of engineering work and team coordination show up in my vocabulary?
Start with a private report only.
```

### 3. Give the skill some context

It checks the data quality and suggests up to three possible roles. It then pauses for your industry, role and review goal. Feel free to reject every suggestion.

> I’m a product manager at a software company. Most of the engineering terms come from design reviews. Which words in my dictionary relate to talking with customers?

### 4. Open your report

In `report.html`, you can trace each interpretation back to specific words and frequencies, read counterevidence and consider other explanations. Mark each finding as a match, a partial match or a miss, then export your corrections.

## Try these follow-ups

**Explore another question**

> Which words suggest I follow up on customer requests? Separate the strongest evidence from the terms that are easy to misread.

**Make a share poster**

> Pick one surprising finding and make a playful poster for social media. Leave out names, companies, projects and my job title.

**Change the design without redoing the analysis**

> Keep the findings and numbers. Redesign the poster as a magazine cover around one pair of words. Leave my private report untouched.

Your question guides the narrative and charts in the report. The skill designs the poster separately and produces a share page (`share.html`) and a 900 × 1200 image (`share.png`).

## Supported dictionaries

- **Sogou IME** exports in the newer `SGPU` format are supported. Convert older `SGSG` files to text first.
- **Other input methods** can supply a UTF-8 `.txt` file. Put one word and its non-negative integer frequency on each line, separated by a tab. An optional third column can contain pinyin.

```text
需求评审	128
部署	86
React	42
```

Dictionary frequencies cannot tell you how much time you spent on a task or establish your abilities, personality or relationships.

## Privacy

Use a dictionary you own or have permission to analyze. Local scripts parse the raw dictionary. The evidence your AI sees may still include names, projects and word counts. Before using a hosted model, check that you can share this information with the provider.

**Keep the private report to yourself.** The poster uses only material selected for sharing. Filters can miss identifying details, so review the finished image before posting. Keep your dictionary, corrections and full output folder private.

[How it works](SKILL.md) · [Contributing](docs/contributing.md) · [MIT license](LICENSE) · Sogou parser based on [imewlconverter](https://github.com/studyzy/imewlconverter)
