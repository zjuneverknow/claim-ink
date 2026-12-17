import { test } from 'node:test';
import assert from 'node:assert/strict';
import AxeBuilder from '@axe-core/playwright';
import { withBrowserPage } from './helpers.mjs';

/** Runs axe-core on the page in the state where the most UI is visible: guide open, two claims expanded, one passage located. */
async function scan(page) {
  await page.locator('#ci-guide-toggle').click();
  await page.locator('[data-action="toggle-claim"][data-claim-id="a"]').click();
  await page.locator('[data-action="locate"][data-claim-id="a"]').click();
  await page.locator('[data-action="toggle-claim"][data-claim-id="e"]').click();
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, targets: v.nodes.map(n => n.target.join(' › ')) }));
}

test('no serious or critical accessibility violations (axe-core, includes colour contrast)', async () => {
  const violations = await withBrowserPage(({ page }) => scan(page));
  const blocking = violations.filter(v => ['serious', 'critical'].includes(v.impact));
  assert.deepEqual(blocking, [], JSON.stringify(violations, null, 2));
});

test('no moderate accessibility violations either', async () => {
  const violations = await withBrowserPage(({ page }) => scan(page));
  const moderate = violations.filter(v => v.impact === 'moderate');
  assert.deepEqual(moderate, [], JSON.stringify(violations, null, 2));
});
