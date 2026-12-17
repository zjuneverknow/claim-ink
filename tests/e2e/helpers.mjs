import { chromium } from 'playwright';
import { startServer } from '../../scripts/serve.mjs';

const ORIGIN = 'http://127.0.0.1';

/** True once the sample page has loaded its document data and rendered the claim cards. */
const booted = () => Boolean(document.getElementById('claim-ink-guide')?.shadowRoot?.querySelector('.ci-claim'));

/** Waits until the highlighted passage sits fully inside the reading area (scrolling is animated). */
const activePassageVisible = () => {
  const active = document.querySelector('.ci-passage--active');
  if (!active) return false;
  const passage = active.getBoundingClientRect();
  const area = document.getElementById('ci-reading').getBoundingClientRect();
  return passage.top >= area.top - 1 && passage.bottom <= area.bottom + 1;
};

/**
 * Starts the preview server and a real Chrome, opens a page, and hands it to `run`.
 * Fails the test if the page reported an uncaught exception or a console error, unless `allowErrors` is set
 * (used for the test that opens the files directly, where the browser is expected to block the scripts).
 */
export async function withBrowserPage(run, { path = '/pages/reader/study-1.html', viewport = { width: 1440, height: 900 }, open = true, allowErrors = false } = {}) {
  const server = await startServer();
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    const url = `${ORIGIN}:${server.port}${path}`;
    if (open) {
      await page.goto(url);
      await waitUntilBooted(page);
    }
    const result = await run({ page, context, browser, errors, url, waitUntilBooted });
    if (!allowErrors) assertNoErrors(errors);
    return result;
  } finally {
    await browser.close();
    await server.close();
  }
}

export async function waitUntilBooted(page) {
  await page.waitForFunction(booted, null, { timeout: 10000 });
}

export async function waitUntilPassageVisible(page) {
  await page.waitForFunction(activePassageVisible, null, { timeout: 5000 });
}

export function assertNoErrors(errors) {
  if (errors.length) throw new Error(`The page reported errors:\n${errors.join('\n')}`);
}
