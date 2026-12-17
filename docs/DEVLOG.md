# Development log — Claim Ink functional application

This log follows the build in order. Each entry says what was done, why, and what went wrong and had to be fixed. It is deliberately undated: it records the sequence and content of the work, not a calendar.

## 1. Reviewing the starting point

The input was the October demonstration, `claim-reader-demo.html`: one self-contained page with a fake article and a "论点导览" sidebar. It already had the core interaction — claim cards, candidate sources with previous / next arrows, a jump that highlights the passage, a personal mark that is separate from the system status, and a return to the reading position.

What it lacked for the final application:

- It was a single hard-coded page; marks were lost on reload and it only worked on that page.
- Several controls were disabled placeholders (thumbnails, annotation).
- Of the twelve issues from the Assignment 2 heuristic evaluation, three had no confirmed resolution (CI04 title mismatch, CI09 missing-source guidance, CI11 accessibility at native size) and the rest were only partly handled.
- It was not an extension.

## 2. Scope

In: the three complete task flows of the prototype (simple, moderate, complex), the twelve heuristic issues, persistence of marks, keyboard accessibility, the extension packaging, and a README. Out: PDF annotation, a real AI extractor, publishing to a store, second sample document and arbitrary-web-page support unless time allowed.

## 3. Architecture

The code is split so that everything with logic can be tested without a browser:

- `src/core` — a pure reducer over a single state object, selectors on top of it, and a storage layer with an injectable backend.
- `src/documents` — an adapter that knows how to capture and restore the reading position and how to highlight a passage.
- `src/guide` — the `<claim-ink-guide>` custom element. It renders from `(document, state)` and reports every click outward as a store action; it owns no state.
- `src/app` — a controller that applies actions and owns the side effects: scrolling, highlighting, messages, persistence, focus.

The sample document is ordinary HTML inside the extension. Its pages avoid extension-only APIs apart from storage, which is what lets the automated suite drive them outside a packaged extension as well (decision D2).

## 4. State machine first

The reducer was written test-first. It owns the rules that matter for correctness: closing the guide releases the active passage and the return point; the first jump records a reading position; `history` makes every mark reversible; every change gets a new `nonce` so a repeated action shows a message again.

Two rules changed while the build went on:

- `SELECT_SOURCE` was added so that choosing a source chip switches and jumps as one step, the way the October demo behaved.
- `RESET_REVIEWS` first looked at the undo history to decide whether there was anything to clear. Marks restored from storage have no history, so after a reload the "clear all" button was disabled and the action was a no-op. It now looks at the marks themselves, and a test covers the restored case.

## 5. Sample document and adapter

The five claims of the demo were ported unchanged (three passages, one passage, two passages, one passage, no match). Each source gained a `note` with its qualifier, each claim gained a `prompt` that says what to compare, and the unmatched claim gained a search term.

A fixture test loads every document listed in `data/documents/index.json` and checks that ids are unique, every source points at a passage that exists, and the title in the header equals the document title (CI04).

The first real-browser run showed that the article was too short to scroll, which made "return to reading" invisible in a demonstration. Introduction, related work and method sections and a table were added, so a jump now travels a real distance.

A second sample document was added once the core worked: a short fictional public report whose claims turn on what a figure actually measures. It exercises the same five cases (three passages, two passages, one passage, one passage, no match) and shows that marks are kept per document. Adding it required no code, only content, because the fixture test loops over the document catalogue.

## 6. Panel

The panel re-draws completely on every state change. Three things had to be handled by hand because of that, and each one produced a bug that a test or a screenshot caught:

- **Focus.** The focused control is identified by its action, claim, index and review value, and focus is restored after the re-draw. Without this, a keyboard user lost their place after every click.
- **Scroll.** The scroll container is re-created on each draw. At first the list jumped back to the top whenever a mark was made on a card low in the list. The scroll offset is now carried over, and an end-to-end test acts on the fourth card and checks the position.
- **Boot.** The first version of the scroll fix assumed the container exists. Before the document data arrives it does not, and the error stopped the page from starting at all. The code now checks for it.

The class extends `HTMLElement` through the window that registers it, because a top-level reference to `HTMLElement` breaks in the Node test runner. The page's find helper had the same problem with `NodeFilter` and now reads it from `document.defaultView`.

## 7. Controller

The controller holds the only side effects. It captures the reading position right before the first jump and restores it when the jump ends or the guide closes; it updates the "核对中" bar in the document area; it turns state changes into messages; and it saves marks whenever they change. It also re-captures and restores the position when the guide opens or closes, because re-flowing the text must not move the reader.

A test loads the real sample page in jsdom and walks all three task flows through the controller, including undo, persistence across a restart, and focus returning to the toolbar button when the guide closes.

## 8. First end-to-end run

