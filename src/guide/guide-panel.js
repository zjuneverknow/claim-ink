import { summarize, reviewOf, currentSourceIndex } from '../core/selectors.js';
import { STYLES, TOAST_STYLES } from './styles.js';
import { createT } from './strings.js';
import { TOKENS } from './tokens.js';

const ICON = { system: '▸', unreviewed: '○', checked: '✓', issue: '!' };
/** Review state -> string key. Shared with the controller so toasts and badges use the same words. */
export const LABEL_KEY = { unreviewed: 'youUnreviewed', checked: 'youChecked', issue: 'youIssue' };
/** "Clear all marks" is destructive, so it asks for a second click within this window instead of a dialog. */
const RESET_ARM_MS = 4000;

const esc = value => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const focusKey = el => [el.dataset.action, el.dataset.claimId, el.dataset.index, el.dataset.review].join(':');

/** Maps a clicked element inside the panel to the store action it stands for. */
export function actionFor(el) {
  const claimId = el.dataset.claimId;
  switch (el.dataset.action) {
    case 'close-guide': return { type: 'SET_GUIDE', open: false };
    case 'return': return { type: 'RETURN' };
    case 'next-unreviewed': return { type: 'NEXT_UNREVIEWED' };
    case 'toggle-claim': return { type: 'TOGGLE_CLAIM', claimId };
    case 'set-source': return { type: 'SELECT_SOURCE', claimId, index: Number(el.dataset.index), count: Number(el.dataset.count) };
    case 'locate': return { type: 'LOCATE', claimId };
    case 'set-review': return { type: 'SET_REVIEW', claimId, review: el.dataset.review };
    case 'undo-review': return { type: 'UNDO_REVIEW' };
    case 'search-document': return { type: 'SEARCH_DOCUMENT', claimId };
    default: throw new Error(`Unknown panel action: ${el.dataset.action}`);
  }
}

/**
 * Registers <claim-ink-guide> on `win` and returns the class. The class renders from
 * (document, state) and reports every user intent outward as a `ci-dispatch` CustomEvent whose
 * detail is a store action. The class is created inside this function so the module can also be
 * imported in a DOM-less environment (Node test runner).
 */
