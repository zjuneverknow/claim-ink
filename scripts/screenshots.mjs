import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

/** Walkthrough screenshots for the README. Run: npm run screenshots */
// [file name, control to click before capturing (or null), extra wait]
const STEPS = [
  ['01-default-reading', null],
  ['02-guide-open', '#ci-guide-toggle', 'toastHidden'],
  ['03-claim-expanded', '[data-action="toggle-claim"][data-claim-id="a"]', 'toastHidden'],
  ['04-passage-1-of-3-located', '[data-action="locate"][data-claim-id="a"]'],
  ['05-passage-3-of-3-and-notes', '[data-action="set-source"][data-claim-id="a"][data-index="2"]'],
  ['06-issue-flagged-with-undo', '[data-action="set-review"][data-claim-id="a"][data-review="issue"]'],
  ['07-unmatched-claim', '[data-action="toggle-claim"][data-claim-id="e"]', 'toastHidden'],
  ['08-returned-to-reading', '[data-action="return"]'],
];

const passageSettled = () => {
  const active = document.querySelector('.ci-passage--active');
  if (!active) return true;
  const passage = active.getBoundingClientRect();
  const area = document.getElementById('ci-reading').getBoundingClientRect();
  return passage.top >= area.top - 1 && passage.bottom <= area.bottom + 1;
};

const server = await startServer();
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`http://127.0.0.1:${server.port}/pages/reader/study-1.html`);
  await page.waitForFunction(() => Boolean(document.getElementById('claim-ink-guide')?.shadowRoot?.querySelector('.ci-claim')), null, { timeout: 10000 });
  mkdirSync('docs/screenshots', { recursive: true });
  for (const [name, selector, wait] of STEPS) {
    if (selector) {
      await page.locator(selector).first().click();
      await page.waitForFunction(passageSettled, null, { timeout: 5000 });
      if (wait === 'toastHidden') await page.locator('.ci-toast').waitFor({ state: 'hidden', timeout: 8000 });
      await page.waitForTimeout(300);
    }
    await page.screenshot({ path: `docs/screenshots/${name}.png` });
  }
  console.log(`Captured ${STEPS.length} screenshots to docs/screenshots`);
} finally {
  await browser.close();
  await server.close();
}
