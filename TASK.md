# Task

A data file that could not be read is never overwritten: `mayWrite` in `lib/guard.js` answers `false` until the file reads well again.

The fault: the guard only remembers that the last read failed. When someone moves or deletes the broken file, nothing is left to protect,
but every save to that path is still refused until something happens to read it. A caller that makes a new file when there is none
(it looks whether the file exists, then saves) never gets its file.

## What to do
Change `mayWrite` in `lib/guard.js`:
1. The last read of the file failed and there is no file at that path now (`stampOf` returns exactly `missing`): answer `true`.
2. From that answer on, the file no longer counts as failed: `failedSince` gives `null`, and the saves after the first one are allowed too,
   without a read between them. The next `check` reads the file.
3. The last read failed and the file is there, changed or not: still `false`, until it has been read well or is replaced on purpose.
   A file that was moved away and has come back before any save is a file that is there.
4. `stampOf` returns `error:...`, or throws: nobody knows whether the file is there, so still `false`. `mayWrite` never throws.
5. Asking about one file changes nothing for another file.
6. `failedSince` alone does not look at the file and does not change: only `mayWrite` and `check` do.

Everything else stays: the same answers for a file that was never read, that read well, that is being read right now, and with `replace`.
Do not call `stampOf` in `mayWrite` when the answer is known without it.

## Files
Change `lib/guard.js` only and add your tests in `test/`. Leave `lib/store.js` and `lib/levels.js` as they are.

## Done when
- `npm test` passes, with your own tests for the points above.
- With the store: load a broken file, move it away, save twice without a load: both saves return `true`, the file holds the second data,
  `failedSince` is `null`. The moved file keeps every byte.
