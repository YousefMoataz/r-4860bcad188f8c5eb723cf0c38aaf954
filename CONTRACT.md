# Files

- `lib/guard.js` (you change it) `createGuard(stampOf) -> { read, failedSince, mayWrite, replaced, check }`. It imports nothing and touches no
  file itself.
  - `stampOf(file)` is given by the caller. It returns the text `missing` when there is no file at that path, a text that starts with
    `error:` when the file system cannot tell (no right to look, for example), and any other text for a file that is there; that text
    changes whenever the file changes. It can throw.
  - `read(file, fresh, older)`: runs `fresh()`; when it throws, the file counts as failed and `older(error)` gives the result.
  - `mayWrite(file, replace)`: may the caller write the file now? `replace`: the caller replaces the whole file on purpose.
  - `failedSince(file)`: ISO time since when the file counts as failed, or `null`. `check(file, readFile)`: the same, after a new read when
    the file may have changed. `replaced(file)`: the file was replaced on purpose and no longer counts as failed.
- `lib/store.js` (leave) `createStore(dir, log) -> { main, fileOf(box), load(file), save(data, file, opts), failedSince(file) }`: the user of the
  guard. `save` returns `true` when stored and `false` when not. Beside each file lies the copy of its last save, `<file>.copy`.
- `lib/levels.js` (leave): a stand-in that numbers rows during a read and can save by itself inside that read.

Data: `{ "cards": [ { "id": "a", "rows": [ { "rowNo": "a-1" } ] } ] }`.
Files that cannot be read: `{ "cards": [ null, {...} ] }`, `{ "cards": [ { "id": "a", "rows": { "0": {} } } ] }`,
`{ "cards": [ { "id": "a", "rows": "text" } ] }`, `{ broken`.
