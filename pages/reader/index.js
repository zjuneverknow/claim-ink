import { createStorage, pickBackend } from '../../src/core/storage.js';

const catalog = await (await fetch(new URL('../../data/documents/index.json', import.meta.url))).json();
const storage = createStorage(pickBackend());
const list = document.getElementById('ci-library');
for (const entry of catalog) {
  const reviews = await storage.loadReviews(entry.id);
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.className = 'ci-card';
  link.href = entry.file;
  const meta = document.createElement('span');
  meta.className = 'ci-card-meta';
  meta.textContent = `${entry.kind} · 约 ${entry.minutes} 分钟 · 已标记 ${Object.keys(reviews).length} 处`;
  const title = document.createElement('span');
  title.className = 'ci-card-title';
  title.textContent = entry.title;
  link.append(meta, title);
  item.append(link);
  list.append(item);
}

// The script is running, so the page was opened the right way and the guidance is no longer needed.
document.querySelector('[data-ci-static-warning]')?.setAttribute('hidden', '');
