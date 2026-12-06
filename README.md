# review

[![CI](https://github.com/FerreiraTiagoWebDev/review-board/actions/workflows/ci.yml/badge.svg)](https://github.com/FerreiraTiagoWebDev/review-board/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A Claude Code skill for the person who has to approve more pull requests than they can read.
`/review` builds one page of every open pull request in the repository, so you decide which ones to read, which to approve on their proof and which to send back.

## What the page shows

**All waiting changes at once.**
A grid of pull requests against the parts of the codebase, each cell the number of lines a change touches there.
Ready changes come first, held ones carry their reason, and a bottom row counts how many changes share a part.
Each row has two buttons: read the code, or approve it, or send it back when it is held.

**One change at a time.**

- Why it exists, and what it touches: database shape, API contract, dependencies, infra.
- Where its lines went: logic, database, infra, docs, tests.
- A folder tree of the touched files, with what each folder is for and how many neighbours stay untouched.
- The real diff, logic first, with each file's reach beside its name.
- For changes that deserve it, a write-up: before and after, the path through the code, the code in the order it runs, the decisions that are yours, and what was and was not proven.

Decisions are kept in the page and copied out as a few lines of text for the agent to act on.
The page is one self-contained file: it loads nothing from the network and sends nothing.

## How it works

1. `/review` asks GitHub for the open pull requests and fetches each head without checking it out.
2. A script builds `reviews/review.html` from the diffs.
3. The agent writes up the high-risk changes, checked against the code, and rebuilds.
4. You decide on the page, copy your decisions and paste them into the chat.
5. The agent acts on each line under your repository's own rules, and never merges.

## Install

Pick one.

**Claude Code plugin**, managed for you:

```
/plugin marketplace add FerreiraTiagoWebDev/review-board
/plugin install review@review
```

**Any agent** (Claude Code, Codex, Cursor and others), as editable files in your project:

```bash
npx skills@latest add FerreiraTiagoWebDev/review-board
```

You need Node 22 or newer, git, and the GitHub CLI (`gh`) signed in.

## Use

```
/review            # every open pull request into the base branch
/review 2403 2407  # only these
```

Installed as a plugin, the command is `/review:review`.

## What ends up in your project

```
reviews/
├── review.config.mjs    # optional, commit it: how the page reads your project
├── review.html          # the page you open
└── curation/2403.json   # the write-up of one pull request
```

The page and the write-ups carry full diffs and stay local: ignore `reviews/*` and keep the config tracked.

## Fit it to your project

Without a config the page builds from path conventions and GitHub's own signals.
`reviews/review.config.mjs` tunes the grid's columns, the folder labels, how far a file reaches and when a pull request is held.
Point its hooks at what the project already has, such as an import graph or a review bot's comments.
See [config](skills/review/references/config.md) and [write-ups](skills/review/references/curation.md).

## Development

```bash
pnpm install
pnpm check   # lint, types, unit and integration tests, plugin manifest, browser tests
```

The skill itself is `skills/review/` and has no dependencies; everything else in the repo is tooling and tests.

## License

MIT.
