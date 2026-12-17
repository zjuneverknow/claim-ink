import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

/** Renders assets/icons/icon.svg into the four PNG sizes listed in manifest.json. Run: npm run icons */
const svg = readFileSync(new URL('../assets/icons/icon.svg', import.meta.url));
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const size of [16, 32, 48, 128]) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent(
      `<style>html,body{margin:0;background:transparent}img{display:block;width:${size}px;height:${size}px}</style>` +
      `<img alt="" src="data:image/svg+xml;base64,${svg.toString('base64')}">`,
    );
    await page.locator('img').evaluate(img => img.decode());
    await page.screenshot({ path: fileURLToPath(new URL(`../assets/icons/icon${size}.png`, import.meta.url)), omitBackground: true });
    await page.close();
  }
  console.log('Wrote assets/icons/icon{16,32,48,128}.png');
} finally {
  await browser.close();
}
