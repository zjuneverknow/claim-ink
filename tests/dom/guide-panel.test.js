import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { defineClaimInkGuide } from '../../src/guide/guide-panel.js';
import { initialState, reduce } from '../../src/core/store.js';
import { REVIEW } from '../../src/core/model.js';

const doc = JSON.parse(readFileSync(new URL('../../data/documents/study-1.json', import.meta.url), 'utf8'));
const open = reduce(initialState('study-1'), { type: 'SET_GUIDE', open: true });
const readPassage = () => 'The difference was statistically significant (β = 0.31, SE = 0.09, p < .01)';

const mounted = [];
// Removing the panel clears its message timer, so the test process does not wait for it.
afterEach(() => mounted.splice(0).forEach(host => host.remove()));

function mount(state) {
  const { window } = new JSDOM('<!doctype html><html><body></body></html>');
  defineClaimInkGuide(window);
  const host = window.document.createElement('claim-ink-guide');
  window.document.body.append(host);
  const actions = [];
  host.addEventListener('ci-dispatch', event => actions.push(event.detail));
  host.setDocument(doc, readPassage);
  host.setState(state);
  mounted.push(host);
  return { window, host, root: host.shadowRoot, actions };
}
const q = (root, selector) => root.querySelector(selector);

test('renders the header summary and one card per claim with actor-labeled statuses (CI01, F3, F5)', () => {
  const { root } = mount(open);
  assert.match(q(root, '.ci-summary').textContent, /系统：4\/5 条有候选出处/);
  assert.match(q(root, '.ci-summary').textContent, /你：0 条已对照/);
  assert.equal(root.querySelectorAll('.ci-claim').length, 5);
  assert.match(q(root, '[data-claim-id="a"] .ci-status--system').textContent, /系统：找到 3 处候选出处/);
  assert.match(q(root, '[data-claim-id="a"] .ci-status--personal').textContent, /你：未核对/);
  assert.match(q(root, '[data-claim-id="e"] .ci-status--system').textContent, /系统：未找到对应出处/);
});

test('clicking a card header dispatches TOGGLE_CLAIM and aria-expanded follows the state', () => {
  const { root, host, actions } = mount(open);
  q(root, '[data-action="toggle-claim"][data-claim-id="a"]').click();
  assert.deepEqual(actions, [{ type: 'TOGGLE_CLAIM', claimId: 'a' }]);
  host.setState(reduce(open, actions[0]));
  assert.equal(q(root, '[data-action="toggle-claim"][data-claim-id="a"]').getAttribute('aria-expanded'), 'true');
});

test('an expanded claim shows the source chips, the current excerpt and a locate button; a chip switches and jumps (CI06)', () => {
  const { root, actions } = mount(reduce(open, { type: 'OPEN_CLAIM', claimId: 'a' }));
  assert.equal(root.querySelectorAll('[data-claim-id="a"] .ci-source-chip').length, 3);
  assert.match(q(root, '[data-claim-id="a"] .ci-source-count').textContent, /出处 1\/3 · 研究结果/);
  assert.match(q(root, '[data-claim-id="a"] .ci-source-quote').textContent, /The difference was statistically significant/);
  q(root, '[data-action="set-source"][data-claim-id="a"][data-index="2"]').click();
  q(root, '[data-action="locate"][data-claim-id="a"]').click();
  assert.deepEqual(actions, [
    { type: 'SELECT_SOURCE', claimId: 'a', index: 2, count: 3 },
    { type: 'LOCATE', claimId: 'a' },
  ]);
});

test('qualifier notes only appear for sources the reader has actually opened (CI06)', () => {
  const fresh = mount(reduce(open, { type: 'OPEN_CLAIM', claimId: 'a' })).root;
  assert.equal(fresh.querySelectorAll('[data-claim-id="a"] .ci-notes li').length, 0);
  const seen = mount(reduce(reduce(open, { type: 'OPEN_CLAIM', claimId: 'a' }), { type: 'LOCATE', claimId: 'a' })).root;
  assert.equal(seen.querySelectorAll('[data-claim-id="a"] .ci-notes li').length, 1);
  assert.match(q(seen, '[data-claim-id="a"] .ci-notes li').textContent, /只报告了一次阅读后的即时回忆/);
});

test('the guidance text tells the reader what to compare, not which button to press (CI10)', () => {
  const { root } = mount(reduce(open, { type: 'OPEN_CLAIM', claimId: 'a' }));
  assert.match(q(root, '[data-claim-id="a"] .ci-explain').textContent, /对照时看/);
});

test('an unmatched claim explains the neutral state and offers next steps, but no fake source link (CI09)', () => {
  const { root, actions } = mount(reduce(open, { type: 'OPEN_CLAIM', claimId: 'e' }));
  const card = q(root, '[data-claim-id="e"]');
  assert.equal(card.querySelector('[data-action="locate"]'), null);
  assert.match(card.querySelector('.ci-unmatched').textContent, /未找到对应出处不等于论点错误/);
  assert.match(card.querySelector('.ci-unmatched').textContent, /接下来可以/);
  card.querySelector('[data-action="search-document"][data-claim-id="e"]').click();
  assert.deepEqual(actions, [{ type: 'SEARCH_DOCUMENT', claimId: 'e' }]);
});

