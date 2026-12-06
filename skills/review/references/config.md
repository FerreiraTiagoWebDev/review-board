# Project config

`reviews/review.config.mjs` default-exports an object; every key is optional.
An unknown key is an error, so a typo never passes silently.

```js
export default {
  base: 'develop',
  areas: [{ label: 'Website', match: /^apps\/website\// }],
  roles: [[/^apps\/backend\/prisma$/, 'database schema']],
  touches: [{ label: 'Database shape', match: /^apps\/backend\/prisma\// }],
  kindOf: (path) => 'logic',
  reach: ({ root, ref, base }) => ({ tier: 'trunk', depth: 'read line by line', files: {} }),
  status: (pullRequest) => ({ held: null, heldDetail: '', impact: '', note: '' }),
};
```

| Key       | What it decides                                                                                           | Without it                                                    |
| --------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `base`    | The branch whose open pull requests are listed                                                            | the repository's default branch                               |
| `areas`   | The columns of the grid, in order; a file counts in the first area it matches                             | the seven top-level folders the open pull requests touch most |
| `roles`   | Plain labels under folders in the tree; the first matching pattern wins, tested against the folder's path | no labels                                                     |
| `touches` | The row of dots under a pull request's title                                                              | database shape, API contract, dependencies, infra             |
| `kindOf`  | A file's kind: `logic`, `database`, `infra`, `docs` or `tests`                                            | path conventions                                              |
| `reach`   | How far each changed file reaches, and how deeply to review                                               | no reach row, no tier tags                                    |
| `status`  | Whether a pull request is held, and its one-sentence summary                                              | held when draft, conflicting, failing checks or changes requested |

A `match` is a regular expression or a function of the file path.
Files outside every area land in a trailing "Other" column that only appears when needed.

## reach

Called once per pull request with the repository root, the head ref and the base ref.
Returns `{ tier, depth, files }`: the pull request's overall tier, one sentence on how to review it, and per changed path `{ tier, reason }`.
Tiers the page knows: `trunk`, `shared`, `leaf`, `unmeasured`.
A pull request whose tier is `leaf` gets "Approve" as its suggestion; any other tier gets "Read code".

## status

Called with one pull request: `number`, `title`, `body`, `url`, `base`, `headSha`, `isDraft`, `labels`, `additions`, `deletions`, `mergeable`, `reviewDecision`, `checks` (conclusions) and `comments` (bodies).
Returns:

- `held`: two or three words when the pull request cannot be approved yet, otherwise `null`.
- `heldDetail`: the full reason.
- `impact`: one sentence on what changes for users, or `''`.
- `note`: something worth reading that does not block approval, or `''`.

Point both hooks at what the project already has, such as its own review bot's comments or import graph, so the page and the project's other tools never disagree.
