# IME Know You

[简体中文](README.zh-CN.md) · [Install](#install) · [First review](#first-review) · [Privacy](#privacy) · [Noncommercial use only](#license)

## What comes naturally to you now? What might you be overlooking?

Sometimes your best work gets buried in a line like “Revised the proposal based on feedback.”

**IME Know You** is a skill that helps your AI agent explore those questions using your input method’s personal dictionary. Tell it what you’re responsible for and what you want to improve. It looks for clues in everyday words, including topics that matter to your work but rarely come up in your vocabulary.

> Supports selected desktop exports from **Sogou, Microsoft, Baidu and QQ Pinyin**. [See how to export your dictionary](#1-export-your-personal-dictionary)

### How many drafts come after “final”?

`Proposal.docx` → `Proposal_final.docx` → `Proposal_final_one_more_change.docx`

Imagine you turn feedback from several colleagues into one proposal. You’d like to cut down on rewrites. Here’s how a review might go, using a fictional dictionary with the terms translated into English.

> **Assistant** — “Revise,” “confirm” and “final draft” come up a lot. What did you do the last time two reviewers asked for opposite changes?
>
> **You** — One wanted it shorter. The other wanted every detail kept in. I asked how they’d use it. One needed a decision at a meeting. The other needed instructions. So I put the decision on the first page and the steps in an appendix.

Now you can name the skill behind that one line in your weekly update. **When reviewers disagree, you find out what each person needs to do with the document.**

> **Assistant** — Your dictionary gives “final draft” a frequency of 58 and “first draft” just 2. When did you ask the reviewers how they’d use the proposal?
>
> **You** — Three drafts in. If I’d known there were two audiences, I’d have split it up from the start.

That gives you a question for your next assignment.

**“Who will read this, and what do you want them to do next?”**

Maybe you already ask that in person before every draft. Tell your agent and it can explore another possibility. Your dictionary suggests questions. Your experience tells you which ones matter.

[Try it with your dictionary](#first-review) · [Whose names has your keyboard learned?](#whose-names-has-my-keyboard-learned)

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

### 1. Export your personal dictionary

Choose your input method and save its personal dictionary to a private folder. If you already have the file, [skip to the prompt](#2-ask-your-agent-to-review-your-work). Menu labels vary across versions.

| Input method | File to export | Available evidence |
| --- | --- | --- |
| Sogou Pinyin | Newer `.bin` backup (`SGPU`) | Words and frequencies |
| Microsoft Pinyin | Learned vocabulary, `ChsPinyinUDL.dat` | Word coverage |
| Baidu Pinyin | Desktop personal backup, `.bin` | Coverage of personal Chinese words |
| QQ Pinyin | Personal dictionary, `.txt` with pinyin, words and frequencies | Words and frequencies |

**Microsoft, Baidu and QQ Pinyin on Windows**

- **Microsoft Pinyin** — Open IME Settings → Dictionary and Learning → Export Learned Words. Skip Custom Phrases. [Screenshots](https://jingyan.baidu.com/article/afd8f4de7029b975e286e996.html)
- **Baidu Pinyin** — Open Toolbox → Settings → Dictionary → Export Dictionary and save the backup. [Screenshots](https://jingyan.baidu.com/article/1876c85234310ac80b1376d6.html)
- **QQ Pinyin** — Open Properties → Dictionary Settings. Under User Dictionary, click Export and save the Chinese text file. [Official help with screenshots](https://skin.qq.pinyin.cn/help/pinyin05.html)

**Sogou Pinyin on macOS**

In Sogou IME settings, click the profile icon at the top left, then open Dictionary Settings near the bottom right. In the second row, Chinese User Dictionary, click Export on the far right.

<img src="docs/images/sogou-export-macos.en.png" width="640" alt="English illustration of Sogou settings. The red arrow points to Export at the far right of the second row.">

Use a personal export. Public vocabulary packs, mobile backups and custom phrase lists are outside the supported formats.

### 2. Ask your agent to review your work

Open the folder containing the export in your agent. Replace `my-dictionary.bin` with your file name, such as `ChsPinyinUDL.dat`. The skill detects the format from the contents. You can keep the original extension.

```text
Use ime-know-you to analyze ./my-dictionary.bin. Make a private report only.
First confirm my field, role, responsibilities and current goal. Then use my vocabulary to explore two questions.

1. What tasks might I already know well? Show the words, including frequencies only when available. Ask how I handled a recent example.
2. What else matters to my goal but rarely or never appears in my dictionary? Check synonyms and abbreviations too.

Ask one question at a time. Check whether I handle these tasks in other ways before suggesting one action to prioritize.
```

After checking your dictionary, the agent will ask you to confirm your role. Explain where your responsibilities end so it can focus on the work you own.

> I turn feedback from several colleagues into a proposal. The project lead makes the final call. I’d like fewer rewrites. What should I clarify before I start drafting?

### 3. Check the private report

Your agent designs the report around your responsibilities and what it finds. In sales, a pricing review might look like a quote with margin notes. A review of lost deals might start by asking what you said the last time a customer told you they needed to think it over.

Open `report.html` to see the words and alternative explanations behind each observation. Mark each interpretation as a match, a partial match or a miss. You can export your corrections.

Here are a few questions for other roles.

| Your role | What to ask |
| --- | --- |
| Product management | I know how to get a feature out the door. Which words suggest I check whether people keep using it? |
| Sales | I talk about prices and contracts all the time. Do I ever follow up to find out why we lost a deal? |
| Team leadership | I often assign work and check progress. Which words might help me recall the last time I gave someone specific feedback? |

#### Whose names has my keyboard learned?

Imagine seeing a friend’s nickname outrank “meeting” in your dictionary. When the private report finds possible names, expand the list and check who comes to mind. Choose the share option beside a name to preview a WeChat message. Here’s a translated example.

> Hey Chen, I checked my dictionary with IME Know You and even my keyboard knows you 😂 Does yours know me?

Copy the message and paste it into your chat. You can include the project link. Other names, frequencies and the report stay out of the message. You decide whether to send it.

A nickname can refer to several people. Its frequency can’t tell you how many times you mentioned someone. Microsoft and Baidu exports show which names appear without ranking them.

### 4. Share one finding if you want to

> Turn the words I picked into a poster. Use only words I’ve cleared for sharing. Leave out names, companies, projects and my job title. Ask others in my field which step they tend to overlook.

Your agent designs a separate page (`share.html`) and a 900 × 1200 poster (`share.png`). You can share just the image and keep the full story to yourself.

## Supported files and limits

- **Words and frequencies** are available for Sogou `SGPU` and QQ Pinyin text exports with pinyin, word and frequency columns. Values may differ across input methods. Convert older Sogou `SGSG` backups to a frequency list first.
- **Word coverage only** applies to Microsoft learned vocabulary and Baidu personal Chinese entries. The importer cannot verify usage counts for these formats. You can still explore job-related vocabulary, review questions and create a poster. The skill skips frequency rankings, counts per word and differences between counts.
- **Existing frequency lists** can be UTF-8 `.txt` or `.tsv` files. Separate each word and its non-negative integer frequency with a tab. An optional third column can contain pinyin. This excerpt only illustrates the format. With fewer than 30 distinct words, expect a limited report explaining what remains uncertain.

```text
revise	96
confirm	72
final draft	58
first draft	2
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
