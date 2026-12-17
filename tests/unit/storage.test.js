import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStorage, memoryBackend, reviewsKey, sanitizeReviews } from '../../src/core/storage.js';

test('marks round-trip per document', async () => {
  const storage = createStorage(memoryBackend());
  await storage.saveReviews('study-1', { a: 'checked', b: 'issue' });
  await storage.saveReviews('study-2', { a: 'issue' });
  assert.deepEqual(await storage.loadReviews('study-1'), { a: 'checked', b: 'issue' });
  assert.deepEqual(await storage.loadReviews('study-2'), { a: 'issue' });
  assert.notEqual(reviewsKey('study-1'), reviewsKey('study-2'));
});

test('corrupted or unknown values are dropped instead of crashing the app', async () => {
  const backend = memoryBackend({ [reviewsKey('study-1')]: { a: 'approved', b: 'checked', c: 42 } });
  assert.deepEqual(await createStorage(backend).loadReviews('study-1'), { b: 'checked' });
  assert.deepEqual(sanitizeReviews(null), {});
  assert.deepEqual(sanitizeReviews(['checked']), {});
});
