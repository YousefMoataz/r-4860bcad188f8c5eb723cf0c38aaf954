import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../lib/store.js';
import { createGuard } from '../lib/guard.js';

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

test('a moved broken file no longer blocks repeated saves', () => {
  const store = setUp(), file = store.fileOf('b'), moved = `${file}.moved`;
  const damaged = Buffer.from('{ broken\0data', 'utf8');
  fs.writeFileSync(file, damaged);
  store.load(file);
  assert.notEqual(store.failedSince(file), null);
  fs.renameSync(file, moved);

  assert.equal(store.save({ value: 1 }, file), true);
  assert.equal(store.failedSince(file), null);
  assert.equal(store.save({ value: 2 }, file), true);
  assert.deepEqual(fs.readFileSync(moved), damaged);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { value: 2 });
});

test('mayWrite clears only a missing failed file and does not inspect known states', () => {
  const stamps = new Map([['a', 'present'], ['b', 'present']]);
  let calls = 0;
  const guard = createGuard((file) => { calls++; return stamps.get(file); });
  assert.equal(guard.mayWrite('fresh'), true);
  assert.equal(calls, 0);
  guard.read('a', () => { throw Error('bad'); }, () => null);
  guard.read('b', () => { throw Error('bad'); }, () => null);
  const aFailure = guard.failedSince('a');
  assert.ok(aFailure);

  assert.equal(guard.mayWrite('a'), false);
  assert.equal(guard.failedSince('a'), aFailure);
  stamps.set('a', 'missing');
  assert.equal(guard.mayWrite('a'), true);
  assert.equal(guard.failedSince('a'), null);
  assert.equal(guard.mayWrite('a'), true);
  assert.ok(guard.failedSince('b'));
  assert.equal(guard.mayWrite('b'), false);
});

test('unknown stamps keep failed files blocked, and replace bypasses the stamp', () => {
  let mode = 'error';
  let calls = 0;
  const guard = createGuard(() => {
    calls++;
    if (mode === 'throw') throw Error('unknown');
    return mode;
  });
  guard.read('a', () => { throw Error('bad'); }, () => null);
  assert.equal(guard.mayWrite('a'), false);
  mode = 'throw';
  assert.equal(guard.mayWrite('a'), false);
  const beforeReplace = calls;
  assert.equal(guard.mayWrite('a', true), true);
  assert.equal(calls, beforeReplace);
  mode = 'missing';
  assert.equal(guard.mayWrite('a'), true);
  assert.equal(guard.failedSince('a'), null);
});
