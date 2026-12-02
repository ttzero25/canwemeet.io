const BASE = '/canwemeet.io/';
const API_ORIGIN = 'https://meet-calendar-20261202.a01041250670.chatgpt.site';
function isPages() { return typeof window !== 'undefined' && window.location.pathname.startsWith(BASE); }
export function homeHref() { return isPages() ? BASE : '/'; }
export function eventHref(code: string, welcome = false) {
  return isPages() ? `${BASE}?invite=${encodeURIComponent(code)}${welcome?'&welcome=1':''}` : `/e/${encodeURIComponent(code)}${welcome?'?welcome=1':''}`;
}
export function clearWelcome() {
  const url = new URL(window.location.href);
  url.searchParams.delete('welcome');
  window.history.replaceState({}, '', url.pathname + url.search + url.hash);
}
export function apiFetch(path: string, init?: RequestInit) {
  return fetch(`${isPages()?API_ORIGIN:''}${path}`, { ...init, credentials: 'omit' });
}
