import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { withBrowserPage, waitUntilBooted, waitUntilPassageVisible } from './helpers.mjs';

const projectPath = fileURLToPath(new URL('../..', import.meta.url));
const activePassage = page => page.locator('.ci-passage--active');

test('default reading: the guide starts closed and the document is plain reading', async () => {
  await withBrowserPage(async ({ page }) => {
    assert.equal(await page.locator('#ci-guide-toggle').getAttribute('aria-pressed'), 'false');
    assert.equal(await page.locator('claim-ink-guide').isHidden(), true);
    assert.equal(await activePassage(page).count(), 0);
    assert.equal(await page.locator('[data-ci-static-warning]').isHidden(), true, 'no "did you double-click?" guidance when the page is opened properly');
    assert.match(await page.locator('#ci-doc-title').textContent(), /Rethinking Attention/);
  });
});

test('simple task flow: open the guide, inspect a bounded claim, mark it checked, return to reading', async () => {
  await withBrowserPage(async ({ page }) => {
    await page.locator('#ci-guide-toggle').click();
    assert.equal(await page.locator('#ci-guide-toggle').getAttribute('aria-pressed'), 'true');
    // The panel takes width next to the document instead of covering it.
    const [paper, panel] = await Promise.all([page.locator('#ci-paper').boundingBox(), page.locator('claim-ink-guide').boundingBox()]);
    assert.ok(panel.x >= paper.x + paper.width - 1, `panel (x=${panel.x}) covers the paper (right edge ${paper.x + paper.width})`);

    await page.locator('[data-action="toggle-claim"][data-claim-id="b"]').click();
    assert.equal(await page.locator('[data-claim-id="b"] .ci-source-chip').count(), 1);
    assert.match(await page.locator('[data-claim-id="b"] .ci-source-quote').textContent(), /Readers who reported higher prior familiarity/);

    await page.locator('[data-action="locate"][data-claim-id="b"]').click();
    assert.equal(await activePassage(page).getAttribute('data-ci-passage'), 'src-b');
    await waitUntilPassageVisible(page);
    assert.match(await page.locator('#ci-locator').textContent(), /核对中：研究发现 02 · 出处 1\/1 · 主题熟悉程度/);
    assert.match(await page.locator('.ci-toast').textContent(), /已定位：出处 1\/1 · 主题熟悉程度/);

    await page.locator('[data-claim-id="b"] [data-review="checked"]').click();
    assert.equal(await page.locator('[data-claim-id="b"] [data-review="checked"]').getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('[data-claim-id="b"] .ci-status--personal').textContent(), /你：已对照原文/);
    assert.match(await page.locator('[data-claim-id="b"] .ci-status--system').textContent(), /系统：找到 1 处候选出处/);
    assert.match(await page.locator('.ci-summary').textContent(), /你：1 条已对照/);
    assert.equal(await activePassage(page).count(), 1, 'marking does not end the inspection');

    await page.locator('[data-action="return"]').click();
    assert.equal(await activePassage(page).count(), 0);
    assert.equal(await page.locator('#ci-locator').isHidden(), true);
    assert.match(await page.locator('[data-claim-id="b"] .ci-status--personal').textContent(), /你：已对照原文/, 'the mark outlives the return');
  });
});

test('moderate task flow: compare three passages, flag the overstatement, undo, return', async () => {
  await withBrowserPage(async ({ page }) => {
    await page.locator('#ci-guide-toggle').click();
    await page.locator('[data-action="toggle-claim"][data-claim-id="a"]').click();
    assert.equal(await page.locator('[data-claim-id="a"] .ci-source-chip').count(), 3);

    await page.locator('[data-action="locate"][data-claim-id="a"]').click();
    assert.equal(await activePassage(page).getAttribute('data-ci-passage'), 'src-a');
    await waitUntilPassageVisible(page);

    // Choosing a source chip switches the excerpt and jumps to that passage right away.
    await page.locator('[data-action="set-source"][data-claim-id="a"][data-index="1"]').click();
    assert.equal(await activePassage(page).getAttribute('data-ci-passage'), 'src-limit');
    assert.match(await page.locator('[data-claim-id="a"] .ci-source-count').textContent(), /出处 2\/3 · 样本与材料范围/);
    await page.locator('[data-action="set-source"][data-claim-id="a"][data-index="2"]').click();
    assert.equal(await activePassage(page).getAttribute('data-ci-passage'), 'src-time');
    await waitUntilPassageVisible(page);
    // Qualifiers of every passage the reader opened stay listed on the card.
    assert.equal(await page.locator('[data-claim-id="a"] .ci-notes li').count(), 3);

    await page.locator('[data-claim-id="a"] [data-review="issue"]').click();
    assert.equal(await page.locator('[data-claim-id="a"] [data-review="issue"]').getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('[data-claim-id="a"] .ci-status--system').textContent(), /系统：找到 3 处候选出处/, 'the system status never changes');
    assert.match(await page.locator('.ci-toast').textContent(), /已记录：发现问题/);

    await page.locator('[data-action="toast-action"]').click();
    assert.equal(await page.locator('[data-claim-id="a"] [data-action="undo-review"]').isHidden(), true);
    assert.match(await page.locator('[data-claim-id="a"] .ci-status--personal').textContent(), /你：未核对/);

    // The "return to reading" control is also available in the document area, where the reader is looking.
    await page.locator('#ci-locator-return').click();
    assert.equal(await activePassage(page).count(), 0);
    assert.equal(await page.locator('#ci-locator').isHidden(), true);
  });
});

