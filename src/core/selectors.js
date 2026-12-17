import { REVIEW } from './model.js';

export function allClaims(doc) { return doc.topics.flatMap(topic => topic.claims); }
export function findClaim(doc, claimId) { return allClaims(doc).find(claim => claim.id === claimId) ?? null; }
export function reviewOf(state, claimId) { return state.reviews[claimId] ?? REVIEW.UNREVIEWED; }

export function currentSourceIndex(state, claim) {
  return Math.min(Math.max(0, state.sourceIndex[claim.id] ?? 0), Math.max(0, claim.sources.length - 1));
}

export function summarize(doc, state) {
  const claims = allClaims(doc);
  const reviews = claims.map(claim => reviewOf(state, claim.id));
  return {
    total: claims.length,
    withSources: claims.filter(claim => claim.sources.length > 0).length,
    checked: reviews.filter(r => r === REVIEW.CHECKED).length,
    issue: reviews.filter(r => r === REVIEW.ISSUE).length,
    remaining: claims.filter((_, i) => reviews[i] === REVIEW.UNREVIEWED).map(claim => claim.id),
  };
}

export function nextUnreviewed(doc, state, afterClaimId = null) {
  const ids = allClaims(doc).map(claim => claim.id);
  const start = afterClaimId ? ids.indexOf(afterClaimId) + 1 : 0;
  for (let step = 0; step < ids.length; step += 1) {
    const id = ids[(start + step) % ids.length];
    if (reviewOf(state, id) === REVIEW.UNREVIEWED) return id;
  }
  return null;
}
