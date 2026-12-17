/** Personal review states. "checked" means the reader compared the wording with a source; it never means "supported". */
export const REVIEW = Object.freeze({
  UNREVIEWED: 'unreviewed',
  CHECKED: 'checked',
  ISSUE: 'issue',
});
export const REVIEW_VALUES = Object.freeze(Object.values(REVIEW));
