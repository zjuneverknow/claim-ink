import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { defineClaimInkGuide } from '../../src/guide/guide-panel.js';
import { createAnchoredDoc } from '../../src/documents/anchored-doc.js';
import { createStorage, memoryBackend } from '../../src/core/storage.js';
import { createController } from '../../src/app/controller.js';
import { createT } from '../../src/guide/strings.js';
import { REVIEW } from '../../src/core/model.js';

const doc = JSON.parse(readFileSync(new URL('../../data/documents/study-1.json', import.meta.url), 'utf8'));
const html = readFileSync(new URL('../../pages/reader/study-1.html', import.meta.url), 'utf8');

const mounted = [];
// Removing the panel clears its message timer, so the test process does not wait for it.
afterEach(() => mounted.splice(0).forEach(host => host.remove()));

/** Loads the real sample page in jsdom. `shift` simulates the layout moving after a jump. */
async function setup(backend = memoryBackend()) {
  const { window } = new JSDOM(html);
  const { document } = window;
  const shift = { value: 0 };
  window.Element.prototype.getBoundingClientRect = function () {
    const top = this.id === 'ci-reading' ? 0 : shift.value;
    return { top, bottom: top + 2000, left: 0, right: 600, width: 600, height: 2000 };
  };
  defineClaimInkGuide(window);
  const reading = document.getElementById('ci-reading');
  const host = document.getElementById('claim-ink-guide');
  reading.scrollTop = 500;
  const controller = createController({
    doc, storage: createStorage(backend), adapter: createAnchoredDoc(window), host, strings: createT('zh'),
    toggleElement: document.getElementById('ci-guide-toggle'),
    locator: document.getElementById('ci-locator'),
    onSearch: () => 0,
  });
  await controller.start();
  mounted.push(host);
  return {
    controller, document, reading, shift, host, storage: createStorage(backend),
    active: () => document.querySelector('.ci-passage--active')?.dataset.ciPassage ?? null,
    toast: () => document.querySelector('claim-ink-toast')?.shadowRoot.querySelector('.ci-toast').textContent ?? '',
    locator: () => document.getElementById('ci-locator'),
  };
}

test('moderate task flow (H03 → H07, H08): three passages, flag the overstatement, undo, return (H16)', async () => {
  const { controller, active, document, reading, shift, toast, locator } = await setup();
  await controller.dispatch({ type: 'SET_GUIDE', open: true });
  assert.equal(document.documentElement.dataset.ciGuide, 'open');
  assert.equal(document.getElementById('ci-guide-toggle').getAttribute('aria-pressed'), 'true');
  await controller.dispatch({ type: 'OPEN_CLAIM', claimId: 'a' });
  await controller.dispatch({ type: 'LOCATE', claimId: 'a' });
  assert.equal(active(), 'src-a');
  assert.match(locator().textContent, /核对中：研究发现 01 · 出处 1\/3/);
  assert.equal(locator().hidden, false);
  shift.value = -300;                                             // the jump moved the layout up
  await controller.dispatch({ type: 'SELECT_SOURCE', claimId: 'a', index: 1, count: 3 });
  await controller.dispatch({ type: 'SELECT_SOURCE', claimId: 'a', index: 2, count: 3 });
  assert.equal(active(), 'src-time');
  assert.match(locator().textContent, /出处 3\/3 · 测量时间/);
  assert.equal(controller.getState().seenSources.a.length, 3);
  await controller.dispatch({ type: 'SET_REVIEW', claimId: 'a', review: REVIEW.ISSUE });
  assert.match(toast(), /已记录：发现问题/);
  assert.equal(controller.getState().reviews.a, REVIEW.ISSUE);
  assert.equal(active(), 'src-time', 'marking does not end the inspection');
  await controller.dispatch({ type: 'UNDO_REVIEW' });
  assert.equal(controller.getState().reviews.a, undefined);
  assert.match(toast(), /已撤销/);
  await controller.dispatch({ type: 'RETURN' });
  assert.equal(active(), null);
  assert.equal(reading.scrollTop, 200);
  assert.equal(locator().hidden, true);
});

