# Traceability — evaluation findings to implementation to check

Every usability issue from the Assignment 2 heuristic evaluation (CI01–CI12), every design priority from the paper-prototype sessions (F1–F6), and every task flow of the prototype, with where the application addresses it and how that is verified.

Run `npm test` for the unit and DOM checks and `npm run e2e` for the browser checks.

## Heuristic evaluation issues

| ID | Issue in Assignment 2 | What the application does | Verified by |
|---|---|---|---|
| CI01 / H1 | Weak distinction between personal review states | Each state has its own icon (○ ✓ !), its own words and its own colour; never colour alone | `guide-panel.test.js` — review buttons and badges; screenshot 06 |
| CI02 / H2 | "Reviewed" does not communicate its meaning | Renamed to "已对照原文" (wording checked); the panel footer states that having read the source does not mean the claim holds | `guide-panel.test.js` — header and badge text; README glossary |
| CI03 / H3 | Return action is hard to discover during checking | Return is always in the panel header and turns solid while a passage is open; the bar above the document has its own return button; `Esc` also returns and closes | `controller.test.js` — all three flows; `flows.test.js` — moderate flow uses the bar's button; `keyboard.test.js` |
| CI04 / H4 | Reader header and displayed paper title differ | The bundled HTML title and reader header match the title in the document data | `documents.test.js` compares all three values |
| CI05 / H5 | A positive mark may imply support for an unmatched claim | "已对照原文" is disabled for a claim without sources, with an inline reason; only "标记待处理" is available | `guide-panel.test.js` — claim without sources cannot be marked checked; `controller.test.js` — complex flow |
| CI06 / H6 | Sequential passages require remembering qualifications | Every candidate source is a directly clickable chip; the qualifier of each passage the reader opened stays listed on the card | `guide-panel.test.js` — notes appear only for opened sources; `flows.test.js` — three notes after three passages |
| CI07 / H7 | Neutral highlight gives weak location feedback | Yellow highlight with an outer ring and a short pulse, passage centred in view, message naming the source and its section; reduced-motion preference respected | `flows.test.js` — passage visible after locating; screenshots 04 and 05 |
| CI08 / H8 | Nested panels compete with the main decision sequence | One flat card: prompt, chips, excerpt, locate button, notes and actions on the same level | Screenshot 05 |
| CI09 / H9 | Missing-source state gives limited next-step guidance | The unmatched card explains that no source does not mean "wrong" and lists what to do next, including a one-click search of the document for the claim's key term | `guide-panel.test.js` and `flows.test.js` — complex flow |
| CI10 / H10 | Guidance explains controls more than evidence comparison | Each claim carries a `prompt` that says what to compare (scope, sample, measurement, time) instead of describing buttons | `guide-panel.test.js` — guidance text; `documents.test.js` — every claim has a prompt |
| CI11 / H11 | Secondary labels need accessibility checks at native size | The tests check text sizes, contrast and focus. The axe-core scan checks for moderate, serious and critical violations with two cards expanded and one passage located. | `tokens.test.js`, `keyboard.test.js`, `a11y.test.js` |
| CI12 / H3 | Undo is understated relative to the judgment action | Every mark shows a message with an "撤销" button; the card keeps a "撤销标记" button; `Ctrl/Cmd+Z` works inside the panel | `guide-panel.test.js` — message action; `controller.test.js` — undo in every flow; `keyboard.test.js` |

## Paper-prototype design priorities

| ID | Observed difficulty | What the application does | Verified by |
|---|---|---|---|
| F1 | Guide entry looked like part of the document | A labelled toggle in the toolbar; the panel has its own surface and border | Screenshot 02 |
| F2 | Source 1/3 was confused with claim paging | The bar above the document always names the claim being checked and which of its sources is open; the active card is outlined | `controller.test.js` — "核对中" bar text; `flows.test.js` |
| F3 | Implied endorsement | The system status is neutral ("候选出处") in blue; judgements are prefixed "你：" | `guide-panel.test.js` — actor-labelled statuses |
| F4 | Fear that opening a source would reject or change the mark | The locating message states that it only opens context and does not change the mark | `strings.js` — `toastLocated`; `controller.test.js` — marking keeps the passage highlighted |
| F5 | Judgement terms varied; unfinished state was invisible | Every badge carries "系统：" or "你："; the header always shows how many claims are left and offers the next one | `guide-panel.test.js`; `controller.test.js` — next unreviewed |
| F6 | Progress fraction was hard to interpret | Local feedback for every change, a remaining count in the header, and a return bookmark that is always available | `controller.test.js` |

## Task flows of the high-fidelity prototype

| Flow | Prototype states | Implemented as | Verified by |
|---|---|---|---|
| Simple: inspect one bounded claim | H01 → H02 → H10 → H11 → H16 | Open guide, expand 研究发现 02, view source, mark wording checked, return | `controller.test.js` and `flows.test.js` — simple flow |
| Moderate: compare three passages, flag, undo | H03 → H04 → H05 → H06 → H07, H08 | Expand 研究发现 01, locate, switch sources 2/3 and 3/3, flag an issue, undo, return | `controller.test.js`, `flows.test.js`, `keyboard.test.js` — moderate flow |
| Complex: unmatched source, reversible decision | H12 → H13 → H14 | Expand 未匹配示例 05, read guidance, search the document, flag, undo, close | `controller.test.js`, `flows.test.js`, `keyboard.test.js` — complex flow |
| Personal states across claims | H17 – H19 | Marks are per claim, persisted per document, shown on each card and in the header summary | `controller.test.js` — persistence; `flows.test.js` — reload and clear |

## What is deliberately different from the prototype

- A claim with no source cannot be marked "wording checked" (CI05).
- The source carousel became directly clickable chips (CI06).
- Secondary text is larger and higher-contrast than in the prototype (CI11).
- Marks persist across sessions; the prototype reset on reload.
- The demonstration-only controls (page thumbnails, annotation) were removed instead of being shown disabled.
