import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createAnchoredDoc } from '../../src/documents/anchored-doc.js';

const BLOCKS = '.ci-paper > p, .ci-paper > h1, .ci-paper > h2, .ci-paper > .ci-abstract, .ci-paper > .ci-callout';

function load(onSearch) {
  const { window } = new JSDOM(readFileSync(new URL('../../pages/reader/study-1.html', import.meta.url), 'utf8'));
  const tops = new Map();
  window.Element.prototype.getBoundingClientRect = function () {
    const top = tops.get(this) ?? 0;
    return { top, bottom: top + 100, left: 0, right: 600, width: 600, height: 100 };
  };
  const { document } = window;
  const reading = document.getElementById('ci-reading');
  return {
    doc: createAnchoredDoc(window, { onSearch }), document, tops, reading,
    active: () => [...document.querySelectorAll('.ci-passage--active')].map(n => n.dataset.ciPassage),
  };
}

test('locate highlights exactly one passage and returns its text', () => {
  const { doc, active } = load();
  const result = doc.locate('src-a');
  assert.equal(result.ok, true);
  assert.match(result.text, /^The difference was statistically significant/);
  assert.deepEqual(active(), ['src-a']);
  doc.locate('src-time');
  assert.deepEqual(active(), ['src-time']);
});

test('locating a missing passage clears the old highlight and reports failure', () => {
  const { doc, active } = load();
  doc.locate('src-a');
  assert.deepEqual(doc.locate('nope'), { ok: false, text: '' });
  assert.deepEqual(active(), []);
});

test('readPassage returns text without touching the highlight', () => {
  const { doc, active } = load();
  assert.match(doc.readPassage('src-limit'), /single university/);
  assert.equal(doc.readPassage('nope'), null);
  assert.deepEqual(active(), []);
});

test('restorePosition brings back the block that was at the top when the point was captured', () => {
  const { doc, document, tops, reading } = load();
  const blocks = [...document.querySelectorAll(BLOCKS)];
  blocks.forEach((block, i) => tops.set(block, i < 3 ? -1000 : -20));   // the first three blocks have scrolled away
  reading.scrollTop = 500;
  const point = doc.capturePosition();
  assert.equal(point.element, blocks[3]);
  tops.set(blocks[3], -320);                                            // after the jump the block moved up by 300px
  assert.equal(doc.restorePosition(point), true);
  assert.equal(reading.scrollTop, 200);
});

test('search delegates to the page find helper and setGuide writes the html attribute', () => {
  const { doc, document } = load(query => (query === 'p < .01' ? 1 : 0));
  assert.equal(doc.search('p < .01'), 1);
  doc.setGuide(true);
  assert.equal(document.documentElement.dataset.ciGuide, 'open');
});
