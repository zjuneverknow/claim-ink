import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withBrowserPage, waitUntilBooted, waitUntilPassageVisible } from './helpers.mjs';

const activePassage = page => page.locator('.ci-passage--active');
const panelFocus = page => page.evaluate(() => {
  const el = document.getElementById('claim-ink-guide').shadowRoot.activeElement;
  return { action: el?.dataset.action ?? null, review: el?.dataset.review ?? null, claimId: el?.dataset.claimId ?? null };
});

async function press(page, selector, key = 'Enter') {
  await page.focus(selector);
  await page.keyboard.press(key);
}

test('the moderate task flow can be completed with the keyboard alone', async () => {
  await withBrowserPage(async ({ page }) => {
    await page.focus('#ci-guide-toggle');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#ci-guide-toggle').getAttribute('aria-pressed'), 'true');

    await press(page, '[data-action="toggle-claim"][data-claim-id="a"]');
    assert.equal(await page.locator('[data-action="toggle-claim"][data-claim-id="a"]').getAttribute('aria-expanded'), 'true');

    await press(page, '[data-action="locate"][data-claim-id="a"]');
    assert.equal(await activePassage(page).count(), 1);
    await press(page, '[data-action="set-source"][data-claim-id="a"][data-index="2"]');
    assert.equal(await activePassage(page).getAttribute('data-ci-passage'), 'src-time');
    await waitUntilPassageVisible(page);

    await press(page, '[data-action="set-review"][data-claim-id="a"][data-review="issue"]', 'Space');
    assert.equal(await page.locator('[data-claim-id="a"] [data-review="issue"]').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await panelFocus(page), { action: 'set-review', review: 'issue', claimId: 'a' }, 'focus stays on the control after the re-render');

    await press(page, '[data-action="toast-action"]');
    assert.equal(await page.locator('[data-claim-id="a"] [data-action="undo-review"]').isHidden(), true);

    await press(page, '[data-action="set-review"][data-claim-id="a"][data-review="checked"]');
    assert.match(await page.locator('[data-claim-id="a"] .ci-status--personal').textContent(), /已对照原文/);
    await page.keyboard.press('Control+z');
    assert.match(await page.locator('[data-claim-id="a"] .ci-status--personal').textContent(), /你：未核对/, 'Ctrl/Cmd+Z undoes inside the panel');

    await press(page, '[data-action="return"]');
    assert.equal(await activePassage(page).count(), 0);

    await press(page, '[data-action="close-guide"]', 'Escape');
    assert.equal(await page.locator('#ci-guide-toggle').getAttribute('aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'ci-guide-toggle', 'focus goes back to the toolbar toggle');
  });
});

test('the complex task flow can be completed with the keyboard alone', async () => {
  await withBrowserPage(async ({ page }) => {
    await page.focus('#ci-guide-toggle');
    await page.keyboard.press('Enter');
    await press(page, '[data-action="next-unreviewed"]');
    assert.equal(await page.locator('[data-action="toggle-claim"][data-claim-id="a"]').getAttribute('aria-expanded'), 'true');
    assert.deepEqual(await panelFocus(page), { action: 'toggle-claim', review: null, claimId: 'a' }, 'focus moves to the claim it opened');

    await press(page, '[data-action="toggle-claim"][data-claim-id="e"]');
    await press(page, '[data-action="search-document"][data-claim-id="e"]');
    assert.match(await page.locator('.ci-toast').textContent(), /原文中没有找到「collaboration」/);
    await press(page, '[data-action="set-review"][data-claim-id="e"][data-review="issue"]', 'Space');
    assert.match(await page.locator('[data-claim-id="e"] .ci-status--personal').textContent(), /已标记待处理/);
    await press(page, '[data-action="undo-review"][data-claim-id="e"]');
    assert.match(await page.locator('[data-claim-id="e"] .ci-status--personal').textContent(), /你：未核对/);
  });
});

test('keyboard focus is always visible, on the page and inside the panel', async () => {
  await withBrowserPage(async ({ page }) => {
    await page.reload();
    await waitUntilBooted(page);
    await page.keyboard.press('Tab');                                   // first control of the toolbar
    const ring = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement);
      return { id: document.activeElement.id, width: parseFloat(style.outlineWidth), style: style.outlineStyle };
    });
    assert.equal(ring.id, 'ci-find-toggle');
    assert.ok(ring.width >= 2 && ring.style !== 'none', `focus ring is ${ring.width}px ${ring.style}`);

    await page.focus('#ci-guide-toggle');
    await page.keyboard.press('Enter');                                 // open the guide
    await page.keyboard.press('Tab');                                    // the document itself comes first
    const readingRing = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement);
      return { id: document.activeElement.id, width: parseFloat(style.outlineWidth), style: style.outlineStyle };
    });
    assert.equal(readingRing.id, 'ci-reading', 'the scrollable reading area is reachable by keyboard');
    assert.ok(readingRing.width >= 2 && readingRing.style !== 'none', `focus ring is ${readingRing.width}px ${readingRing.style}`);

    await page.keyboard.press('Tab');                                    // then the first control of the panel
    const panelRing = await page.evaluate(() => {
      const el = document.getElementById('claim-ink-guide').shadowRoot.activeElement;
      const style = getComputedStyle(el);
      return { action: el?.dataset.action ?? null, width: parseFloat(style.outlineWidth), style: style.outlineStyle };
    });
    assert.equal(panelRing.action, 'close-guide');
    assert.ok(panelRing.width >= 2 && panelRing.style !== 'none', `focus ring is ${panelRing.width}px ${panelRing.style}`);
  });
});
