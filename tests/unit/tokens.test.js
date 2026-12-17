import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOKENS as T } from '../../src/guide/tokens.js';

const luminance = hex => {
  const [r, g, b] = hex.match(/\w\w/g).map(channel => parseInt(channel, 16) / 255)
    .map(value => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

test('text tokens meet WCAG AA (4.5:1) on their backgrounds (CI11)', () => {
  for (const [fg, bg] of [[T.ink, T.panel], [T.ink2, T.panel], [T.muted, T.panel], [T.teal, T.panel], [T.teal, T.tealSoft],
    [T.amber, T.panel], [T.amber, T.amberSoft], [T.blue, T.panel], [T.blue, T.blueSoft], [T.ink, T.highlight],
    [T.paper, T.teal], [T.paper, T.ink], [T.ink, T.bg], [T.ink2, T.bg]]) {
    assert.ok(contrast(fg, bg) >= 4.5, `${fg} on ${bg} is ${contrast(fg, bg).toFixed(2)}:1`);
  }
});

test('control boundaries meet the 3:1 non-text minimum', () => {
  for (const token of [T.lineStrong, T.teal, T.amber, T.blue, T.focus]) {
    assert.ok(contrast(token, T.panel) >= 3, `${token} on panel is too faint`);
  }
});

test('the smallest text in the panel and on the page is at least 12px', () => {
  assert.ok(T.fontSmall >= 12);
  assert.ok(T.fontBody >= T.fontSmall);
});

test('reader.css stays in sync with the tokens it duplicates (CI04, CI11)', () => {
  const css = readFileSync(new URL('../../pages/reader/reader.css', import.meta.url), 'utf8');
  for (const [name, value] of [['ink', T.ink], ['ink-2', T.ink2], ['muted', T.muted], ['line', T.line], ['line-strong', T.lineStrong],
    ['bg', T.bg], ['teal', T.teal], ['teal-soft', T.tealSoft], ['blue', T.blue], ['blue-soft', T.blueSoft],
    ['highlight', T.highlight], ['focus', T.focus]]) {
    assert.ok(css.includes(`--ci-${name}: ${value};`), `reader.css is out of sync for --ci-${name}`);
  }
  assert.ok(css.includes(`--ci-panel-width: ${T.panelWidth}px;`));
  assert.ok(css.includes('grid-template-columns: minmax(0, 1fr) var(--ci-panel-width)'));
});
