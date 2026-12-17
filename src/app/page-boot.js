import { defineClaimInkGuide } from '../guide/guide-panel.js';
import { createAnchoredDoc } from '../documents/anchored-doc.js';
import { createController } from './controller.js';
import { createStorage, pickBackend } from '../core/storage.js';
import { createT } from '../guide/strings.js';
import { createReaderTools } from '../../pages/reader/reader.js';

/** Entry point of a sample-document page inside the extension. */
async function boot() {
  const html = document.documentElement;
  const doc = await (await fetch(new URL(`../../data/documents/${html.dataset.ciDocument}.json`, import.meta.url))).json();
  const tools = createReaderTools(document);
  defineClaimInkGuide();
  const toggle = document.getElementById('ci-guide-toggle');

  // Only present on extension pages: lets the toolbar icon and the keyboard shortcut toggle this tab's guide.
  // Registered before the document loads so a message sent right after navigation is not dropped.
  if (globalThis.chrome?.runtime?.onMessage) {
    let myTabId = null;
    chrome.tabs.getCurrent(tab => { myTabId = tab?.id ?? null; });
    chrome.runtime.onMessage.addListener(message => {
      if (message?.type === 'CI_TOGGLE_GUIDE' && message.tabId === myTabId) toggle.click();
    });
  }

  const controller = createController({
    doc,
    adapter: createAnchoredDoc(window),
    storage: createStorage(pickBackend()),
    host: document.getElementById('claim-ink-guide'),
    strings: createT(localStorage.getItem('ci:lang') ?? 'zh'),
    toggleElement: toggle,
    locator: document.getElementById('ci-locator'),
    onSearch: tools.search,
  });
  await controller.start();
  // The script is running, so the page was opened the right way and the "did you double-click?" guidance can go.
  document.querySelector('[data-ci-static-warning]')?.setAttribute('hidden', '');

  const setGuide = open => controller.dispatch({ type: 'SET_GUIDE', open });
  toggle.addEventListener('click', () => setGuide(!controller.getState().guideOpen));
  document.getElementById('ci-locator-return').addEventListener('click', () => controller.dispatch({ type: 'RETURN' }));
}

boot().catch(error => {
  console.error(error);
  const node = document.getElementById('ci-boot-error');
  if (node) {
    node.textContent = '文档数据没有加载成功。请通过扩展或本地服务器打开本页，不要直接双击 HTML 文件。';
    node.hidden = false;
  }
});
