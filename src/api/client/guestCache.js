import { getApiBaseUrl, SITE_CONFIG, CUSTOM_HEADERS_CONFIG } from '@/utils/baseConfig';
import { getAuthSession } from './authToken';

// Recovered from the live frontend-performance.js; private/payment data never enter this cache.
const entries = new Map();
export const guestCacheTTL = {
  '/guest/comm/config': 60000,
  '/guest/plan/fetch': 30000,
  '/guest/plan/fetch?pricing_quote=1': 30000,
  '/guest/server/fetch': 15000
};

export function applyGuestCache(config, path, authenticated) {
  const ttl = guestCacheTTL[path];
  if (!ttl || config.method !== 'get' || authenticated || config.headers.Authorization ||
      config.signal || config.cancelToken) return;
  const adapter = config.adapter;
  config.adapter = async request => {
    const params = { ...request.params };
    if (path === '/guest/server/fetch') delete params._t;
    const key = JSON.stringify([request.baseURL, request.url, request._authSession,
      localStorage.getItem('language'), params, request.headers]);
    let entry = entries.get(key);
    if (!entry || entry.expires <= Date.now()) {
      entry = { expires: Infinity };
      const remove = () => { if (entries.get(key) === entry) entries.delete(key); };
      entry.promise = Promise.resolve().then(() => adapter(request)).then(response => {
        const data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
        if (response.status !== 200 || !data || !Object.hasOwn(data, 'data')) remove();
        else entry.expires = Date.now() + ttl;
        return response;
      }).catch(error => { remove(); throw error; });
      entries.set(key, entry);
      if (entries.size > 32) entries.delete(entries.keys().next().value);
    }
    const response = await entry.promise;
    return { ...response, config: request, data: structuredClone(response.data) };
  };
}

// Paint public data while the normal request validates it. No request headers,
// account records, order quotes or auth settings belong in session storage.
const snapshotTTL = { plans: 300000, nodes: 60000, notices: 300000, docs: 300000, article: 300000 };
export function guestSnapshot(kind, id = '') {
  const ttl = Object.hasOwn(snapshotTTL, kind) && snapshotTTL[kind];
  const scope = () => {
    if (!ttl || CUSTOM_HEADERS_CONFIG?.enabled || localStorage.getItem('token') ||
        localStorage.getItem('auth_data') || localStorage.getItem('cookie_auth_data') ||
        window.authDataInStorage || /(?:^|;\s*)(?:auth_data|token)=.+/.test(document.cookie)) return null;
    return JSON.stringify([SITE_CONFIG.siteName, getApiBaseUrl(), document.documentElement?.lang, id]);
  };
  const key = 'zinc.guest.v1.' + kind;
  const session = getAuthSession();
  const owner = scope();
  let value;
  try {
    const saved = owner && JSON.parse(sessionStorage.getItem(key));
    const age = Date.now() - saved?.at;
    if (saved?.owner === owner && age >= 0 && age < ttl) value = saved.value;
  } catch { /* Storage may be blocked or evicted. */ }
  return {
    value,
    save(data) {
      if (!owner || session !== getAuthSession() || owner !== scope()) return;
      try {
        const record = JSON.stringify({ owner, at: Date.now(), value: data });
        if (record.length <= 200000) sessionStorage.setItem(key, record);
        else sessionStorage.removeItem(key);
      } catch { /* Storage failures must not fail a live read. */ }
    }
  };
}
