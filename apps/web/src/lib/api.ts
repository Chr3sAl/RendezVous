const API_BASE = "https://zugifoaofggfznxsdsol.supabase.co/functions/v1/rendezvous-api/api/v1";
const API_KEY = "sb_publishable_xHXKoK51qI-Y53dIj4sx5w_FmkSC4sA";

export function apiFetch(path: string, init: RequestInit = {}) {
  return fetch(API_BASE + path, {
    ...init,
    headers: {
      apikey: API_KEY,
      ...(init.headers || {}),
    },
  });
}
