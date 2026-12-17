import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { assertNoErrors, waitUntilBooted } from './helpers.mjs';

const extensionPath = fileURLToPath(new URL('../..', import.meta.url));

/**
 * Launches a browser with the unpacked extension loaded and a fresh profile.
 * Recent branded Chrome builds ignore --load-extension when started by automation, so the suite uses
 * Playwright's bundled Chromium (`npx playwright install chromium`), the configuration Playwright documents
 * for extension testing.
 */
async function withExtension(run) {
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    viewport: { width: 1440, height: 900 },
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker', { timeout: 15000 });
    const id = new URL(worker.url()).host;
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    const result = await run({ context, page, errors, id, worker });
    assertNoErrors(errors);
    return result;
  } finally {
    await context.close();
  }
}

test('the extension registers its service worker and runs a task flow on its own sample page', async () => {
  await withExtension(async ({ page, id }) => {
    await page.goto(`chrome-extension://${id}/pages/reader/index.html`);
    await page.locator('.ci-card').first().waitFor();
    await page.locator('.ci-card').first().click();
    await waitUntilBooted(page);
    assert.match(page.url(), /pages\/reader\/study-1\.html$/);

    await page.locator('#ci-guide-toggle').click();
    await page.locator('[data-action="toggle-claim"][data-claim-id="a"]').click();
    await page.locator('[data-action="set-source"][data-claim-id="a"][data-index="2"]').click();
    assert.equal(await page.locator('.ci-passage--active').getAttribute('data-ci-passage'), 'src-time');
    await page.locator('[data-claim-id="a"] [data-review="issue"]').click();
    assert.match(await page.locator('.ci-summary').textContent(), /你：0 条已对照 · 1 条发现问题/);

    // Marks live in chrome.storage and survive a reload of the extension page.
    await page.reload();
    await waitUntilBooted(page);
    await page.locator('#ci-guide-toggle').click();
    assert.match(await page.locator('.ci-summary').textContent(), /你：0 条已对照 · 1 条发现问题/);
  });
});

test('the popup opens the sample library in a new tab', async () => {
  await withExtension(async ({ context, page, id }) => {
    await page.goto(`chrome-extension://${id}/src/popup/popup.html`);
    const opened = context.waitForEvent('page');
    await page.locator('#open-library').click();
    const library = await opened;
    await library.locator('.ci-card').first().waitFor();
    assert.match(library.url(), /pages\/reader\/index\.html$/);
  });
});

test('the message sent by the toolbar and the shortcut toggles the guide on the tab it names', async () => {
  await withExtension(async ({ page, id, worker }) => {
    await page.bringToFront();
    await page.goto(`chrome-extension://${id}/pages/reader/study-1.html`);
    await waitUntilBooted(page);
    // A context never receives its own runtime message, so send it the way the service worker does.
    const tabId = await page.evaluate(() => new Promise(resolve => chrome.tabs.getCurrent(tab => resolve(tab.id))));
    await worker.evaluate(async target => {
      await chrome.runtime.sendMessage({ type: 'CI_TOGGLE_GUIDE', tabId: target });
    }, tabId);
    await page.locator('#ci-guide-toggle[aria-pressed="true"]').waitFor();
    assert.equal(await page.locator('#ci-guide-toggle').getAttribute('aria-pressed'), 'true');
  });
});
