import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../lib/store.js';

const setUp = () => createStore(fs.mkdtempSync(path.join(os.tmpdir(), 'guard-')), () => {});

test('a good file is saved and read', () => {
  const store = setUp(), file = store.fileOf('b');
  assert.equal(store.save({ cards: [{ id: 'a', rows: [{}] }] }, file), true);
  assert.equal(store.load(file).cards[0].rows[0].rowNo, 'a-1');
  assert.equal(store.failedSince(file), null);
});

test('a broken file is not overwritten, only replaced on purpose', () => {
  const store = setUp(), file = store.fileOf('b');
  fs.writeFileSync(file, '{ broken');
  store.load(file);
  assert.equal(store.save({ cards: [] }, file), false);
  assert.equal(fs.readFileSync(file, 'utf8'), '{ broken');
  assert.equal(store.save({ cards: [] }, file, { replace: true }), true);
  assert.equal(store.save({ cards: [] }, file), true);
});
