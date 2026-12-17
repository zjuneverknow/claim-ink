const ACTIVE = 'ci-passage--active';
const BLOCKS = '.ci-paper > p, .ci-paper > h1, .ci-paper > h2, .ci-paper > .ci-abstract, .ci-paper > .ci-callout';

/**
 * Adapter for documents we control (the bundled sample pages): every source passage carries a
 * `data-ci-passage` attribute. Exposes reading-position capture/restore and passage highlighting.
 */
export function createAnchoredDoc(win, { onSearch = () => 0 } = {}) {
  const { document } = win;
  const scroller = () => document.getElementById('ci-reading');
  const passage = passageId => [...document.querySelectorAll('[data-ci-passage]')].find(node => node.dataset.ciPassage === passageId) ?? null;
  const text = node => node.textContent.replace(/\s+/g, ' ').trim();
  let current = null;

  return {
    /** Remembers which block sits at the top of the reading area, and its offset, so we can come back to it. */
    capturePosition() {
      const top = scroller().getBoundingClientRect().top;
      const element = [...document.querySelectorAll(BLOCKS)].find(node => node.getBoundingClientRect().bottom > top + 4)
        ?? document.querySelector('.ci-paper');
      current = { element, offset: element.getBoundingClientRect().top - top };
      return current;
    },
    restorePosition(point = current) {
      if (!point?.element?.isConnected) return false;
      scroller().scrollTop += point.element.getBoundingClientRect().top - scroller().getBoundingClientRect().top - point.offset;
      return true;
    },
    /** Scrolls to a passage and makes it the single highlighted passage. */
    locate(passageId) {
      this.clearHighlight();
      const element = passage(passageId);
      if (!element) return { ok: false, text: '' };
      element.classList.add(ACTIVE);
      const reduceMotion = Boolean(win.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      element.scrollIntoView?.({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
      return { ok: true, text: text(element) };
    },
    readPassage(passageId) {
      const element = passage(passageId);
      return element ? text(element) : null;
    },
    clearHighlight() {
      document.querySelectorAll(`.${ACTIVE}`).forEach(node => node.classList.remove(ACTIVE));
    },
    search(query) { return onSearch(query); },
    setGuide(open) { document.documentElement.dataset.ciGuide = open ? 'open' : 'closed'; },
  };
}
