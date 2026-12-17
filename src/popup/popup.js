import { isSamplePage, openLibrary, toggleGuideOnActiveTab } from '../background/toggle.js';

document.getElementById('open-library').addEventListener('click', () => openLibrary());

const togglePage = document.getElementById('toggle-page');
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
togglePage.hidden = !isSamplePage(tab);
togglePage.addEventListener('click', async () => {
  await toggleGuideOnActiveTab();
  window.close();
});