test('a claim without sources cannot be marked as wording-checked (CI05)', () => {
  const { root } = mount(reduce(open, { type: 'OPEN_CLAIM', claimId: 'e' }));
  assert.equal(q(root, '[data-claim-id="e"] [data-review="checked"]').disabled, true);
  assert.match(q(root, '[data-claim-id="e"] .ci-actions').textContent, /没有可对照的出处/);
});

test('review buttons reflect state via aria-pressed; undo appears once a mark exists (CI01, CI12)', () => {
  const { root } = mount(reduce(reduce(open, { type: 'OPEN_CLAIM', claimId: 'a' }), { type: 'SET_REVIEW', claimId: 'a', review: REVIEW.ISSUE }));
  assert.equal(q(root, '[data-claim-id="a"] [data-review="issue"]').getAttribute('aria-pressed'), 'true');
  assert.equal(q(root, '[data-claim-id="a"] [data-review="checked"]').getAttribute('aria-pressed'), 'false');
  assert.equal(q(root, '[data-claim-id="a"] [data-action="undo-review"]').hidden, false);
  assert.match(q(root, '[data-claim-id="a"] .ci-status--personal').textContent, /你：发现问题/);
});

test('the return control is always present in the header and turns solid while a jump is active (CI03)', () => {
  const idle = mount(open).root;
  assert.equal(q(idle, '[data-action="return"]').hidden, false);
  assert.equal(q(idle, '.ci-root').hasAttribute('data-jumping'), false);
  const jumping = mount(reduce(open, { type: 'LOCATE', claimId: 'b' })).root;
  assert.equal(q(jumping, '.ci-root').hasAttribute('data-jumping'), true);
});

test('a toast with an action dispatches that action when clicked, and never lives inside the panel (CI12)', () => {
  const { window, host, actions } = mount(open);
  host.toast('已记录：发现问题', { label: '撤销', dispatch: { type: 'UNDO_REVIEW' } });
  const toastRoot = window.document.querySelector('claim-ink-toast').shadowRoot;
  assert.equal(q(toastRoot, '.ci-toast').hidden, false);
  assert.equal(host.shadowRoot.querySelector('.ci-toast'), null, 'the toast must not cover the panel controls');
  q(toastRoot, '[data-action="toast-action"]').click();
  assert.deepEqual(actions, [{ type: 'UNDO_REVIEW' }]);
});

test('Escape inside the panel asks to close the guide; Cmd+Z undoes only when there is a mark to undo', () => {
  const idle = mount(open);
  idle.root.querySelector('.ci-title-row').dispatchEvent(new idle.window.KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true }));
  assert.deepEqual(idle.actions, []);
  const marked = mount(reduce(open, { type: 'SET_REVIEW', claimId: 'a', review: REVIEW.CHECKED }));
  marked.root.querySelector('.ci-title-row').dispatchEvent(new marked.window.KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true }));
  marked.root.querySelector('.ci-title-row').dispatchEvent(new marked.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.deepEqual(marked.actions, [{ type: 'UNDO_REVIEW' }, { type: 'SET_GUIDE', open: false }]);
});

test('re-render keeps keyboard focus on the same control', () => {
  const { root, host } = mount(reduce(open, { type: 'OPEN_CLAIM', claimId: 'a' }));
  q(root, '[data-action="locate"][data-claim-id="a"]').focus();
  host.setState(reduce(reduce(open, { type: 'OPEN_CLAIM', claimId: 'a' }), { type: 'LOCATE', claimId: 'a' }));
  assert.equal(root.activeElement?.dataset.action, 'locate');
  assert.equal(root.activeElement?.dataset.claimId, 'a');
});

test('re-render keeps the list where the reader scrolled it', () => {
  const { root, host } = mount(open);
  const list = q(root, '.ci-scroll');
  list.scrollTop = 260;
  host.setState(reduce(open, { type: 'SET_REVIEW', claimId: 'e', review: REVIEW.ISSUE }));
  assert.equal(q(root, '.ci-scroll').scrollTop, 260, 'marking a claim must not throw the reader back to the top of the list');
});

test('clearing every mark needs a second click within a few seconds', () => {
  const { root, actions } = mount(reduce(open, { type: 'SET_REVIEW', claimId: 'a', review: REVIEW.CHECKED }));
  q(root, '[data-action="reset-reviews"]').click();
  assert.deepEqual(actions, []);
  assert.match(q(root, '[data-action="reset-reviews"]').textContent, /再点一次/);
  q(root, '[data-action="reset-reviews"]').click();
  assert.deepEqual(actions, [{ type: 'RESET_REVIEWS' }]);
});
