# IME Know You

[简体中文](README.zh-CN.md) · [Install](#install) · [First review](#first-review) · [Privacy](#privacy) · [Noncommercial use only](#license)

## What did you actually do all year?

You sit down to write your year-end review. After a busy year, you’ve got two lines.

> Helped roll out the new system.<br>
> Answered questions from the team.

What did people keep asking? What did you do about it? Your keyboard might give you a place to start.

**IME Know You** is a skill for AI agents. It groups related words from your exported dictionary, shows their frequencies and asks questions to help you recall specific moments at work and at home. You get a private report and can choose a few words to share as a poster.

> **Only Sogou Chinese IME is currently supported.** Before you start, [export your Chinese user dictionary](#1-export-your-sogou-chinese-ime-dictionary) as a `.bin` file.

### What were all those questions about?

Both conversations below use the same fictional dictionary. The words are translated into English, with their recorded frequencies in parentheses.

> **Assistant** — I found “login” (86), “access” (63) and “screenshot” (41). Were you asking for help or were people coming to you?
>
> **You** — Everyone kept asking where to sign in and who could give them access. I took screenshots of each step, put together a guide and pinned it in the team chat.

Check the pinned post for the date and details. Now you can put something more concrete in your review.

> I created a step-by-step guide showing the team how to sign in and request access to the new system.

### What else kept you busy?

> **Assistant** — Do “boxes” (38), “deposit” (27) and “broadband” (19) remind you of the same thing?
>
> **You** — Moving! I asked around the office for boxes, chased my landlord for the deposit and booked an internet installation. On the first night I had Wi-Fi before I had a bed.

Those conversations involved different people, possibly in different apps. If you used the same keyboard, some of the words may have ended up in the same dictionary. **The dictionary has no timeline. Only you can confirm which events belong in this year’s review.**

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
Pick one group of words from work and another from everyday life. Show the words and their frequencies.
Ask one specific question at a time and wait for my answer.
Help me recall tasks I might leave out of my review and suggest where to check dates and outcomes.
```

The agent checks your data, suggests possible roles, then pauses for you to confirm your industry, role and what you’d like to explore. Correct any guesses that miss the mark. Your question can be about life outside work.

> I work in operations. My review is full of phrases like “followed up” and “helped out.” I’d like to remember what I actually did. I’m also curious about what kept me busy outside work.

### 3. Read the report and fill in the story

Open `report.html` to see why the agent grouped certain words together and what else might explain them. Mark each interpretation as a match, a partial match or a miss. You can export your corrections.

If a group of words brings back a memory, tell your agent about it and ask a follow-up.

| What you want to revisit | What to ask |
| --- | --- |
| A memory worth revisiting | Pick a few words that seem unrelated. Ask me if they might come from the same experience. |
| Work you forget to mention in a review | I wrote “followed up on the project.” Pick a few verbs from my dictionary and ask me what I did and where I might find a record of it. |
| Expressions that sound like you | Pick out a few phrases I use repeatedly. Keep the original wording. Which ones would my friends recognize? |

### 4. Share one finding if you want to

> Turn the words I picked into a poster. Use only words I’ve cleared for sharing. Leave out names, companies, projects and my job title. Invite my friends to guess the story behind the words.

Your agent designs a separate page (`share.html`) and a 900 × 1200 poster (`share.png`). You can share just the image and keep the full story to yourself.

## Sogou dictionary formats

- **Direct import** works with newer Sogou `.bin` exports (`SGPU`). Convert older `SGSG` files to a word frequency list first.
- **Converted Sogou dictionaries** should be saved as UTF-8 `.txt` files. Put one word and its non-negative integer frequency on each line, separated by a tab. An optional third column can contain pinyin.

```text
login	86
access	63
screenshot	41
boxes	38
deposit	27
broadband	19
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
