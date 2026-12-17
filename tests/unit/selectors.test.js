import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allClaims, summarize, nextUnreviewed, currentSourceIndex } from '../../src/core/selectors.js';
import { initialState, reduce } from '../../src/core/store.js';
import { REVIEW } from '../../src/core/model.js';

const source = { passageId: 'p', section: 's', note: 'n' };
const doc = { topics: [{ id: 't1', title: 'T1', claims: [
  { id: 'a', sources: [source, { ...source, passageId: 'p2' }] },
  { id: 'b', sources: [source] },
  { id: 'c', sources: [] },
] }] };

test('summarize separates the system count from the personal counts', () => {
  let s = reduce(initialState('d'), { type: 'SET_REVIEW', claimId: 'a', review: REVIEW.CHECKED });
  s = reduce(s, { type: 'SET_REVIEW', claimId: 'c', review: REVIEW.ISSUE });
  assert.deepEqual(summarize(doc, s), { total: 3, withSources: 2, checked: 1, issue: 1, remaining: ['b'] });
});

test('nextUnreviewed wraps around and returns null when everything is marked', () => {
  const s = initialState('d');
  assert.equal(nextUnreviewed(doc, s), 'a');
  assert.equal(nextUnreviewed(doc, s, 'c'), 'a');
  const done = allClaims(doc).reduce((acc, c) => reduce(acc, { type: 'SET_REVIEW', claimId: c.id, review: REVIEW.CHECKED }), s);
  assert.equal(nextUnreviewed(doc, done), null);
});

test('currentSourceIndex never points past the last source', () => {
  const claim = allClaims(doc)[0];
  const s = reduce(initialState('d'), { type: 'SET_SOURCE', claimId: 'a', index: 5, count: claim.sources.length });
  assert.equal(currentSourceIndex(s, claim), claim.sources.length - 1);
});