test('returning restores the reading position that was on screen before the first jump', async () => {
  await withBrowserPage(async ({ page }) => {
    const reading = page.locator('#ci-reading');
    await reading.evaluate(node => node.scrollTo({ top: 80, behavior: 'instant' }));
    await page.waitForTimeout(300);
    const before = await reading.evaluate(node => node.scrollTop);
    await page.locator('#ci-guide-toggle').click();
    await page.locator('[data-action="toggle-claim"][data-claim-id="a"]').click();
    await page.locator('[data-action="set-source"][data-claim-id="a"][data-index="2"]').click();
    await waitUntilPassageVisible(page);
    const during = await reading.evaluate(node => node.scrollTop);
    assert.notEqual(during, before);
    await page.locator('[data-action="return"]').click();
    await page.waitForFunction(y => Math.abs(document.getElementById('ci-reading').scrollTop - y) < 6, before, { timeout: 5000 });
  });
});

test('only the reading area scrolls: the header, the toolbar and the panel header stay on screen', async () => {
  await withBrowserPage(async ({ page }) => {
    await page.locator('#ci-guide-toggle').click();
    await page.locator('[data-action="toggle-claim"][data-claim-id="a"]').click();
    await page.locator('[data-action="toggle-claim"][data-claim-id="e"]').click();
    await page.locator('[data-action="set-source"][data-claim-id="a"][data-index="2"]').click();
    await waitUntilPassageVisible(page);
    const layout = await page.evaluate(() => ({
      scrollY: window.scrollY,
      pageOverflows: document.documentElement.scrollHeight > window.innerHeight,
      toolbarBottom: document.querySelector('.ci-toolbar').getBoundingClientRect().bottom,
      panelTitleTop: document.getElementById('claim-ink-guide').shadowRoot.querySelector('.ci-title').getBoundingClientRect().top,
      panelBottom: document.getElementById('claim-ink-guide').getBoundingClientRect().bottom,
      viewport: window.innerHeight,
    }));
    assert.equal(layout.scrollY, 0, 'the page itself must not scroll');
    assert.equal(layout.pageOverflows, false, 'the page must not be taller than the window');
    assert.ok(layout.toolbarBottom <= layout.viewport && layout.toolbarBottom > 0, `toolbar bottom is ${layout.toolbarBottom}`);
    assert.ok(layout.panelTitleTop >= layout.toolbarBottom, 'the panel header starts below the toolbar');
    assert.ok(layout.panelBottom <= layout.viewport + 1, `the panel ends at ${layout.panelBottom}`);
  });
});

test('the complex task flow: an unmatched claim explains itself, offers next steps, and stays reversible', async () => {
  await withBrowserPage(async ({ page }) => {
    await page.locator('#ci-guide-toggle').click();
    await page.locator('[data-action="toggle-claim"][data-claim-id="e"]').click();
    const card = page.locator('[data-claim-id="e"]');
    assert.equal(await card.locator('[data-action="locate"]').count(), 0, 'no fake source link');
    assert.equal(await card.locator('[data-review="checked"]').isDisabled(), true);
    assert.match(await card.locator('.ci-unmatched').textContent(), /未找到对应出处不等于论点错误/);
    assert.match(await card.locator('.ci-unmatched').textContent(), /接下来可以/);
    assert.match(await card.locator('.ci-status--system').textContent(), /系统：未找到对应出处/);

    await card.locator('[data-action="search-document"]').click();
    assert.match(await page.locator('.ci-toast').textContent(), /原文中没有找到「collaboration」/);

    await card.locator('[data-review="issue"]').click();
    assert.match(await card.locator('.ci-status--personal').textContent(), /你：已标记待处理/);
    await card.locator('[data-action="undo-review"]').click();
    assert.match(await card.locator('.ci-status--personal').textContent(), /你：未核对/);
    assert.match(await card.locator('.ci-status--system').textContent(), /系统：未找到对应出处/);

    await page.locator('[data-action="close-guide"]').click();
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'ci-guide-toggle');
  });
});

