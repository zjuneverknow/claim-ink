import { initialState, reduce } from '../core/store.js';
import { findClaim, currentSourceIndex, nextUnreviewed } from '../core/selectors.js';
import { LABEL_KEY } from '../guide/guide-panel.js';

/**
 * Glue between the pure store, the document adapter, the guide panel and storage.
 * Owns the side effects the reducer must not have: scrolling, highlighting, toasts, persistence, focus.
 */
export function createController({ doc, adapter, storage, host, strings: t, toggleElement = null, locator = null, onSearch = null }) {
  let state = initialState(doc.id);
  let returnPoint = null;
  const locatorText = locator?.querySelector('.ci-locator-text') ?? null;

  const label = review => t(LABEL_KEY[review] ?? LABEL_KEY.unreviewed).replace(/^你：/, '');

  function syncDocument(prev, next) {
    if (next.guideOpen !== prev.guideOpen) {
      // Opening or closing the panel can re-flow the text; the reader's place in the document must not move.
      const point = adapter.capturePosition();
      adapter.setGuide(next.guideOpen);
      adapter.restorePosition(point);
      toggleElement?.setAttribute('aria-pressed', String(next.guideOpen));
      if (!next.guideOpen) toggleElement?.focus({ preventScroll: true });
    }
    // The reading position is captured right before the first jump and restored when inspection ends.
    if (prev.jumpCount === 0 && next.jumpCount > 0) returnPoint = adapter.capturePosition();
    if (prev.jumpCount > 0 && next.jumpCount === 0) {
      adapter.clearHighlight();
      if (returnPoint) adapter.restorePosition(returnPoint);
      returnPoint = null;
    }
    const inspecting = next.jumpCount > 0 && next.activeClaimId;
    if (locator) locator.hidden = !inspecting;
    const moved = inspecting && (prev.activeClaimId !== next.activeClaimId
      || prev.sourceIndex[next.activeClaimId] !== next.sourceIndex[next.activeClaimId]);
    if (!moved) return;
    const claim = findClaim(doc, next.activeClaimId);
    const index = currentSourceIndex(next, claim);
    adapter.locate(claim.sources[index].passageId);
    if (locatorText) locatorText.textContent = t('locator', { label: claim.label, index: index + 1, count: claim.sources.length, section: claim.sources[index].section });
  }

  function toastFor(prev, next) {
    const act = next.lastAction;
    if (!act || act === prev.lastAction) return;
    if (act.type === 'LOCATED') {
      const claim = findClaim(doc, act.claimId);
      host.toast(t('toastLocated', { index: act.index + 1, count: claim.sources.length, section: claim.sources[act.index].section }));
    } else if (act.type === 'RETURNED') host.toast(t('toastReturned'));
    else if (act.type === 'REVIEWED') host.toast(t('toastReviewed', { label: label(act.review) }), { label: t('undo'), dispatch: { type: 'UNDO_REVIEW' } });
    else if (act.type === 'UNDONE') host.toast(t('toastUndone', { label: label(act.review) }));
    else if (act.type === 'RESET') host.toast(t('toastReset'));
  }

  async function dispatch(action) {
    if (action.type === 'SEARCH_DOCUMENT') {
      const term = findClaim(doc, action.claimId)?.searchTerms?.[0];
      if (!term) return;
      const count = (await onSearch?.(term)) ?? 0;
      host.toast(count > 0 ? t('toastSearchHits', { count, term }) : t('toastSearchNone', { term }));
      return;
    }
    const prev = state;
    if (action.type === 'NEXT_UNREVIEWED') {
      const claimId = nextUnreviewed(doc, state, state.activeClaimId);
      if (!claimId) { host.toast(t('allReviewed')); return; }
      action = { type: 'FOCUS_CLAIM', claimId };
    }
    state = reduce(state, action);
    if (state === prev) return;
    syncDocument(prev, state);
    toastFor(prev, state);
    host.setState(state);
    if (action.type === 'FOCUS_CLAIM') host.focusClaim(action.claimId);
    if (state.reviews !== prev.reviews) await storage.saveReviews(doc.id, state.reviews);
  }

  host.addEventListener('ci-dispatch', event => void dispatch(event.detail));

  return {
    async start() {
      state = { ...state, reviews: await storage.loadReviews(doc.id) };
      host.setDocument(doc, passageId => adapter.readPassage(passageId));
      host.setState(state);
      return this;
    },
    dispatch,
    getState: () => state,
    destroy() { adapter.clearHighlight(); },
  };
}