export function defineClaimInkGuide(win = globalThis) {
  const existing = win.customElements.get('claim-ink-guide');
  if (existing) return existing;

  class ClaimInkGuide extends win.HTMLElement {
    #doc = null;
    #state = null;
    #readPassage = null;
    #t = createT('zh');
    #toastAction = null;
    #toastEl = null;
    #timer = null;
    #resetArmedAt = 0;

    connectedCallback() {
      if (this.shadowRoot) return;
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="ci-root" role="complementary"></div>`;
      this.shadowRoot.addEventListener('click', event => this.#handleClick(event));
      this.shadowRoot.addEventListener('keydown', event => this.#handleKeydown(event));
      this.#render();
    }

    setDocument(doc, readPassage) { this.#doc = doc; this.#readPassage = readPassage; this.#render(); }
    setState(state) { this.#state = state; this.#render(); }
    setLang(lang) { this.#t = createT(lang); this.#render(); }

    disconnectedCallback() {
      win.clearTimeout(this.#timer);
      this.#toastEl?.remove();
    }

    /** Shows a transient message over the reading area; `action` adds a button that dispatches the given action when clicked. */
    toast(message, action = null) {
      const node = this.#toastHost().shadowRoot.querySelector('.ci-toast');
      node.hidden = false;
      node.innerHTML = `<span></span>${action ? '<button class="ci-toast-action" data-action="toast-action"></button>' : ''}`;
      node.firstElementChild.textContent = message;
      this.#toastAction = null;
      if (action) { node.lastElementChild.textContent = action.label; this.#toastAction = action.dispatch; }
      win.clearTimeout(this.#timer);
      this.#timer = win.setTimeout(() => { node.hidden = true; this.#toastAction = null; }, 6000);
    }

    /** Creates (once) the <claim-ink-toast> sibling element that carries feedback messages. */
    #toastHost() {
      if (this.#toastEl) return this.#toastEl;
      const root = this.getRootNode();
      const host = root.createElement('claim-ink-toast');
      host.attachShadow({ mode: 'open' });
      host.shadowRoot.innerHTML = `<style>${TOAST_STYLES}</style><div class="ci-toast" role="status" aria-live="polite" hidden></div>`;
      // Inside <main> so the message stays inside a landmark for screen readers.
      (root.querySelector?.('main') ?? root.body ?? this.ownerDocument.body).append(host);
      // Listen on the shadow root: at the host element the event target is retargeted and the button is no longer visible.
      host.shadowRoot.addEventListener('click', event => {
        if (event.target.closest('[data-action="toast-action"]')) this.#emit(this.#toastAction);
      });
      this.#toastEl = host;
      return host;
    }

    focusClaim(claimId) {
      const target = this.shadowRoot.querySelector(`.ci-claim[data-claim-id="${claimId}"] [data-action="toggle-claim"]`);
      target?.scrollIntoView?.({ block: 'nearest' });
      target?.focus({ preventScroll: true });
    }

    #emit(action) {
      if (action) this.dispatchEvent(new win.CustomEvent('ci-dispatch', { detail: action, bubbles: true, composed: true }));
    }

    #handleClick(event) {
      const el = event.target.closest('[data-action]');
      if (!el || el.disabled) return;
      if (el.dataset.action === 'reset-reviews') {
        if (Date.now() - this.#resetArmedAt < RESET_ARM_MS) {
          this.#resetArmedAt = 0;
          this.#emit({ type: 'RESET_REVIEWS' });
        } else {
          this.#resetArmedAt = Date.now();
          this.#render();
        }
        return;
      }
      this.#emit(el.dataset.action === 'toast-action' ? this.#toastAction : actionFor(el));
    }

    #handleKeydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.#emit({ type: 'SET_GUIDE', open: false });
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z' && this.#state?.history.length) {
        event.preventDefault();
        this.#emit({ type: 'UNDO_REVIEW' });
      }
    }

    /** Re-draws the whole panel but keeps the list's scroll position and keyboard focus on the same control. */
    #render() {
      if (!this.shadowRoot) return;
      const shell = this.shadowRoot.querySelector('.ci-root');
      const active = this.shadowRoot.activeElement;
      const key = active?.matches?.('[data-action]') ? focusKey(active) : null;
      // The scroll container is re-created below, so its position has to be carried over by hand.
      const scrollTop = shell.querySelector('.ci-scroll')?.scrollTop ?? 0;
      shell.innerHTML = this.#html();
      shell.setAttribute('aria-label', this.#t('guideTitle'));
      shell.toggleAttribute('data-jumping', (this.#state?.jumpCount ?? 0) > 0);
      // Keep the feedback message centred on the reading area, clear of the panel.
      this.#toastEl?.style.setProperty('--ci-shift', this.#state?.guideOpen ? `${TOKENS.panelWidth / 2}px` : '0px');
      const list = shell.querySelector('.ci-scroll');
      if (list) list.scrollTop = scrollTop;
      if (key) [...shell.querySelectorAll('[data-action]')].find(el => focusKey(el) === key)?.focus({ preventScroll: true });
    }

    #html() {
      if (!this.#doc || !this.#state) return '';
      const summary = summarize(this.#doc, this.#state);
      return `${this.#headerHtml(summary)}
        <div class="ci-scroll" tabindex="0" aria-label="${this.#t('listLabel')}">${this.#doc.topics.map(topic => `
          <section class="ci-topic">
            <h3 class="ci-topic-title">${esc(topic.title)}</h3>
            <p class="ci-topic-subtitle">${esc(topic.subtitle)}</p>
            ${topic.claims.map(claim => this.#cardHtml(claim)).join('')}
          </section>`).join('')}</div>
        <footer class="ci-foot">
          ${esc(this.#t('foot'))}
          <button class="ci-link" data-action="reset-reviews" ${Object.keys(this.#state.reviews).length ? '' : 'disabled'}>${esc(this.#resetLabel())}</button>
        </footer>`;
    }

    #resetLabel() {
      const armed = this.#resetArmedAt && Date.now() - this.#resetArmedAt < RESET_ARM_MS;
      return this.#t(armed ? 'resetConfirm' : 'resetAll');
    }

    #headerHtml(summary) {
      const t = this.#t;
      const remaining = summary.remaining.length;
      return `
        <header class="ci-header">
          <div class="ci-title-row">
            <h2 class="ci-title">${t('guideTitle')}</h2>
            <button class="ci-icon-btn" data-action="close-guide" aria-label="${t('closeGuide')}">×</button>
          </div>
          <p class="ci-subhead">${t('subhead')}</p>
          <div class="ci-summary" aria-live="polite">
            <span class="ci-chip">${t('summarySystem', { withSources: summary.withSources, total: summary.total })}</span>
            <span class="ci-chip">${t('summaryYou', { checked: summary.checked, issue: summary.issue })}</span>
          </div>
          <div class="ci-return-row">
            <button class="ci-return" data-action="return">${t('returnReading')}</button>
            <button class="ci-link" data-action="next-unreviewed" ${remaining ? '' : 'disabled'}>${t('nextUnreviewed', { count: remaining })}</button>
          </div>
        </header>`;
    }

    #cardHtml(claim) {
      const s = this.#state, t = this.#t;
      const isOpen = s.openClaims.includes(claim.id);
      const review = reviewOf(s, claim.id);
      const system = claim.sources.length ? t('systemFound', { count: claim.sources.length }) : t('systemMissing');
      const personal = !claim.sources.length && review === 'issue' ? t('youFlagged') : t(LABEL_KEY[review]);
      return `
        <section class="ci-claim${isOpen ? ' ci-claim--open' : ''}${s.activeClaimId === claim.id ? ' ci-claim--active' : ''}" data-claim-id="${claim.id}">
          <button class="ci-claim-head" data-action="toggle-claim" data-claim-id="${claim.id}" aria-expanded="${isOpen}" aria-controls="ci-body-${claim.id}">
            <span class="ci-chev" aria-hidden="true">${isOpen ? '▼' : '▶'}</span>
            <span class="ci-claim-main">
              <span class="ci-claim-label">${esc(claim.label)}</span>
              <span class="ci-claim-text">${esc(claim.text)}</span>
              <span class="ci-states">
                <span class="ci-status ci-status--system"><span class="ci-status-icon" aria-hidden="true">${ICON.system}</span>${system}</span>
                <span class="ci-status ci-status--personal ci-status--${review}"><span class="ci-status-icon" aria-hidden="true">${ICON[review]}</span>${personal}</span>
              </span>
            </span>
          </button>
          ${isOpen ? `<div class="ci-body" id="ci-body-${claim.id}">${this.#bodyHtml(claim)}</div>` : ''}
        </section>`;
    }

    #bodyHtml(claim) {
      const s = this.#state, t = this.#t;
      const index = currentSourceIndex(s, claim);
      const matched = claim.sources.length > 0;
      const chips = claim.sources.map((source, i) => `
        <button class="ci-source-chip" data-action="set-source" data-claim-id="${claim.id}" data-index="${i}" data-count="${claim.sources.length}"
          aria-pressed="${i === index}">${i + 1} ${esc(source.section)}</button>`).join('');
      const current = matched ? claim.sources[index] : null;
      const notes = (s.seenSources[claim.id] ?? []).map(i => `<li>${esc(claim.sources[i].note)}</li>`).join('');
      return `
        <p class="ci-explain">${esc(claim.prompt)}</p>
        ${matched ? `
          <div class="ci-sources">
            <div class="ci-source-chips" role="group" aria-label="${t('sourcesLabel')}">${chips}</div>
            <p class="ci-source-count" aria-live="polite">${esc(t('sourceCount', { index: index + 1, count: claim.sources.length, section: current.section }))}</p>
            <blockquote class="ci-source-quote">${esc(this.#readPassage(current.passageId) ?? '')}</blockquote>
            <button class="ci-locate" data-action="locate" data-claim-id="${claim.id}">${t('locate')}</button>
            ${notes ? `<div class="ci-notes"><p class="ci-notes-title">${t('notesLabel')}</p><ul>${notes}</ul></div>` : ''}
          </div>` : ''}
        ${this.#actionsHtml(claim)}`;
    }

    #actionsHtml(claim) {
      const s = this.#state, t = this.#t;
      const review = reviewOf(s, claim.id);
      const matched = claim.sources.length > 0;
      const pressed = value => String(review === value);
      return `
        ${matched ? '' : `
          <div class="ci-unmatched">
            <p>${t('unmatchedExplain')}</p>
            <p class="ci-next-title">${t('nextTitle')}</p>
            <button class="ci-locate" data-action="search-document" data-claim-id="${claim.id}">${esc(t('searchDocument', { term: claim.searchTerms[0] }))}</button>
          </div>`}
        <div class="ci-actions" role="group" aria-label="${t('reviewGroup')}">
          <button class="ci-action" data-action="set-review" data-claim-id="${claim.id}" data-review="checked"
            aria-pressed="${pressed('checked')}" ${matched ? '' : 'disabled'}>${t('check')}</button>
          <button class="ci-action ci-action--issue" data-action="set-review" data-claim-id="${claim.id}" data-review="issue"
            aria-pressed="${pressed('issue')}">${matched ? t('issue') : t('flag')}</button>
          <button class="ci-action" data-action="undo-review" data-claim-id="${claim.id}" ${review === 'unreviewed' ? 'hidden' : ''}>${t('undoMark')}</button>
          ${matched ? '' : `<p class="ci-blocked">${t('checkBlocked')}</p>`}
        </div>`;
    }
  }

  win.customElements.define('claim-ink-guide', ClaimInkGuide);
  return ClaimInkGuide;
}