Running the flows in Chrome found three problems that jsdom could not:

- **A 404 crashed the local test server.** Headers were written before the file was read. The file is read first now, and `/` redirects to the library so that relative paths resolve.
- **"Clear all" after a reload** — see entry 4.
- **The reading-position test** used an offset close to the end of the document, where a jump changes nothing. The test was corrected; the document was lengthened (entry 5).

## 9. Accessibility audit

axe-core was run on the state with the most interface visible: guide open, two claims expanded, one passage located.

- *Scrollable region not keyboard accessible (serious).* The claim list could be scrolled with the mouse only. It is now a focusable region with a label.
- *Content outside landmarks (moderate).* The "核对中" bar sat outside every landmark. It and the reading area are now inside `<main>`.
- The reading area itself had `tabindex="-1"`, which makes it focusable only from script. It now has `tabindex="0"`, so a keyboard user reaches the document first and the panel second.

The design tokens were checked numerically: every text colour meets 4.5:1 on its background, control boundaries meet 3:1, and the smallest text is 12 px. A test keeps the page stylesheet in sync with the tokens. Keyboard-only runs of the moderate and complex flows are part of the end-to-end suite.

Final result: no serious, critical or moderate violations.

## 10. Looking at the screenshots

Automated checks said everything was fine, but the captured screenshots showed the header and toolbar pushed off the top of the window after a jump. The panel's natural height was growing the grid row, so the whole page scrolled instead of the reading area. The row is now pinned to the container's height, and a regression test asserts that the page never scrolls and that the toolbar, the panel header and the panel bottom stay inside the window.

The same screenshots showed the feedback message covering the review buttons at the bottom of the panel. Messages now float over the bottom of the reading area (decision D7). Moving them introduced a new bug: a click inside the new element's shadow tree is re-targeted at its host, so the listener on the host could not see the button. It listens on the shadow root now.

## 11. Opening the files by double-click

The project root used to hold an `index.html` that only forwarded to the document library. Checked what happens when someone double-clicks it: the browser forwards to the library and then blocks the scripts, leaving a page with no documents and no explanation. The same happened on the sample-document pages, where the guide button would have done nothing.

Two changes followed. The redirect page was removed, because it was the only HTML file at the root and it made the project look like a single-page demo. And every page now carries a short notice that is visible by default and is hidden by the script once the page runs properly. Opened inside the extension the notice never appears; opened directly, it says that Claim Ink is an extension and how to load it. An end-to-end test opens the pages over `file://` and checks that the notice is there.

The same question settled how the application is presented. An earlier draft of the README offered the sample pages as a web page "for reviewers who cannot load an extension". That was dropped: Claim Ink is delivered and documented as an extension only (decision D2).

## 12. Extension packaging

The extension is Manifest V3 with a single permission (`storage`). The service worker only forwards the keyboard command; the sample pages register the receiver. The popup opens the sample library and offers a toggle for the tab that is currently a sample page.

Icons are rendered from one SVG by a script, after a first attempt with headless Chrome's screenshot flag produced blank images.

Verifying the extension took the longest of any step. Recent branded Chrome builds ignore `--load-extension` when the browser is started by automation, and the extensions page stayed empty. Loading through the debugging protocol also failed for an unrelated reason: extension pages only exist in the browser's default context, not in the fresh context the test had created. The suite now runs the extension tests on Playwright's bundled Chromium, which is the configuration Playwright documents for extensions. Three tests cover it: the service worker registers and a flow runs on the extension's own page with marks surviving a reload, the popup opens the library in a new tab, and the message sent by the service worker toggles the guide on the tab it names.

## 13. Final verification

- 59 unit and DOM tests pass.
- 19 end-to-end tests pass in a real browser: three task flows by mouse and by keyboard, reading-position restore, layout invariants, list scroll preservation, persistence, the two-step clear and per-document isolation of marks, the library page and the second document, the notice shown when files are opened directly, the axe scan, and the packaged extension.
- The screenshots in `docs/screenshots/` were captured from the final build and reviewed by eye.

One last measurement showed the unit and DOM suite taking seven and a half seconds, although the tests themselves finish almost instantly: a six-second message timer was left running after each test and kept the process alive. The panel now clears that timer when it is removed from the page, and the suite finishes in about a second.

## 14. Not done, and why

- **No new user test was run.** The assignment makes additional testing optional. The build was checked against the findings of the two paper-prototype sessions and by automated accessibility checks, not by new participants.
- **Arbitrary web pages.** The guide opens on the bundled sample pages. Overlaying it on any web page would need simulated extraction and text-range highlighting, which was judged too risky for the time available.
- **PDF** remains out of reach for an extension in the browser's built-in viewer.
- **Visual alignment with the Figma file** was done against the prototype's description and the October demo's styling, not frame by frame.
