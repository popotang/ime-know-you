# IME Know You

[简体中文](README.zh-CN.md) · [Workflow](SKILL.md) · [Privacy](#privacy-and-limits) · [Contributing](#contributing)

**What does your input method remember about your work?** A personal dictionary might contain both engineering terms and the language of team coordination. Were you writing code, reviewing plans or coordinating a release? Explore the evidence and decide which explanation fits.

This skill works with Claude Code and Codex. It focuses on Chinese workplace vocabulary, including English terms and abbreviations. Local scripts parse the dictionary, count words and check the evidence. The agent uses your question to write and design a private review and, optionally, a separate poster for sharing.

## Quick start

### 1. Install

Use Node.js 18+ and Python 3. Core analysis and HTML generation require no third-party packages. [Download the source](https://github.com/popotang/ime-know-you/archive/refs/heads/main.zip) and open the extracted folder, or clone the repository.

```bash
git clone https://github.com/popotang/ime-know-you.git
cd ime-know-you
```

On macOS or Linux, choose the destination for your client. The copy stops if the destination already exists so you can review the existing installation.

```bash
# Codex
target="$HOME/.agents/skills/ime-know-you"
# For Claude Code, use the next line instead
# target="$HOME/.claude/skills/ime-know-you"

mkdir -p "$(dirname "$target")"
mkdir "$target" && cp -R SKILL.md scripts assets config dicts docs references "$target/"
```

You can also copy those files and folders manually. Start a new session after installation. For optional local PNG rendering, run `npm install --no-save --no-package-lock sharp@0.33.5` in the installed skill directory or use Chrome/Chromium.

### 2. Prepare your input

Keep your personal files in a separate private working directory outside this repository.

| Input | Requirements |
|---|---|
| Sogou IME personal dictionary | Export a `.bin` file from the dictionary settings. The parser supports the `SGPU` header only. Convert legacy `SGSG` files to text first |
| Other IMEs or your own word list | UTF-8 text with one entry per line. Separate the word, non-negative integer frequency and optional pinyin with tabs |

Duplicate entries keep their maximum frequency. Counts reflect the dictionary's records. They cannot tell you how many times you typed a word or how much time you spent on an activity.

### 3. Ask the agent

Start your client in the private working directory. Adapt the file name and question to your situation.

```text
Use ime-know-you to analyze ./words.bin and save results in ./output/.
What evidence of both technical work and team coordination appears in my vocabulary?
Show me the data quality and possible roles first. Wait for my confirmation.
Then create a private review and a de-identified share poster. Keep the editable drafts.
```

The agent pauses to confirm your industry, role and review goal. You can reject every suggestion. Request a private report only to skip the poster. To redesign the poster later, point the agent at the existing analysis data and dictionary.

## What you get

| File | Purpose |
|---|---|
| `report.html` | An offline private review with supporting evidence, counterevidence, alternatives and limitations. Mark each interpretation as accurate, partly accurate or inaccurate and export your corrections |
| `share.html`, `share.png` | A standalone page and a 900×1200 poster. Review the wording, numbers and identifying details before posting |
| `report-design.html`, `design.svg` | Editable drafts with references to the underlying data |
| `data.json`, `evidence_bundle.json`, `share-brief.json` | Analysis records, evidence and filtered material for the poster. Keep these working files private |

The agent chooses the narrative, charts and layout for each review. The poster highlights one finding from the approved material. The command-line tools validate and bind data to the drafts. They do not make model calls or create designs on their own.

## Privacy and limits

- Analyze only dictionaries you own or have permission to use. The raw file is processed locally. The evidence seen by the agent can still include names, projects and word counts. Check your model provider's and organization's data policies before using a hosted model.
- The sharing workflow uses an allowlist and filters known names and sensitive terms. It can miss identifying details. Keep the private report, drafts, raw files, corrections and full output directory private. Collapsed content is readable in the source.
- Corrections use browser storage when available. Export them if you need a permanent copy. Vocabulary alone cannot establish personality, ability, employment, relationships or knowledge gaps. Do not use this tool for hiring, performance, medical or credit decisions.
- Use minimal synthetic inputs in issues. Remove private words and paths from error messages before posting.

## Contributing

```bash
npm run verify                     # Syntax checks and all tests
npm run smoke                      # Private report and poster workflows
npm pack --dry-run --ignore-scripts # Inspect the distribution file list
```

Tests use temporary synthetic data. No personal dictionary, model account or browser is needed. See the [parser contract](docs/parser-contract.md) and [dictionary guide](dicts/README.md) to extend input formats or vocabulary.

- [Agent workflow and commands](SKILL.md) · [Data and design contract](docs/report-contract.md)
- [Private review criteria](references/private-report.md) · [Finding a story](references/insight-methodology.md) · [Art direction](references/creative-direction.md) · [Poster checks](references/design-principles.md)
- [Optional branding](config/share-brand.json) is off by default. Copy the configuration to your working directory to set a brand, article URL and QR code. Image paths resolve relative to that configuration file.

## License and credits

[MIT](LICENSE). The Sogou SGPU parser and pinyin index table draw on SougouBinParser from [imewlconverter](https://github.com/studyzy/imewlconverter).
