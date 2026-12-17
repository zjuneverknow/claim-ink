import { TOKENS as T } from './tokens.js';

/** Shadow-DOM stylesheet for <claim-ink-guide>. `:host { all: initial }` keeps host-page styles from leaking in. */
export const STYLES = `
:host { all: initial; position: relative; display: block; height: 100%; font: ${T.fontBody}px/1.5 ${T.font}; color: ${T.ink}; background: ${T.panel}; }
*, *::before, *::after { box-sizing: border-box; }
button { font: inherit; color: inherit; }
button:focus-visible { outline: 3px solid ${T.focus}; outline-offset: 2px; }
button:disabled { cursor: not-allowed; opacity: .55; }

.ci-root { display: flex; flex-direction: column; height: 100%; border-left: 1px solid ${T.line}; }

.ci-header { flex: none; padding: 14px 16px 12px; border-bottom: 1px solid ${T.line}; }
.ci-title-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ci-title { margin: 0; font-size: 16px; font-weight: 700; letter-spacing: -.01em; }
.ci-icon-btn { width: 32px; height: 32px; border: 0; border-radius: 8px; background: transparent; color: ${T.ink2}; font-size: 20px; line-height: 1; cursor: pointer; }
.ci-icon-btn:hover { background: ${T.bg}; }
.ci-subhead { margin: 4px 0 10px; font-size: ${T.fontSmall}px; color: ${T.muted}; }
.ci-summary { display: flex; flex-wrap: wrap; gap: 6px; }
.ci-chip { font-size: ${T.fontSmall}px; padding: 4px 9px; border-radius: 999px; background: ${T.bg}; color: ${T.ink2}; }
.ci-return-row { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; margin-top: 10px; }
.ci-return { min-height: 34px; padding: 4px 12px; border: 1px solid ${T.teal}; border-radius: 8px; background: ${T.tealSoft}; color: ${T.teal}; font-weight: 600; cursor: pointer; }
.ci-return:hover { background: #d4ebe3; }
.ci-root[data-jumping] .ci-return { background: ${T.teal}; color: ${T.paper}; }
.ci-link { min-height: 28px; padding: 2px 4px; border: 0; background: transparent; color: ${T.blue}; font-size: ${T.fontSmall}px; font-weight: 600; cursor: pointer; text-decoration: underline; text-underline-offset: 2px; }
.ci-link:disabled { color: ${T.muted}; text-decoration: none; cursor: default; }

.ci-scroll { flex: 1; min-height: 0; overflow: auto; padding: 12px 14px 20px; }
.ci-topic + .ci-topic { margin-top: 16px; padding-top: 14px; border-top: 1px solid ${T.line}; }
.ci-topic-title { margin: 0 0 2px; font-size: 13px; font-weight: 600; }
.ci-topic-subtitle { margin: 0 0 8px; font-size: ${T.fontSmall}px; color: ${T.muted}; }

.ci-claim { margin-bottom: 8px; border: 1px solid ${T.lineStrong}; border-radius: 10px; background: ${T.paper}; overflow: hidden; }
.ci-claim--active { border-color: ${T.blue}; box-shadow: 0 0 0 3px ${T.blueSoft}; }
.ci-claim-head { display: flex; gap: 8px; width: 100%; padding: 11px 12px; border: 0; background: none; text-align: left; cursor: pointer; }
.ci-claim-head:hover { background: ${T.bg}; }
.ci-chev { flex: none; padding-top: 3px; font-size: 10px; color: ${T.muted}; }
.ci-claim-main { display: block; flex: 1; min-width: 0; }
.ci-claim-label { display: block; font-size: ${T.fontSmall}px; color: ${T.muted}; }
.ci-claim-text { display: block; font-size: 13px; font-weight: 600; line-height: 1.55; }
.ci-states { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
.ci-status { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: ${T.fontSmall}px; line-height: 1.5; }
.ci-status-icon { flex: none; font-weight: 700; }
.ci-status--system { background: ${T.blueSoft}; color: ${T.blue}; }
.ci-status--unreviewed { background: ${T.bg}; color: ${T.ink2}; box-shadow: inset 0 0 0 1px ${T.line}; }
.ci-status--checked { background: ${T.tealSoft}; color: ${T.teal}; }
.ci-status--issue { background: ${T.amberSoft}; color: ${T.amber}; }

.ci-body { padding: 0 12px 12px 30px; }
.ci-explain { margin: 0 0 10px; font-size: 13px; line-height: 1.6; color: ${T.ink2}; }
.ci-source-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.ci-source-chip { min-height: 30px; padding: 3px 11px; border: 1px solid ${T.lineStrong}; border-radius: 999px; background: ${T.paper}; color: ${T.ink2}; font-size: ${T.fontSmall}px; font-weight: 600; cursor: pointer; }
.ci-source-chip:hover { border-color: ${T.teal}; color: ${T.teal}; }
.ci-source-chip[aria-pressed="true"] { border-color: ${T.teal}; background: ${T.tealSoft}; color: ${T.teal}; }
.ci-source-count { margin: 0 0 6px; font-size: ${T.fontSmall}px; font-weight: 600; }
.ci-source-quote { margin: 0 0 8px; padding: 8px 10px; border-left: 3px solid ${T.lineStrong}; border-radius: 6px; background: ${T.bg}; font: 13px/1.65 ${T.serif}; }
.ci-locate { min-height: 34px; padding: 4px 12px; border: 1px solid ${T.blue}; border-radius: 8px; background: ${T.blueSoft}; color: ${T.blue}; font-weight: 600; cursor: pointer; }
.ci-locate:hover { background: #dcebfd; }
.ci-notes { margin: 10px 0 0; padding: 8px 10px; border-radius: 8px; background: ${T.paper}; box-shadow: inset 0 0 0 1px ${T.line}; font-size: ${T.fontSmall}px; line-height: 1.6; color: ${T.ink2}; }
.ci-notes-title { margin: 0 0 2px; font-weight: 600; color: ${T.ink}; }
.ci-notes ul { margin: 0; padding-left: 18px; }

.ci-unmatched { margin: 0 0 10px; padding: 9px 11px; border-radius: 8px; background: ${T.bg}; font-size: 13px; line-height: 1.6; color: ${T.ink2}; }
.ci-unmatched p { margin: 0 0 6px; }
.ci-next-title { font-weight: 600; color: ${T.ink}; }

.ci-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 10px; }
.ci-action { min-height: 34px; padding: 4px 12px; border: 1px solid ${T.lineStrong}; border-radius: 8px; background: ${T.paper}; color: ${T.ink2}; font-weight: 600; cursor: pointer; }
.ci-action:hover:not(:disabled) { border-color: ${T.teal}; color: ${T.teal}; }
.ci-action[aria-pressed="true"] { border-color: ${T.teal}; background: ${T.tealSoft}; color: ${T.teal}; }
.ci-action--issue[aria-pressed="true"] { border-color: ${T.amber}; background: ${T.amberSoft}; color: ${T.amber}; }
.ci-action[hidden] { display: none; }
.ci-blocked { flex-basis: 100%; margin: 0; font-size: ${T.fontSmall}px; color: ${T.muted}; }

.ci-foot { flex: none; padding: 10px 16px 12px; border-top: 1px solid ${T.line}; font-size: ${T.fontSmall}px; line-height: 1.6; color: ${T.muted}; }
.ci-foot .ci-link { display: block; margin-top: 2px; padding: 2px 0; text-align: left; }

@media (prefers-reduced-motion: reduce) { * { scroll-behavior: auto !important; transition: none !important; animation: none !important; } }
`;

/**
 * Styles for <claim-ink-toast>, a sibling of the panel that floats over the bottom of the reading area.
 * Keeping feedback out of the panel means it never covers the review buttons the reader is about to use.
 */
export const TOAST_STYLES = `
:host { all: initial; position: fixed; left: calc(50% - var(--ci-shift, 0px)); bottom: 22px; z-index: 2147483647; transform: translateX(-50%); max-width: min(560px, calc(100vw - 32px)); font: ${T.fontBody}px/1.5 ${T.font}; color: ${T.paper}; }
*, *::before, *::after { box-sizing: border-box; }
.ci-toast { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; border-radius: 10px; background: ${T.ink}; font-size: 13px; line-height: 1.5; box-shadow: 0 6px 20px rgba(0, 0, 0, .22); }
.ci-toast[hidden] { display: none; }
.ci-toast-action { flex: none; min-height: 30px; padding: 2px 10px; border: 1px solid currentColor; border-radius: 8px; background: transparent; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
.ci-toast-action:focus-visible { outline: 3px solid ${T.focus}; outline-offset: 2px; }
`;
