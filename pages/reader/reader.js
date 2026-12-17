const HIT = 'search-hit';

/** Reader-page tools: in-document find, zoom, and the "you are reading …" position label. */
export function createReaderTools(document) {
  const root = document.getElementById('ci-paper');
  const reading = document.getElementById('ci-reading');
  const box = document.getElementById('ci-find-box');
  const input = document.getElementById('ci-find-input');
  const count = document.getElementById('ci-find-count');
  const toggle = document.getElementById('ci-find-toggle');
  const zoomLabel = document.getElementById('ci-zoom-label');
  const position = document.getElementById('ci-position');
  let zoom = 1;
  let hitIndex = -1;

  const clearSearch = () => {
    root.querySelectorAll(`.${HIT}`).forEach(node => node.classList.remove(HIT));
    count.textContent = '';
    hitIndex = -1;
  };
  /** Highlights every text block containing `query` (case-insensitive) and returns how many there are. */
  const search = query => {
    clearSearch();
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return 0;
    const walker = document.createTreeWalker(root, document.defaultView.NodeFilter.SHOW_TEXT);
    const hits = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement.closest('script, style')) continue;
      if (node.nodeValue.toLocaleLowerCase().includes(needle)) hits.push(node.parentElement);
    }
    hits.forEach(node => node.classList.add(HIT));
    if (hits.length) { hitIndex = 0; hits[0].scrollIntoView?.({ block: 'center' }); }
    count.textContent = hits.length ? `1/${hits.length}` : '0/0';
    return hits.length;
  };
  const step = delta => {
    const hits = [...root.querySelectorAll(`.${HIT}`)];
    if (!hits.length) return;
    hitIndex = (hitIndex + delta + hits.length) % hits.length;
    hits[hitIndex].scrollIntoView?.({ block: 'center' });
    hits[hitIndex].setAttribute('tabindex', '-1');
    hits[hitIndex].focus({ preventScroll: true });
    count.textContent = `${hitIndex + 1}/${hits.length}`;
  };
  const closeFind = () => {
    input.value = '';
    clearSearch();
    box.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  };
  const setZoom = value => {
    zoom = Math.min(1.5, Math.max(0.75, Math.round(value * 10) / 10));
    root.style.setProperty('--ci-zoom', zoom);
    zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
  };
  const reportPosition = () => {
    const middle = reading.getBoundingClientRect().top + reading.clientHeight / 2;
    const headings = [...root.querySelectorAll('h2')];
    const current = headings.filter(heading => heading.getBoundingClientRect().top <= middle).pop();
    position.textContent = `阅读位置：${current?.textContent.trim() ?? '开头'}`;
  };

  toggle.addEventListener('click', () => {
    box.hidden = !box.hidden;
    toggle.setAttribute('aria-expanded', String(!box.hidden));
    if (!box.hidden) input.focus(); else closeFind();
  });
  input.addEventListener('input', () => search(input.value));
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeFind();
    if (event.key === 'Enter') step(event.shiftKey ? -1 : 1);
  });
  document.getElementById('ci-find-next').addEventListener('click', () => step(1));
  document.getElementById('ci-find-prev').addEventListener('click', () => step(-1));
  document.getElementById('ci-find-close').addEventListener('click', closeFind);
  document.getElementById('ci-zoom-in').addEventListener('click', () => setZoom(zoom + 0.1));
  document.getElementById('ci-zoom-out').addEventListener('click', () => setZoom(zoom - 0.1));
  reading.addEventListener('scroll', reportPosition);
  reportPosition();

  return { search, clearSearch };
}
