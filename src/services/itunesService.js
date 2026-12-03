// iTunes Search API: gratis, tanpa API key. Hanya untuk sampul & tautan; TIDAK memengaruhi skor.
// Batas Apple sekitar 20 request/menit, karena itu hasil di-cache. Memakai JSONP (callback).
const cache = new Map();
let seq = 0;

function jsonp(params) {
  return new Promise((resolve, reject) => {
    const name = `__itunes${Date.now()}_${seq++}`;
    const script = document.createElement('script');
    const done = (fn, value) => {
      clearTimeout(timer);
      script.remove();
      window[name] = () => delete window[name]; // abaikan respons telat
      fn(value);
    };
    const fail = () => done(reject, new Error('iTunes tidak bisa diakses'));
    const timer = setTimeout(fail, 5000);
    window[name] = (data) => done(resolve, data);
    script.onerror = fail;
    script.src = `https://itunes.apple.com/search?${new URLSearchParams({ ...params, media: 'music', entity: 'song', country: 'ID', callback: name })}`;
    document.body.appendChild(script);
  });
}

async function search(term, limit) {
  const key = `${term}|${limit}`;
  if (!cache.has(key)) {
    const data = await jsonp({ term, limit });
    cache.set(key, (data.results || []).map((r) => ({
      id: r.trackId, title: r.trackName, artist: r.artistName,
      art: r.artworkUrl100?.replace('100x100', '300x300') || null,
      url: r.trackViewUrl,
    })));
  }
  return cache.get(key);
}

const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export async function enrichTracks(tracks) {
  const out = {};
  for (const t of tracks) {
    const artist = plain(t.artist.split(' ft.')[0]);
    const title = plain(t.title.split(' (')[0]);
    // hanya terima bila judul DAN artis cocok, supaya sampul tidak salah
    const hit = (await search(t.spotify_query, 5)).find((r) => plain(r.artist).includes(artist) && plain(r.title).includes(title));
    if (hit) out[t.id] = hit;
  }
  return out;
}

export const liveSearch = (query, limit = 10) => search(query, limit);
