import { REVIEW } from './model.js';

export function initialState(documentId) {
  return {
    documentId, guideOpen: false, openClaims: [], activeClaimId: null, sourceIndex: {},
    reviews: {}, history: [], seenSources: {}, jumpCount: 0, lastAction: null,
  };
}

function mark(state, lastAction) {
  return { ...state, lastAction: { ...lastAction, nonce: (state.lastAction?.nonce ?? 0) + 1 } };
}

function release(state) {
  return { ...state, activeClaimId: null, jumpCount: 0 };
}

function setReview(state, claimId, review) {
  const from = state.reviews[claimId] ?? REVIEW.UNREVIEWED;
  if (from === review) return state;
  return mark(
    { ...state, reviews: { ...state.reviews, [claimId]: review }, history: [...state.history, { claimId, from, to: review }] },
    { type: 'REVIEWED', claimId, review },
  );
}

function locate(state, claimId) {
  const index = state.sourceIndex[claimId] ?? 0;
  const seen = state.seenSources[claimId] ?? [];
  return mark(
    { ...state, activeClaimId: claimId, jumpCount: state.jumpCount + 1,
      seenSources: { ...state.seenSources, [claimId]: seen.includes(index) ? seen : [...seen, index] } },
    { type: 'LOCATED', claimId, index },
  );
}

/** Pure reducer. Returns the same object reference when nothing changes. */
export function reduce(state, action) {
  switch (action.type) {
    case 'SET_GUIDE':
      if (Boolean(action.open) === state.guideOpen) return state;
      return action.open ? { ...state, guideOpen: true } : { ...release(state), guideOpen: false };
    case 'TOGGLE_CLAIM': {
      const has = state.openClaims.includes(action.claimId);
      return { ...state, openClaims: has ? state.openClaims.filter(id => id !== action.claimId) : [...state.openClaims, action.claimId] };
    }
    case 'OPEN_CLAIM':
    case 'FOCUS_CLAIM':
      return state.openClaims.includes(action.claimId) ? state : { ...state, openClaims: [...state.openClaims, action.claimId] };
    case 'SET_SOURCE': {
      const index = Math.min(Math.max(0, action.count - 1), Math.max(0, action.index));
      return (state.sourceIndex[action.claimId] ?? 0) === index
        ? state
        : { ...state, sourceIndex: { ...state.sourceIndex, [action.claimId]: index } };
    }
    case 'LOCATE':
      return locate(state, action.claimId);
    case 'SELECT_SOURCE':
      return locate(reduce(state, { type: 'SET_SOURCE', claimId: action.claimId, index: action.index, count: action.count }), action.claimId);
    case 'RETURN':
      return state.jumpCount === 0 ? state : mark(release(state), { type: 'RETURNED' });
    case 'SET_REVIEW':
      return setReview(state, action.claimId, action.review);
    case 'UNDO_REVIEW': {
      const last = state.history[state.history.length - 1];
      if (!last) return state;
      const reviews = { ...state.reviews };
      if (last.from === REVIEW.UNREVIEWED) delete reviews[last.claimId]; else reviews[last.claimId] = last.from;
      return mark(
        { ...state, reviews, history: state.history.slice(0, -1) },
        { type: 'UNDONE', claimId: last.claimId, review: last.from, previous: last.to },
      );
    }
    case 'RESET_REVIEWS':
      // Marks can exist without history (they are restored from storage), so look at the marks themselves.
      return Object.keys(state.reviews).length === 0 ? state : mark({ ...state, reviews: {}, history: [] }, { type: 'RESET' });
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}
