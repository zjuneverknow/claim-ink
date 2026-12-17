import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, reduce } from '../../src/core/store.js';
import { REVIEW } from '../../src/core/model.js';

const open = reduce(initialState('study-1'), { type: 'SET_GUIDE', open: true });

test('initial state: guide closed, nothing marked, no jump', () => {
  const s = initialState('study-1');
  assert.equal(s.guideOpen, false);
  assert.deepEqual(s.reviews, {});
  assert.equal(s.jumpCount, 0);
  assert.equal(s.activeClaimId, null);
});

test('closing the guide releases the active claim and the jump count', () => {
  const closed = reduce(reduce(open, { type: 'LOCATE', claimId: 'a' }), { type: 'SET_GUIDE', open: false });
  assert.equal(closed.guideOpen, false);
  assert.equal(closed.activeClaimId, null);
  assert.equal(closed.jumpCount, 0);
  assert.equal(reduce(closed, { type: 'SET_GUIDE', open: false }), closed);
});

test('TOGGLE_CLAIM expands then collapses a claim', () => {
  const expanded = reduce(open, { type: 'TOGGLE_CLAIM', claimId: 'a' });
  assert.deepEqual(expanded.openClaims, ['a']);
  assert.deepEqual(reduce(expanded, { type: 'TOGGLE_CLAIM', claimId: 'a' }).openClaims, []);
});

test('LOCATE counts jumps and remembers which sources were seen', () => {
  let s = reduce(open, { type: 'LOCATE', claimId: 'a' });
  s = reduce(s, { type: 'SET_SOURCE', claimId: 'a', index: 2, count: 3 });
  s = reduce(s, { type: 'LOCATE', claimId: 'a' });
  assert.equal(s.jumpCount, 2);
  assert.equal(s.activeClaimId, 'a');
  assert.deepEqual(s.seenSources.a, [0, 2]);
  assert.equal(s.lastAction.type, 'LOCATED');
  assert.equal(s.lastAction.index, 2);
});

test('SET_SOURCE clamps to the available sources', () => {
  assert.equal(reduce(open, { type: 'SET_SOURCE', claimId: 'a', index: 9, count: 3 }).sourceIndex.a, 2);
  assert.equal(reduce(open, { type: 'SET_SOURCE', claimId: 'a', index: -1, count: 3 }).sourceIndex.a ?? 0, 0);
});

test('SELECT_SOURCE switches the source and jumps there in one step', () => {
  const s = reduce(open, { type: 'SELECT_SOURCE', claimId: 'a', index: 1, count: 3 });
  assert.equal(s.sourceIndex.a, 1);
  assert.equal(s.jumpCount, 1);
  assert.deepEqual(s.seenSources.a, [1]);
  assert.equal(s.lastAction.type, 'LOCATED');
  assert.equal(s.lastAction.index, 1);
});

test('RETURN releases the jump; a second RETURN is a no-op', () => {
  const returned = reduce(reduce(open, { type: 'LOCATE', claimId: 'a' }), { type: 'RETURN' });
  assert.equal(returned.jumpCount, 0);
  assert.equal(returned.activeClaimId, null);
  assert.equal(returned.lastAction.type, 'RETURNED');
  assert.equal(reduce(returned, { type: 'RETURN' }), returned);
});

test('SET_REVIEW records a mark; UNDO_REVIEW walks history back to unreviewed', () => {
  let s = reduce(open, { type: 'SET_REVIEW', claimId: 'a', review: REVIEW.CHECKED });
  s = reduce(s, { type: 'SET_REVIEW', claimId: 'a', review: REVIEW.ISSUE });
  assert.equal(s.reviews.a, REVIEW.ISSUE);
  assert.equal(s.history.length, 2);
  s = reduce(s, { type: 'UNDO_REVIEW' });
  assert.equal(s.reviews.a, REVIEW.CHECKED);
  s = reduce(s, { type: 'UNDO_REVIEW' });
  assert.equal(s.reviews.a, undefined);
  assert.equal(s.lastAction.type, 'UNDONE');
  assert.equal(s.lastAction.previous, REVIEW.CHECKED);
  assert.equal(reduce(s, { type: 'UNDO_REVIEW' }), s);
});

test('setting the same review again changes nothing', () => {
  const once = reduce(open, { type: 'SET_REVIEW', claimId: 'b', review: REVIEW.ISSUE });
  assert.equal(reduce(once, { type: 'SET_REVIEW', claimId: 'b', review: REVIEW.ISSUE }), once);
});

test('RESET_REVIEWS clears marks and history', () => {
  const s = reduce(reduce(open, { type: 'SET_REVIEW', claimId: 'a', review: REVIEW.CHECKED }), { type: 'RESET_REVIEWS' });
  assert.deepEqual(s.reviews, {});
  assert.deepEqual(s.history, []);
});

test('RESET_REVIEWS also clears marks restored from storage, which come without history', () => {
  const restored = { ...open, reviews: { a: REVIEW.CHECKED } };
  const s = reduce(restored, { type: 'RESET_REVIEWS' });
  assert.deepEqual(s.reviews, {});
  assert.equal(s.lastAction.type, 'RESET');
  assert.equal(reduce(open, { type: 'RESET_REVIEWS' }), open, 'nothing to clear is a no-op');
});

test('every state change gets a fresh nonce so toasts can repeat', () => {
  const a = reduce(open, { type: 'LOCATE', claimId: 'a' });
  assert.equal(reduce(a, { type: 'LOCATE', claimId: 'a' }).lastAction.nonce, a.lastAction.nonce + 1);
});
