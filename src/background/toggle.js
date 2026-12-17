/**
 * Asks the Claim Ink page in the active tab to toggle its guide.
 * Resolves false when nothing is listening (the active tab is not a Claim Ink sample page).
 * Uses runtime messaging because the sample pages are extension pages, not content-script hosts.
 */
export async function toggleGuideOnActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return false;
  return chrome.runtime.sendMessage({ type: 'CI_TOGGLE_GUIDE', tabId: tab.id }).then(() => true, () => false);
}

export async function openLibrary() {
  await chrome.tabs.create({ url: chrome.runtime.getURL('pages/reader/index.html') });
}

export function isSamplePage(tab) {
  return Boolean(tab?.url?.startsWith(chrome.runtime.getURL('pages/reader/')));
}
