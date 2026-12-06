# Write-ups

A write-up is the hand-written part of one pull request's page, stored in `reviews/curation/<number>.json`.
Every key is optional; the page shows only the sections a write-up has.
Without a write-up a pull request gets the automatic page: its summary, size, folder tree and diff.

```json
{
  "lede": "One sentence: the problem this change solves, in the reader's words.",
  "beforeAfter": {
    "title": "What a visitor gets",
    "before": { "rows": [{ "who": "ana+1@gmail.com", "got": "seat", "ok": true }], "sum": "20 accounts, 20 seats" },
    "after": { "rows": [{ "who": "ana+2@gmail.com", "got": "refused", "ok": false }], "sum": "20 accounts, 1 seat" }
  },
  "map": {
    "title": "The path of one registration",
    "nodes": [
      { "kind": "same", "label": "Reserve button", "file": "website", "delta": "no change" },
      { "kind": "touched", "label": "Seat checks", "file": "admission-registration.repository", "delta": "+27", "step": 2 },
      { "kind": "data", "label": "users table", "file": "new column inboxKey", "delta": "+21", "step": 3 }
    ],
    "note": "One thing the path shows that the diff does not."
  },
  "steps": [
    { "say": "One sentence on what happens here.", "show": [{ "path": "src/inbox-key.ts" }] },
    { "say": "The next thing that runs.", "show": [{ "path": "src/registration.ts", "hunks": [1] }] }
  ],
  "calls": [
    { "title": "Seat cap per inbox", "hint": "Why it matters, in a few words.", "options": [{ "label": "20", "recommended": true }, { "label": "10" }] }
  ],
  "proof": [
    { "ok": true, "text": "66 of 66 integration" },
    { "ok": false, "text": "never run on staging" }
  ],
  "footnote": "When it goes live and how to undo it."
}
```

## Rules

- **Lede**: the problem, not the solution; one sentence.
- **Before and after**: three or four concrete rows a non-developer recognises, and one summing line each. Leave it out for a change nobody outside the code can observe.
- **Map**: the path of one request or job through the code, in the order it runs, five to seven boxes. `same` is a step the change does not touch, `touched` is changed code, `data` is a store. `step` links a box to a step below.
- **Steps**: the code in the order it runs, not the order of the file list. `show` names files from the diff; `hunks` picks hunks by index, counted from 0 in `git diff -U3` order, and leaves out noise such as import hunks. Files no step shows are listed after the steps, collapsed.
- **Calls**: decisions that are the owner's, each with the option you recommend marked. Put there what the author left as a question, never a decision already made.
- **Proof**: what was run or seen as `ok: true`, what was not verified as `ok: false`. Copy results from the pull request or rerun them; never round a claim up.
- **Footnote**: when the change reaches users, the gate it sits behind, and how to take it back.
- Every sentence is a claim you checked against the diff. If the diff contradicts the pull request's own text, say so in the map note or the footnote.
- Plain words, short sentences; the reader may not have seen the branch.
