const STORAGE_KEY = 'driftshare_recent_codes';
const MAX_ITEMS = 8;

export function getRecentCodes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const now = Date.now();
    // Automatically hide items past their expiry
    return parsed.filter((item) => !item.expiresAt || new Date(item.expiresAt).getTime() > now);
  } catch {
    return [];
  }
}

export function saveRecentCode({ shareCode, contentType, expiresAt, oneTimeView }) {
  const existing = getRecentCodes().filter((item) => item.shareCode !== shareCode);
  const next = [
    { shareCode, contentType, expiresAt, oneTimeView, savedAt: Date.now() },
    ...existing,
  ].slice(0, MAX_ITEMS);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function clearRecentCodes() {
  localStorage.removeItem(STORAGE_KEY);
}