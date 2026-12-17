# Decision records — Claim Ink functional application

Each record gives the context, the decision, the alternatives that were considered, and what the decision costs. Records are listed in the order the decisions were made; no dates are attached to this log.

## D1 — Browser extension with an in-page docked panel

**Context.** The October demonstration was a single HTML page that simulated a reader with a claim sidebar. The final application had to turn it into something a reader actually uses, and the team chose a browser extension because checking a summary happens in the browser, next to whatever is being read.

**Decision.** Build a Chrome / Edge extension whose panel docks into the page on the right, so the document keeps its width and is never covered. The panel is a custom element with a Shadow DOM so that page styles cannot leak into it.

**Alternatives.**
- *Chrome's native Side Panel API.* Rejected: only recent Chromium versions support it, the layout no longer matches the high-fidelity prototype, and the panel would need message passing to reach the page.
- *Package the old demo page unchanged.* Rejected: it would be a web page in an extension wrapper, and would not address any of the evaluation findings.

**Consequences.** The layout matches the prototype. Host-page styling is isolated. The page code does not depend on the extension APIs except for storage (see D2).

## D2 — Delivered as an extension only

**Context.** The sample document pages are ordinary HTML pages, so they could also be served by a static file server. An early draft of the README offered that as a second way to run the application, for reviewers who might not load an unpacked extension.

**Decision.** Claim Ink is presented and delivered as a Chrome / Edge extension only. The documentation gives a single installation path, "Load unpacked"; there is no web-page form.

**Why.** The brief was to turn a single-file HTML demonstration into a working application. Listing a web page as an alternative made the result read as if the demonstration had never been upgraded, and it invited reviewers to judge a reduced form without the toolbar icon, the popup and the keyboard shortcut.

**What is kept on purpose.** The page code still avoids extension-only APIs apart from storage, and it uses `chrome.storage` when it is available. That lets the automated end-to-end suite drive the same pages over a local server, which is quicker to set up than a packaged browser for every test. The packaged extension has its own end-to-end tests as well.

## D3 — No framework and no bundler

**Context.** One developer, a short build window, and a panel with roughly a dozen interactive controls.

**Decision.** Native ES modules, a hand-written custom element, and Node's built-in test runner. jsdom, Playwright and axe-core are development dependencies only.

**Alternatives.** A component framework with a bundler would give a more convenient rendering model, at the price of a toolchain that has to be installed and kept working for every reviewer and teammate.

**Consequences.** The extension is loaded straight from the source folder; nothing has to be compiled. Rendering is a full re-draw of the panel on each state change, which required care to keep scroll position and keyboard focus (see the development log).

## D4 — Pre-authored sample data, no AI service

**Context.** The prototype's value is the checking interaction, not the quality of an extractor. The brief explicitly allows simulated data and services.

**Decision.** Claims and candidate sources for the sample document are authored in a JSON file; passages are marked in the document with `data-ci-passage` attributes. Excerpts are read from the live document, so they can never go stale. Nothing is fetched at run time.

**Consequences.** The application works offline and behaves identically on every run. The panel header, the page and the README all state that no AI service is called.

## D5 — A claim without a source cannot be "wording checked"

**Context.** Heuristic issue CI05: a positive review mark on an unmatched claim can be read as endorsement.

**Decision.** When the system found no source, "✓ 已对照原文" is disabled with an inline explanation, and the only personal action is "标记待处理". The combined badge keeps the unresolved evidence visible ("系统：未找到对应出处 · 你：已标记待处理").

**Consequences.** The dangerous combination of states can no longer be created. The complex task flow of the prototype is unchanged, since it only uses the flag and its undo.

## D6 — Source chips switch and jump in one step

**Context.** The October demo already switched to a passage when the reader stepped through sources; the heuristic evaluation asked for direct access instead of a carousel.

**Decision.** Every candidate source is an always-visible chip. Clicking a chip selects that source *and* scrolls to it, and the qualifiers of each opened passage accumulate on the card.

**Consequences.** The reader does not have to remember qualifiers from earlier passages (CI06). The state machine keeps a separate `SET_SOURCE` action for cases that should not scroll.

## D7 — Feedback messages float over the document, not over the panel

**Context.** The first build showed toast messages at the bottom of the panel, where they covered the review buttons for six seconds after every jump.

**Decision.** Messages are rendered by a sibling element positioned at the bottom of the reading area, shifted so that they stay clear of the panel. The "撤销" action on a message dispatches through the panel so the controller sees one event type.

**Consequences.** The reader can mark a claim immediately after locating a passage.

## D8 — Clearing all marks asks for a second click

**Context.** Marks persist across sessions, so "clear everything" is destructive. A native confirmation dialog is inconsistent with the rest of the interface and awkward for keyboard users.

**Decision.** The first click changes the button's label to "再点一次，确认清除全部标记" for four seconds; the second click performs the reset.

## D9 — Test strategy

**Context.** The grading criteria look for complete task flows, appropriate system responses and addressed usability issues, all of which regress easily in hand-written UI code.

**Decision.** Three layers. Pure logic (state machine, selectors, storage) is tested with `node --test` and no dependencies. Panel and controller behaviour is tested in jsdom against the real sample page. The three task flows, keyboard-only use, layout invariants, persistence, accessibility (axe-core) and the packaged extension are tested end-to-end in a real browser.

**Consequence found during the build.** Recent branded Chrome builds ignore `--load-extension` when started by automation, so the extension tests run on Playwright's bundled Chromium.

## D10 — Chinese interface, English documentation

**Context.** The high-fidelity prototype and the paper test materials are in Chinese; the course and its reviewers work in English.

**Decision.** Keep the interface in Chinese to stay aligned with the prototype, keep every string in one file, and give the README an English glossary of all labels.
