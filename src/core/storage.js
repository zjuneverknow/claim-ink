import { REVIEW_VALUES } from './model.js';

export function reviewsKey(documentId) { return `ci:${documentId}:reviews`; }

/** Keeps only known review values so a corrupted store never breaks the app. */
export function sanitizeReviews(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter(([, value]) => REVIEW_VALUES.includes(value)));
}

export function createStorage(backend) {
  return {
    loadReviews: async documentId => sanitizeReviews(await backend.get(reviewsKey(documentId))),
    saveReviews: (documentId, reviews) => backend.set(reviewsKey(documentId), sanitizeReviews(reviews)),
  };
}

export function memoryBackend(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    async get(key) { return data.get(key); },
    async set(key, value) { data.set(key, structuredClone(value)); },
  };
}

export function localStorageBackend(win = globalThis.window) {
  return {
    async get(key) {
      const raw = win.localStorage.getItem(key);
      if (raw === null) return undefined;
      try { return JSON.parse(raw); } catch { return undefined; }
    },
    async set(key, value) { win.localStorage.setItem(key, JSON.stringify(value)); },
  };
}

export function chromeBackend() {
  const area = globalThis.chrome.storage.local;
  return {
    async get(key) { return (await area.get(key))[key]; },
    set(key, value) { return area.set({ [key]: value }); },
  };
}

/** Extension pages use chrome.storage. The fallback keeps the page code runnable by the automated tests outside the extension. */
export function pickBackend() {
  return globalThis.chrome?.storage?.local ? chromeBackend() : localStorageBackend();
}
