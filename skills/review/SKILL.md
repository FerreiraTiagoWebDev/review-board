---
name: review
description: Build one page of every open pull request in this repository and open it - a grid of which parts of the codebase each change touches, then per change the reason, the folder tree, the real diff and its proof - so the owner decides what to read, approve or send back. Use when someone says "/review", "what is waiting for me", "let me review the open PRs", "show me the review page" or "help me get through the PR queue".
argument-hint: "[PR number ...]"
---

# Review

Arguments: `$ARGUMENTS`

One page, `reviews/review.html`, built from the open pull requests of the repository you are in.
The owner reads it, clicks decisions, copies them and pastes them back into the chat.
The page sends nothing by itself.

## 1. Build

```bash
node ${CLAUDE_SKILL_DIR}/scripts/build.mjs $ARGUMENTS
```

It needs `git`, an authenticated `gh` and Node 22 or newer, and never checks a pull request out: heads are fetched into `refs/review/pr-<n>`.
With no arguments it takes every open pull request into the base branch; with numbers, only those.
It prints one line per pull request, then the page's path.
A failure names its cause; fix that and rerun, never hand-edit the page.

## 2. Write up the changes that need it

The build prints `written up` beside a pull request that has a write-up in `reviews/curation/<number>.json`.
Write one for each pull request whose line shows the tier `trunk` and no write-up, and for any the owner asks about; leave the others automatic.
Follow [references/curation.md](references/curation.md).
Read the diff before writing: every sentence in a write-up is a claim you checked against the code, and what you did not check goes under proof as not verified.
Rebuild after writing; the build refuses a write-up that names a file or hunk the diff does not have.

## 3. Open and report

```bash
open reviews/review.html
```

Then say in chat, in a few lines: how many changes wait, how many are ready and how many are held and why, and which ones you wrote up.
Never make the owner open the page to learn what it concluded.

## 4. Act on pasted decisions

The owner pastes a block starting with `Review decisions for`, one line per pull request.
Treat each line as their instruction for that pull request, under the repository's own rules for branches, pushes and merges:

- `approve on proof` / `approve after reading`: note it as approved, with any `choices` listed. A choice that differs from the recommended option is a change request first.
- `send back to fix: <reason>`: fix that reason on the pull request's branch and report back.
- `request change: <text>`: make the change on the pull request's branch, rerun the proving checks, report back.
- `question: <text>`: answer from the code, opening files where the diff does not show enough.

Never merge.
Push, and open or update a pull request, only as the repository's rules and the owner allow.
After acting, rebuild the page so it shows the new state, and list every pasted line with its outcome.

## Project setup

A project tunes the page with `reviews/review.config.mjs`: the columns of the grid, folder labels, how far a file reaches and when a pull request is held.
Without one the page still builds, from path conventions and GitHub's own signals.
See [references/config.md](references/config.md).
The built page and the write-ups are local files; keep `reviews/*` ignored and the config tracked.
