// Opsional: hanya memperkaya metadata (cover & URL). Skor TIDAK pernah bergantung pada Spotify.
// PERINGATAN: variabel VITE_* ikut masuk ke bundle browser. Pakai hanya untuk demo lokal;
// jangan deploy publik dengan client secret (gunakan backend proxy).
const env = import.meta.env || {};
const ID = env.VITE_SPOTIFY_CLIENT_ID;
const SECRET = env.VITE_SPOTIFY_CLIENT_SECRET;

export const isConfigured = () => Boolean(ID && SECRET);
export const searchLink = (track) => `https://open.spotify.com/search/${encodeURIComponent(track.spotify_query)}`;

let token = null;
const cache = new Map();

async function request(url, options) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error(res.status === 429 ? 'Rate limit Spotify' : `Spotify error ${res.status}`);
  return res.json();
}

async function getToken() {
  if (token && Date.now() < token.expires) return token.value;
  const data = await request('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { Authorization: `Basic ${btoa(`${ID}:${SECRET}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  token = { value: data.access_token, expires: Date.now() + (data.expires_in - 60) * 1000 };
  return token.value;
}

async function search(q, limit) {
  const data = await request(`https://api.spotify.com/v1/search?type=track&limit=${limit}&q=${encodeURIComponent(q)}`, {
    headers: { Authorization: `Bearer ${await getToken()}` },
  });
  return (data.tracks?.items || []).map((t) => ({
    id: t.id, title: t.name, artist: t.artists.map((a) => a.name).join(', '),
    art: t.album.images?.[1]?.url || t.album.images?.[0]?.url || null,
    url: t.external_urls.spotify,
  }));
}

/** Mengembalikan { [trackId]: {art, url} }. Melempar error bila Spotify tidak bisa diakses. */
export async function enrichTracks(tracks) {
  if (!isConfigured()) throw new Error('Kredensial Spotify belum diisi');
  const out = {};
  for (const t of tracks) {
    if (!cache.has(t.id)) {
      const [hit] = await search(t.spotify_query, 1);
      cache.set(t.id, hit || null);
    }
    if (cache.get(t.id)) out[t.id] = cache.get(t.id);
  }
  return out;
}

export async function liveSearch(query) {
  if (!isConfigured()) throw new Error('Kredensial Spotify belum diisi');
  return search(query, 5);
}
