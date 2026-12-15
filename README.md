# IME Know You

[简体中文](README.zh-CN.md) · [Install](#install) · [First review](#first-review) · [Privacy](#privacy) · [Noncommercial use only](#license)

## What have I gotten good at? What might I be overlooking?

You explain things to customers, work through problems with colleagues and look up answers on your own. If you use the same keyboard across those apps, your personal dictionary may hold clues about all three.

**IME Know You** is a skill for AI agents that helps you review your work. Tell your agent about your field, your responsibilities and what you’re trying to achieve. It compares the topics that matter in your role with the words in your dictionary.

- **What comes naturally now?** Which tasks have you handled often enough to know where things can go wrong?
- **What deserves a closer look?** Which parts of your job matter to your goals but barely show up in your vocabulary, if at all?

And for fun, [whose names has your keyboard learned?](#whose-names-has-my-keyboard-learned) Pick a familiar name and ask if their keyboard knows yours.

> Supports selected desktop exports from **Sogou, Microsoft, Baidu and QQ Pinyin**. [See how to export your dictionary](#1-export-your-personal-dictionary)

### You know what customers paid. Did they come back?

Imagine you run promotions for an online snack shop. You’re also responsible for getting first-time buyers to order again. This fictional example uses a dictionary with frequencies, translated into English. If counts are unavailable, your agent checks which terms appear and asks how you handle the work.

| Responsibility | Words and recorded frequencies |
| --- | --- |
| Get promotional pricing right | coupon (96), spend threshold (72), final price (58) |
| Bring new customers back | repeat purchase (2). No entries for “reorder” or “returning customer.” |

**First, check what you know how to do.**

> **Assistant** — When customers can combine a store coupon with a marketplace coupon, how do you check the price at checkout?
>
> **You** — I test two carts. One just qualifies for the discount and the other falls a dollar short. Then I compare the prices on the promotion page with what I see at checkout.

That answer tells you something specific about your experience. You know where pricing mistakes can happen and how to catch them before a sale goes live.

**Now check what you might be missing.**

> **Assistant** — Of the shoppers who used a coupon on their first order during the last sale, how many bought again within 30 days? Where do you usually check that?
>
> **You** — I always check sales on the day. I’ve never gone back to see who ordered again.

There’s your next step. Pick a promotion that ended at least 30 days ago. Find the first-time buyers who used a coupon and count how many placed another order within 30 days of their first purchase.

If your answer is “I check that dashboard every week,” move on to another question. **Frequent words don’t establish expertise, and missing words don’t establish neglect.** Check each idea against what you actually do and the results you see.

[Try it with your role and dictionary](#first-review)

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

<img src="docs/images/export-windows.en.svg" width="760" alt="Windows export paths for Microsoft learned words, Baidu dictionaries and QQ personal dictionaries.">

The diagram uses English labels. The linked screenshots show the original Chinese interfaces.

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

> I run promotions for an online snack shop and track repeat purchases. A colleague handles paid ads. What should I look at beyond sales on the day of a promotion?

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
coupon	96
spend threshold	72
final price	58
repeat purchase	2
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
