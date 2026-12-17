# Claim Ink

**Check a summary against the document as you read.** Claim Ink is a desktop Chrome and Edge extension built by Graduate Team 8 for our HCI final project.

Suppose a summary says a reading guide improves long-term memory. The study measured recall immediately after reading. Claim Ink lets you move between the result, the sample description and the timing of the test, flag the overstatement, and return to the paragraph you were reading.

[Illustrated user guide (PDF)](docs/README.pdf) · [Screenshots](docs/screenshots/) · [Design decisions](docs/DECISIONS.md)

![The article beside the guide, with the measurement passage highlighted and three source notes visible for the first claim](docs/screenshots/comparison.png)

## Install and open the reader

Use desktop Chrome or Edge 102 or later. The reader works best at 1440 × 900 or larger. No build, account, API key or server is required.

1. Choose **Code → Download ZIP** on GitHub and extract the archive, or clone the repository. Keep the extracted folder in a permanent location.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge. Enable **Developer mode**.
3. Click **Load unpacked** and select the folder that directly contains [manifest.json](manifest.json).
4. Open **Claim Ink** from the browser's Extensions menu. Click **打开示例文档** (Open sample documents) and select *Rethinking Attention*.
5. Scroll to a paragraph you can recognize. Click **论点导览** (Claim guide) to open the [side panel](docs/screenshots/02-guide-open.png).

If you see an orange notice after opening an HTML file, launch the reader from the extension menu as in step 4. You can pin the icon for easier access.

## Try three checks

The controls are in Chinese. Each card shows the available source passages separately from your own review mark. A link tells you where to look. You decide how closely the wording matches.

### 1. Check one passage

Open **研究发现 02** (Finding 02) and select **查看原文** (View source). Compare the claim with the highlighted passage about readers who were less familiar with the topic. Select **已对照原文** (Checked against source) to record that you compared them. This mark records your action without certifying the claim. Select **返回阅读** (Return to reading) to restore your position and clear the highlight. [See the single-passage example](docs/screenshots/simple.png).

### 2. Compare three passages

Open **研究发现 01** (Finding 01). Inspect each passage in turn.

| Source control | What to look for |
| --- | --- |
| 研究结果 · Results | Which recall scores improved? |
| 样本与材料范围 · Sample and materials | The study covered one university and two subject areas. How broadly can the finding apply? |
| 测量时间 · Timing | The researchers measured immediate recall. What evidence would a claim about long-term memory need? |

Choose **发现问题** (Issue found) if the summary goes beyond the evidence. Leave this mark in place for the next check. [See the flagged claim](docs/screenshots/flagged.png).

### 3. Handle a missing source

Open **未匹配示例 05** (Unmatched example 05). There is no linked passage, so **已对照原文** is disabled. Use **查找** (Find) to search for `collaboration`. A search with no matches leaves the claim unresolved.

Select **标记待处理** (Mark for follow-up), then **撤销** (Undo). The earlier mark on Finding 01 remains. **返回阅读** takes you back to where you were before the first source jump. [See the unmatched card](docs/screenshots/07-unmatched-claim.png).

## Scope and storage

- The two fictional documents, *Rethinking Attention* and *Riverside Transit Authority: 2025 Accessibility Report*, each include five prewritten claims. The sample data simulates an AI summary and its candidate sources. The extension makes no calls to an AI service.
- The guide works offline on the bundled HTML documents. It cannot import PDFs or inspect other websites.
- The extension requests only the `storage` permission. Review marks persist separately for each document in `chrome.storage.local` in the current browser profile. Reloading resets the undo history and return position.
- Use **Ctrl+Shift+8** (**Command+Shift+8** on macOS) to toggle the guide on a sample document. If the shortcut is taken, check your browser's extension shortcuts.

## Development

The extension uses Manifest V3 and plain JavaScript. To run the tests, use Node.js 24, npm and desktop Google Chrome. From the repository root, run the following commands.

```sh
npm ci
npm test
npx playwright install chromium
npm run e2e
```

`npm test` runs the unit and DOM tests. The end-to-end suite runs the reader in Chrome and loads the unpacked extension in Playwright's Chromium. After editing the extension, reload it on the browser's extensions page and refresh the reader tab.

Run `npm run pack` with `tar.exe` on Windows or `zip` on macOS and Linux. It produces two files in `dist/`.

| Archive | Contents |
| --- | --- |
| `claim-ink-extension.zip` | The unpacked extension and illustrated user guide. Extract before loading. |
| `claim-ink-project.zip` | The extension plus the README, development notes, screenshots, scripts and tests. |

### Where to look in the code

- [Document data](data/documents/) and [reader pages](pages/reader/) pair each candidate's `passageId` with a `data-ci-passage` element in the document. The [document adapter](src/documents/) locates the corresponding text.
- [Core logic](src/core/) tracks review marks and navigation. The [application controller](src/app/) connects these actions to scrolling and storage. The [guide](src/guide/) renders the cards in a shadow DOM.
- The [popup](src/popup/) and [background service worker](src/background/) handle the extension entry points.
- [Development log](docs/DEVLOG.md) · [Design decisions](docs/DECISIONS.md) · [Usability findings and implementation changes](docs/TRACEABILITY.md) · [Automated tests](tests/)
