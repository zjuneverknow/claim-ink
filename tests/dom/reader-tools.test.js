import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createReaderTools } from '../../pages/reader/reader.js';

function load() {
  const { window } = new JSDOM(readFileSync(new URL('../../pages/reader/study-1.html', import.meta.url), 'utf8'));
  return window.document;
}

test('search highlights matching blocks and returns the hit count; clearing removes them', () => {
  const document = load();
  const tools = createReaderTools(document);
  assert.equal(tools.search('statistically significant'), 1);
  assert.equal(document.querySelectorAll('.search-hit').length, 1);
  assert.equal(tools.search('zzzz-no-such-word'), 0);
  assert.equal(tools.search(''), 0);
  assert.ok(tools.search('the') > 1);
  tools.clearSearch();
  assert.equal(document.querySelectorAll('.search-hit').length, 0);
});

test('zoom stays within 75%–150% and updates the label', () => {
  const document = load();
  createReaderTools(document);
  for (let i = 0; i < 12; i += 1) document.getElementById('ci-zoom-in').click();
  assert.equal(document.getElementById('ci-zoom-label').textContent, '150%');
  for (let i = 0; i < 12; i += 1) document.getElementById('ci-zoom-out').click();
  assert.equal(document.getElementById('ci-zoom-label').textContent, '75%');
});

test('the find box opens with focus in the input and closes with focus back on its toggle', () => {
  const document = load();
  createReaderTools(document);
  document.getElementById('ci-find-toggle').click();
  assert.equal(document.getElementById('ci-find-box').hidden, false);
  assert.equal(document.activeElement.id, 'ci-find-input');
  document.getElementById('ci-find-close').click();
  assert.equal(document.getElementById('ci-find-box').hidden, true);
  assert.equal(document.activeElement.id, 'ci-find-toggle');
});