test('simple task flow (H01 → H11, H16): inspect a bounded claim, mark wording checked, return', async () => {
  const { controller, active, toast } = await setup();
  await controller.dispatch({ type: 'SET_GUIDE', open: true });
  await controller.dispatch({ type: 'OPEN_CLAIM', claimId: 'b' });
  await controller.dispatch({ type: 'LOCATE', claimId: 'b' });
  assert.equal(active(), 'src-b');
  await controller.dispatch({ type: 'SET_REVIEW', claimId: 'b', review: REVIEW.CHECKED });
  assert.match(toast(), /已记录：已对照原文/);
  await controller.dispatch({ type: 'RETURN' });
  assert.equal(active(), null);
  assert.equal(controller.getState().reviews.b, REVIEW.CHECKED, 'the review mark outlives the return');
});

test('complex task flow (H12 → H14): missing source, guidance, mark, undo, close returns focus to the toggle', async () => {
  const { controller, document, host, toast } = await setup();
  await controller.dispatch({ type: 'SET_GUIDE', open: true });
  await controller.dispatch({ type: 'OPEN_CLAIM', claimId: 'e' });
  assert.match(host.shadowRoot.textContent, /未找到对应出处不等于论点错误/);
  assert.equal(host.shadowRoot.querySelector('[data-claim-id="e"] [data-review="checked"]').disabled, true);
  await controller.dispatch({ type: 'SEARCH_DOCUMENT', claimId: 'e' });
  assert.match(toast(), /原文中没有找到「collaboration」/);
  await controller.dispatch({ type: 'SET_REVIEW', claimId: 'e', review: REVIEW.ISSUE });
  assert.equal(controller.getState().reviews.e, REVIEW.ISSUE);
  await controller.dispatch({ type: 'UNDO_REVIEW' });
  assert.equal(controller.getState().reviews.e, undefined);
  await controller.dispatch({ type: 'SET_GUIDE', open: false });
  assert.equal(document.documentElement.dataset.ciGuide, 'closed');
  assert.equal(document.getElementById('ci-guide-toggle').getAttribute('aria-pressed'), 'false');
  assert.equal(document.activeElement.id, 'ci-guide-toggle');
});

test('closing the guide while inspecting also returns to the reading position and clears the highlight', async () => {
  const { controller, active, document } = await setup();
  await controller.dispatch({ type: 'SET_GUIDE', open: true });
  await controller.dispatch({ type: 'LOCATE', claimId: 'b' });
  assert.equal(active(), 'src-b');
  await controller.dispatch({ type: 'SET_GUIDE', open: false });
  assert.equal(active(), null);
  assert.equal(document.getElementById('ci-locator').hidden, true);
});

test('marks persist per document and are restored on start', async () => {
  const backend = memoryBackend();
  const first = await setup(backend);
  await first.controller.dispatch({ type: 'SET_REVIEW', claimId: 'b', review: REVIEW.CHECKED });
  assert.deepEqual(await first.storage.loadReviews('study-1'), { b: 'checked' });
  const second = await setup(backend);
  assert.equal(second.controller.getState().reviews.b, REVIEW.CHECKED);
  assert.match(second.host.shadowRoot.querySelector('[data-claim-id="b"] .ci-status--personal').textContent, /已对照原文/);
});

test('closing the guide without any jump leaves the reading position alone', async () => {
  const { controller, reading } = await setup();
  await controller.dispatch({ type: 'SET_GUIDE', open: true });
  await controller.dispatch({ type: 'SET_GUIDE', open: false });
  assert.equal(reading.scrollTop, 500);
});

test('next-unreviewed opens the following unmarked claim and reports when all are marked (F5, F6)', async () => {
  const { controller, toast } = await setup();
  await controller.dispatch({ type: 'SET_GUIDE', open: true });
  await controller.dispatch({ type: 'SET_REVIEW', claimId: 'a', review: REVIEW.CHECKED });
  await controller.dispatch({ type: 'NEXT_UNREVIEWED' });
  assert.deepEqual(controller.getState().openClaims, ['b']);
  for (const claimId of ['b', 'c', 'd', 'e']) await controller.dispatch({ type: 'SET_REVIEW', claimId, review: REVIEW.CHECKED });
  await controller.dispatch({ type: 'NEXT_UNREVIEWED' });
  assert.match(toast(), /全部论点已有标记/);
});
