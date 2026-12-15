# IME Know You

[简体中文](README.zh-CN.md) · [Install](#install) · [First review](#first-review) · [Privacy](#privacy) · [Noncommercial use only](#license)

## What would your keyboard remember that you’d forget to mention?

Your weekly updates, messages to family and late-night searches live in different apps. You may have typed them all with the same Chinese input method.

Put those words together and you get a personal history of sorts. Some of it would make it into a bio. Some of it might never occur to you to mention.

**IME Know You** is an Agent Skill that turns an exported Chinese input method dictionary into a private report. It finds groups of words worth revisiting, shows their recorded frequencies and asks questions to help you remember the stories behind them. You can start without writing a bio or collecting chat logs.

### Would you put “plant cuttings” in your bio?

Here’s an illustrative conversation based on a synthetic dictionary.

> **AI**　I found 需求 (requirements), 原型 (prototypes) and 排期 (scheduling). But three other words caught my eye. 绣球 (hydrangeas) came up 79 times, 换盆 (repotting) 53 times and 扦插 (plant cuttings) 42 times. How did hydrangeas become part of your life?
>
> **You**　They’re my mum’s. She sends me photos and I look things up for her. Come to think of it, so many of our conversations started with those pots on her balcony.

**Your keyboard remembered “plant cuttings.” You remembered your mum’s balcony.**

Which word would make you pause? [Already installed? Try the first prompt.](#2-ask-your-agent)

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

### 2. Ask your agent

Open the folder containing your dictionary in your agent. Replace the file name below with yours.

```text
Use ime-know-you to analyze ./my-dictionary.bin. Make a private report only.
Find groups of words I type often but might leave out of a self-introduction.
Look at work and life outside it. Show the words and their recorded frequencies.
When several explanations fit, ask me about the story behind the words.
```

The agent checks your data, suggests possible roles, then pauses for you to confirm your industry, role and what you’d like to explore. Correct any guesses that miss the mark. Your question can be about life outside work.

> I work in product. I know the work terms well. I’m more curious about interests I once spent time learning about but hardly mention anymore.

### 3. Read the report and fill in the story

Open `report.html` to see why the agent grouped certain words together and what else might explain them. Mark each interpretation as a match, a partial match or a miss. You can export your corrections.

If a group of words brings back a memory, tell your agent about it and ask a follow-up.

| What you want to revisit | What to ask |
| --- | --- |
| A memory worth revisiting | Pick a few words that seem unrelated. Ask me if they might come from the same experience. |
| Work you forget to mention in a review | I remember the launch. Which words might jog my memory about what I did before and after it? Give me questions I can check against my notes. |
| Expressions that sound like you | Pick out a few phrases I use repeatedly. Keep the original wording. Which ones would my friends recognize? |

### 4. Share one finding if you want to

> Turn the words I picked into a poster. Use only words I’ve cleared for sharing. Leave out names, companies, projects and my job title. Invite my friends to guess the story behind the words.

Your agent designs a separate page (`share.html`) and a 900 × 1200 poster (`share.png`). You can share just the image and keep the full story to yourself.

## Supported dictionaries

- **Sogou IME** exports in the newer `SGPU` format are supported. Convert older `SGSG` files to text first.
- **Other input methods** can supply a UTF-8 `.txt` file. Put one word and its non-negative integer frequency on each line, separated by a tab. An optional third column can contain pinyin.

```text
需求评审	128
部署	86
React	42
```

The dictionary retains a subset of words and frequencies. It cannot reconstruct every keystroke, sentence or date. Counts cannot establish time spent, ability, personality or relationships.

## Privacy

Use a dictionary you own or have permission to analyze. Local scripts parse the raw dictionary. The evidence your AI sees may still include names, projects and word counts. Before using a hosted model, check that you can share this information with the provider.

**Keep the private report to yourself.** The poster uses only material selected for sharing. Filters can miss identifying details, so review the finished image before posting. Keep your dictionary, corrections and full output folder private.

## License

**Free for personal, noncommercial use.** Review your own dictionary, generate a private report and share your poster. Commercial use requires separate permission. This includes selling the skill, bundling it with a paid product or charging clients for analyses.

The skill is licensed under [PolyForm Noncommercial 1.0.0](LICENSE). You can modify and redistribute it for noncommercial purposes under those terms. When distributing copies, include the license or its URL and preserve the [required notice](NOTICE).

The standalone [Sogou dictionary converter](scripts/parsers/sogou_bin_parser.py), adapted from [imewlconverter](https://github.com/studyzy/imewlconverter), is separately licensed under [GPLv3](LICENSES/GPL-3.0-only). The noncommercial restriction does not apply to that converter.

[How it works](SKILL.md) · [Contributing](docs/contributing.md)
