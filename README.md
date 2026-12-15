# IME Know You

[简体中文](README.zh-CN.md) · [Install](#install) · [First review](#first-review) · [Privacy](#privacy) · [Noncommercial use only](#license)

## What have I gotten good at? What might I be overlooking?

You explain things to customers, work through problems with colleagues and look up answers on your own. If you use the same keyboard across those apps, your personal dictionary may hold clues about all three.

**IME Know You** is a skill for AI agents that helps you review your work. Tell your agent about your field, your responsibilities and what you’re trying to achieve. It compares the topics that matter in your role with the words in your dictionary.

- **What comes naturally now?** Which tasks have you handled often enough to know where things can go wrong?
- **What deserves a closer look?** Which parts of your job matter to your goals but barely show up in your vocabulary, if at all?

> **Only Sogou Chinese IME is currently supported.** Before you start, [export your Chinese user dictionary](#1-export-your-sogou-chinese-ime-dictionary) as a `.bin` file.

### You know what customers paid. Did they come back?

Imagine you run promotions for an online snack shop. You’re also responsible for getting first-time buyers to order again. Here’s a fictional dictionary excerpt translated into English.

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

### 1. Export your Sogou Chinese IME dictionary

Already have a [supported Sogou dictionary file](#sogou-dictionary-formats)? Skip to step 2.

In Sogou IME settings on macOS, click the **profile icon** at the top left, then open **Dictionary Settings** near the bottom right. In the second row, **Chinese User Dictionary**, click **Export** on the far right.

The illustration below translates the controls into English. The app may show them in Chinese.

<img src="docs/images/sogou-export-macos.en.png" width="640" alt="English guide to the Sogou dictionary dialog. The red arrow points to Export, the last button in the second row.">

Save the exported `.bin` file in a private folder. The prompt below uses `my-dictionary.bin` as the file name.

### 2. Ask your agent to review your work

Open the folder containing your dictionary in your agent. Replace the file name below with yours.

```text
Use ime-know-you to analyze ./my-dictionary.bin. Make a private report only.
First confirm my field, role, responsibilities and current goal. Then use my vocabulary to explore two questions.

1. What tasks might I already know well? Show the words and frequencies. Ask how I handled a recent example.
2. What else matters to my goal but rarely or never appears in my dictionary? Check synonyms and abbreviations too.

Ask one question at a time. Check whether I handle these tasks in other ways before suggesting one action to prioritize.
```

After checking your dictionary, the agent will ask you to confirm your role. Explain where your responsibilities end so it can focus on the work you own.

> I run promotions for an online snack shop and track repeat purchases. A colleague handles paid ads. What should I look at beyond sales on the day of a promotion?

### 3. Check the private report

Open `report.html` to see the words, frequencies and alternative explanations behind each observation. Mark each interpretation as a match, a partial match or a miss. You can export your corrections.

Here are a few questions for other roles.

| Your role | What to ask |
| --- | --- |
| Product management | I know how to get a feature out the door. Which words suggest I check whether people keep using it? |
| Sales | I talk about prices and contracts all the time. Do I ever follow up to find out why we lost a deal? |
| Team leadership | I often assign work and check progress. Which words might help me recall the last time I gave someone specific feedback? |

### 4. Share one finding if you want to

> Turn the words I picked into a poster. Use only words I’ve cleared for sharing. Leave out names, companies, projects and my job title. Ask others in my field which step they tend to overlook.

Your agent designs a separate page (`share.html`) and a 900 × 1200 poster (`share.png`). You can share just the image and keep the full story to yourself.

## Sogou dictionary formats

- **Direct import** works with newer Sogou `.bin` exports (`SGPU`). Convert older `SGSG` files to a word frequency list first.
- **Converted Sogou dictionaries** should be saved as UTF-8 `.txt` files. Put one word and its non-negative integer frequency on each line, separated by a tab. An optional third column can contain pinyin.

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
