import { openLibrary, toggleGuideOnActiveTab } from './toggle.js';

// Keyboard shortcut: toggle the guide on the active sample page; otherwise open the sample library.
chrome.commands.onCommand.addListener(async command => {
  if (command !== 'toggle-guide') return;
  if (!(await toggleGuideOnActiveTab())) await openLibrary();
});
