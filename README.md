# IME Know You

[简体中文](README.zh-CN.md) · [Install](#install) · [First review](#first-review) · [Privacy](#privacy) · [Noncommercial use only](#license)

## What stories are hiding in the words you type?

You write project updates in one app, text your family in another and look things up in a browser. If you use the same Chinese keyboard across all three, its personal dictionary can hold traces of all of them.

**IME Know You** is a skill for AI agents. It turns your exported dictionary into a private report, grouping related words and showing how often they appear. Then it asks questions only you can answer.

> **Only Sogou Chinese IME is currently supported.** Before you start, [export your Chinese user dictionary](#1-export-your-sogou-chinese-ime-dictionary) as a `.bin` file.

### Why did I type “hydrangea” so often?

This example uses a fictional dictionary with the words translated into English.

> **Assistant** — I found “hydrangea” (79), “repotting” (53) and “cuttings” (42) in your dictionary. Do you grow hydrangeas?
>
> **You** — I don’t even have a garden. My mom grows hydrangeas on her balcony. She’d send me a photo whenever a leaf turned yellow, and I’d look up what to do. I think that’s how half our conversations started.

**Your keyboard remembered “hydrangea.” You remembered your mom’s balcony.**

[Try it with your own dictionary](#first-review)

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

### 1. Export your Sogou Chinese IME dictionary

Already have a [supported Sogou dictionary file](#sogou-dictionary-formats)? Skip to step 2.

In Sogou IME settings on macOS, click the **profile icon** at the top left, then open **Dictionary Settings** near the bottom right. In the second row, **Chinese User Dictionary**, click **Export** on the far right.

The illustration below translates the controls into English. The app may show them in Chinese.

<img src="docs/images/sogou-export-macos.en.png" width="640" alt="English guide to the Sogou dictionary dialog. The red arrow points to Export, the last button in the second row.">

Save the exported `.bin` file in a private folder. The prompt below uses `my-dictionary.bin` as the file name.

### 2. Ask your agent

Open the folder containing your dictionary in your agent. Replace the file name below with yours.

```text
Use ime-know-you to analyze ./my-dictionary.bin. Make a private report only.
Find words I often type but rarely think to mention when I introduce myself.
Group them by theme across work and everyday life. Show each word and its count.
When several explanations fit, ask me about the story behind the words.
```

The agent checks your data, suggests possible roles, then pauses for you to confirm your industry, role and what you’d like to explore. Correct any guesses that miss the mark. Your question can be about life outside work.

> I’m a product manager. I recognize the work jargon. Can you find any hobbies I used to read up on but rarely talk about these days?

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

## Sogou dictionary formats

- **Direct import** works with newer Sogou `.bin` exports (`SGPU`). Convert older `SGSG` files to a word frequency list first.
- **Converted Sogou dictionaries** should be saved as UTF-8 `.txt` files. Put one word and its non-negative integer frequency on each line, separated by a tab. An optional third column can contain pinyin.

```text
hydrangea	79
repotting	53
cuttings	42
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