test('acting on a claim low in the list does not throw the reader back to the top', async () => {
  await withBrowserPage(async ({ page }) => {
    await page.locator('#ci-guide-toggle').click();
    await page.locator('[data-action="toggle-claim"][data-claim-id="a"]').click();   // makes the list longer than the panel
    await page.locator('[data-action="toggle-claim"][data-claim-id="d"]').click();   // expands a lower claim
    const list = page.locator('.ci-scroll');
    const button = page.locator('[data-claim-id="d"] [data-review="checked"]');
    await button.scrollIntoViewIfNeeded();                                          // the reader scrolls to the buttons
    const before = await list.evaluate(node => node.scrollTop);
    assert.ok(before > 0, 'the list is scrolled down to the claim');
    await button.click();
    const after = await list.evaluate(node => node.scrollTop);
    assert.ok(Math.abs(after - before) < 2, `list jumped from ${before} to ${after}`);
    assert.match(await page.locator('[data-claim-id="d"] .ci-status--personal').textContent(), /你：已对照原文/);
  });
});

test('marks survive a reload and "clear all" needs two clicks', async () => {
  await withBrowserPage(async ({ page }) => {
    await page.locator('#ci-guide-toggle').click();
    await page.locator('[data-action="toggle-claim"][data-claim-id="b"]').click();
    await page.locator('[data-claim-id="b"] [data-review="checked"]').click();
    await page.reload();
    await waitUntilBooted(page);
    await page.locator('#ci-guide-toggle').click();
    assert.match(await page.locator('.ci-summary').textContent(), /你：1 条已对照/);
    assert.equal(await page.locator('[data-claim-id="b"] .ci-status--personal').textContent().then(text => /已对照原文/.test(text)), true);

    await page.locator('[data-action="reset-reviews"]').click();
    assert.match(await page.locator('.ci-summary').textContent(), /你：1 条已对照/, 'the first click only arms the button');
    await page.locator('[data-action="reset-reviews"]').click();
    assert.match(await page.locator('.ci-summary').textContent(), /你：0 条已对照 · 0 条发现问题/);
    await page.reload();
    await waitUntilBooted(page);
    await page.locator('#ci-guide-toggle').click();
    assert.match(await page.locator('.ci-summary').textContent(), /你：0 条已对照 · 0 条发现问题/);
  });
});

test('the library page lists the sample documents', async () => {
  await withBrowserPage(async ({ page, url }) => {
    await page.goto(url);
    await page.locator('.ci-card').first().waitFor();
    assert.equal(await page.locator('[data-ci-static-warning]').isHidden(), true);
    assert.match(page.url(), /pages\/reader\/index\.html$/);
    assert.equal(await page.locator('.ci-card').count(), 2);
    assert.match(await page.locator('.ci-card').first().textContent(), /Rethinking Attention/);
    await page.locator('.ci-card').first().click();
    await waitUntilBooted(page);
    assert.match(await page.locator('#ci-doc-title').textContent(), /Rethinking Attention/);
  }, { path: '/', open: false });
});

test('opening the files directly (double-click, file://) explains what to do instead of showing an empty page', async () => {
  await withBrowserPage(async ({ page }) => {
    await page.goto(`file://${projectPath}/pages/reader/index.html`);
    await page.locator('[data-ci-static-warning]').waitFor();
    assert.match(await page.locator('[data-ci-static-warning]').innerText(), /加载已解压的扩展程序/);
    assert.equal(await page.locator('.ci-card').count(), 0, 'outside the extension the documents cannot load, so the guidance has to carry the page');

    await page.goto(`file://${projectPath}/pages/reader/study-1.html`);
    assert.equal(await page.locator('[data-ci-static-warning]').isVisible(), true);
    assert.match(await page.locator('[data-ci-static-warning]').innerText(), /README/);
  }, { open: false, allowErrors: true });
});

test('the second sample document works too, and its marks are kept apart from the first document', async () => {
  await withBrowserPage(async ({ page }) => {
    await page.locator('#ci-guide-toggle').click();
    await page.locator('[data-action="toggle-claim"][data-claim-id="b"]').click();
    await page.locator('[data-claim-id="b"] [data-review="checked"]').click();
  }, { path: '/pages/reader/report-1.html' });
  await withBrowserPage(async ({ page }) => {
    await page.locator('#ci-guide-toggle').click();
    assert.match(await page.locator('[data-claim-id="b"] .ci-status--personal').textContent(), /你：未核对/, 'study-1 has its own marks');
    assert.match(await page.locator('.ci-summary').textContent(), /你：0 条已对照/);
  });
});
