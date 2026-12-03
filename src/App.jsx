import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { SiApplemusic, SiSpotify } from 'react-icons/si';
import { ATTRIBUTES, CATEGORIES, TRACKS } from './data/musicDataset.js';
import { ALL, METHODS, compare, explain, filterByCategory, normalizeWeights, rank } from './engine/recommender.js';
import { DEFAULT_PREF, PRESETS, parseIntent } from './engine/intent.js';
import * as spotify from './services/spotifyService.js';
import * as itunes from './services/itunesService.js';

// Spotify bila kredensial ada, selain itu iTunes (gratis)
const useSpotify = spotify.isConfigured();
const provider = useSpotify ? spotify : itunes;
const SOURCE = useSpotify ? 'Spotify' : 'Apple Music';
const { enrichTracks, liveSearch } = provider;
const { searchLink } = spotify;

gsap.registerPlugin(ScrollTrigger, SplitText);

const STEPS = [
  { q: 'Hai! Aku MoodTune. Lagi ingin suasana atau situasi apa?', options: [
    ['Semua Nuansa', ALL], ...['Santai & Chill', 'Galau & Mellow', 'Fokus & Kerja', 'Enerjik & Semangat'].map((c) => [c, c])] },
  { q: 'Energi dan tempo yang kamu mau?', options: [['Tenang & Mellow', 2], ['Sedang & Mengalir', 5], ['Cepat & Berenergi', 9]] },
  // [fokus, hangat, santai]
  { q: 'Mana yang paling penting buatmu?', options: [
    ['Nuansa Hangat & Soft Pop', [4, 10, 7]], ['Mellow & Reflektif', [5, 2, 7]], ['Santai Minim Distraksi', [10, 5, 9]]] },
];
const FREE_HINT = 'Sip! Kamu bisa menyempurnakan dengan kalimat bebas, misalnya "lagu mellow santai buat malam".';
const bot = (text) => ({ from: 'bot', text });
const user = (text) => ({ from: 'user', text });
const signed = (n, d = 0) => `${n > 0 ? '+' : ''}${n.toFixed(d)}`;

const moodQuery = ({ pref: [energy, focus, warmth, chill], category }) => {
  if (category === 'Fokus & Kerja' || focus >= 8) return 'focus instrumental';
  if (category === 'Galau & Mellow' || warmth <= 3) return 'sad mellow indie';
  if (category === 'Enerjik & Semangat' || energy >= 8) return 'upbeat pop';
  if (category === 'Santai & Chill' || chill >= 8) return 'chill acoustic';
  return 'soft pop';
};

const initial = { pref: DEFAULT_PREF, category: ALL, method: 'weighted' };

export default function App() {
  const [config, setConfig] = useState(initial);
  const [previous, setPrevious] = useState(null); // snapshot { ranking, config }
  const [step, setStep] = useState(0);
  const [messages, setMessages] = useState([bot(STEPS[0].q)]);
  const [input, setInput] = useState('');
  const [spotifyOn, setSpotifyOn] = useState(true);
  const [found, setFound] = useState([]);
  const [meta, setMeta] = useState({});
  const [notice, setNotice] = useState('');
  const [openId, setOpenId] = useState(null);
  const [query, setQuery] = useState('');
  const [live, setLive] = useState([]);
  const root = useRef(null);
  const chatBox = useRef(null);

  const ranking = useMemo(() => rank(TRACKS, config.pref, config.method, config.category), [config]);
  const rows = useMemo(() => compare(ranking, previous?.ranking), [ranking, previous]);
  const top = rows.slice(0, 5);
  const sameMethod = !previous || previous.config.method === config.method;
  const weights = normalizeWeights(config.pref);
  const ready = step >= 3; // hasil baru tampil setelah user memberi input

  // Simpan snapshot hanya bila konfigurasi benar-benar berubah
  const update = (patch) => {
    const next = { ...config, ...patch };
    if (JSON.stringify(next) === JSON.stringify(config)) return;
    setPrevious(ready ? { ranking, config } : null);
    setConfig(next);
  };
  const say = (...m) => setMessages((old) => [...old, ...m]);
  const summary = (c) => {
    const first = rank(TRACKS, c.pref, c.method, c.category)[0];
    return `Rekomendasi teratas: "${first.track.title}" – ${first.track.artist} (${first.percent.toFixed(1)}%). Dari ${filterByCategory(TRACKS, c.category).length} dari ${TRACKS.length} lagu.`;
  };

  const answer = (label, value) => {
    let patch;
    if (step === 0) patch = { category: value };
    else if (step === 1) patch = { pref: [value, ...config.pref.slice(1)] };
    else patch = { pref: [config.pref[0], ...value] };
    update(patch);
    say(user(label), bot(step < 2 ? STEPS[step + 1].q : `${summary({ ...config, ...patch })} ${FREE_HINT}`));
    setStep(step + 1);
  };

  const submit = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    const r = parseIntent(text, config.pref, config.category);
    if (!r.matched) {
      say(user(text), bot('Aku belum menangkap maksudnya. Coba kata seperti: santai, mellow, fokus, tenang, hangat, semangat, atau malam.'));
      return;
    }
    const patch = { pref: r.pref, category: r.category };
    update(patch);
    setStep(3);
    say(user(text), bot(`Aku tangkap: ${r.tags.join(', ')}.${r.negated ? ' Bagian yang diawali "jangan/tidak" aku abaikan.' : ''} ${summary({ ...config, ...patch })}`));
  };

  const applyPreset = (p) => {
    const patch = { pref: p.pref, category: p.category };
    update(patch);
    setStep(3);
    say(user(p.label), bot(summary({ ...config, ...patch })));
  };

  const reset = () => {
    setConfig(initial); setPrevious(null); setStep(0); setOpenId(null);
    setMessages([bot(STEPS[0].q)]);
  };

  // Lenis + GSAP
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis();
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (t) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    const ctx = gsap.context(() => {
      const split = SplitText.create('.hero-title', { type: 'words' });
      gsap.from(split.words, { y: 28, opacity: 0, stagger: 0.07, duration: 0.8, ease: 'power3.out' });
      gsap.from('.enter', { y: 24, opacity: 0, stagger: 0.12, delay: 0.25, duration: 0.7, ease: 'power2.out' });
      gsap.utils.toArray('.reveal').forEach((el) =>
        gsap.from(el, { y: 36, opacity: 0, duration: 0.7, scrollTrigger: { trigger: el, start: 'top 90%' } }));
    }, root);
    return () => { ctx.revert(); gsap.ticker.remove(tick); lenis.destroy(); };
  }, []);

  useEffect(() => { chatBox.current?.scrollTo({ top: chatBox.current.scrollHeight }); }, [messages]);

  // Enrichment Spotify: gagal => kembali ke mode lokal
  const topKey = top.map((r) => r.track.id).join();
  useEffect(() => {
    if (!spotifyOn || !ready) return;
    let alive = true;
    enrichTracks(top.map((r) => r.track))
      .then((m) => alive && setMeta((old) => ({ ...old, ...m })))
      .catch((err) => { if (alive) { setSpotifyOn(false); setNotice(`${err.message}. Memakai mode lokal.`); } });
    return () => { alive = false; };
  }, [spotifyOn, ready, topKey]);

  // Temuan dari katalog Spotify berdasarkan preferensi; tidak ikut dinilai
  const mood = moodQuery(config);
  useEffect(() => {
    setFound([]);
    if (!spotifyOn || !ready) return;
    let alive = true;
    const known = new Set(TRACKS.map((t) => t.title.toLowerCase()));
    liveSearch(mood, 10)
      .then((list) => alive && setFound(list.filter((x) => !known.has(x.title.toLowerCase())).slice(0, 6)))
      .catch((err) => alive && setNotice(`${err.message}. Temuan lagu tidak tersedia.`));
    return () => { alive = false; };
  }, [spotifyOn, ready, mood]);

  const toggleSpotify = () => {
    setNotice(''); setLive([]); setSpotifyOn(!spotifyOn);
  };
  const runSearch = (e) => {
    e.preventDefault();
    if (query.trim()) liveSearch(query).then(setLive).catch((err) => setNotice(err.message));
  };

  return (
    <MotionConfig reducedMotion="user">
      <div ref={root} className="mx-auto max-w-6xl px-4 pb-20">
        <header className="py-12 text-center">
          <h1 className="hero-title text-4xl font-semibold tracking-tight sm:text-6xl">MoodTune AI</h1>
          <p className="enter mt-3 text-lg text-neutral-500">Guided Music &amp; Track Recommendation Assistant</p>
          <div className="enter mt-5 flex flex-wrap justify-center gap-2">
            <button className={`chip ${spotifyOn ? 'chip-on' : ''}`} aria-pressed={spotifyOn} onClick={toggleSpotify}>
              {spotifyOn ? `● ${SOURCE} Enriched` : '○ Mode Lokal Deterministik'}
            </button>
          </div>
          {notice && <p role="status" className="mt-3 text-sm text-amber-700">{notice}</p>}
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
          <aside className="enter card p-4 lg:sticky lg:top-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Asisten Rekomendasi</h2>
              <button className="chip" onClick={reset}>Reset / Ubah Preferensi</button>
            </div>
            <div ref={chatBox} data-lenis-prevent aria-live="polite" className="mt-3 flex h-72 flex-col gap-2 overflow-y-auto">
              {messages.map((m, i) => (
                <motion.p key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${m.from === 'bot' ? 'self-start bg-[#F5F5F7]' : 'self-end bg-[#0071E3] text-white'}`}>
                  {m.text}
                </motion.p>
              ))}
            </div>
            {step < 3 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {STEPS[step].options.map(([label, value]) => <button key={label} className="chip" onClick={() => answer(label, value)}>{label}</button>)}
              </div>
            )}
            <form onSubmit={submit} className="mt-3 flex gap-2">
              <input value={input} onChange={(e) => setInput(e.target.value)} aria-label="Pesan" placeholder="cari yang tenang buat fokus"
                className="min-w-0 flex-1 rounded-full border border-black/10 px-4 py-2 text-sm" />
              <button className="chip chip-on">Kirim</button>
            </form>
            <p className="mt-4 text-xs font-medium text-neutral-500">Skenario demo</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PRESETS.map((p) => <button key={p.id} className="chip" onClick={() => applyPreset(p)}>{p.label}</button>)}
            </div>
          </aside>

          <main className="min-w-0 space-y-5">
            {!ready ? (
              <section className="card p-10 text-center">
                <p className="text-4xl" aria-hidden="true">🎧</p>
                <h2 className="mt-3 text-xl font-semibold">Ceritakan dulu suasanamu</h2>
                <p className="mt-2 text-sm text-neutral-500">Jawab 3 pertanyaan, ketik kalimat bebas, atau pilih skenario demo. Rekomendasi muncul setelah itu.</p>
              </section>
            ) : (<>
            <section className="card p-5">
              <div className="flex flex-wrap gap-2">
                {Object.entries(METHODS).map(([k, label]) => (
                  <button key={k} className={`chip ${config.method === k ? 'chip-on' : ''}`} aria-pressed={config.method === k} onClick={() => update({ method: k })}>{label}</button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {[ALL, ...CATEGORIES].map((c) => (
                  <button key={c} className={`chip ${config.category === c ? 'chip-on' : ''}`} aria-pressed={config.category === c} onClick={() => update({ category: c })}>{c}</button>
                ))}
              </div>
              <p className="mt-3 text-sm tabular-nums text-neutral-500">{ranking.length} dari {TRACKS.length} lagu lolos filter</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {ATTRIBUTES.map((a, i) => (
                  <label key={a.key} className="text-sm">
                    <span className="flex justify-between tabular-nums">
                      <span>{a.label}</span><span className="text-neutral-500">{config.pref[i]}/10 · w={weights[i].toFixed(3)}</span>
                    </span>
                    <input type="range" min="1" max="10" value={config.pref[i]} className="w-full accent-[#0071E3]"
                      onChange={(e) => update({ pref: config.pref.map((v, j) => (j === i ? Number(e.target.value) : v)) })} />
                  </label>
                ))}
              </div>
            </section>

            <section className="space-y-3" aria-label="Top 5 rekomendasi">
              <h2 className="text-2xl font-semibold tracking-tight">Top {top.length} Rekomendasi</h2>
              <AnimatePresence mode="popLayout" initial={false}>
                {top.map((r) => {
                  const t = r.track;
                  const why = explain(r, config.pref, config.method);
                  const info = spotifyOn ? meta[t.id] : null;
                  const open = openId ? openId === t.id : r.rank === 1;
                  return (
                    <motion.article key={t.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} whileHover={{ y: -3 }} className="card p-5">
                      <div className="flex items-start gap-4">
                        <span className="w-7 text-2xl font-semibold tabular-nums text-neutral-400">{r.rank}</span>
                        {info?.art
                          ? <img src={info.art} alt={`Sampul album ${t.title}`} className="size-16 shrink-0 rounded-lg sm:size-24" />
                          : <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-lg bg-neutral-100 text-2xl text-neutral-400 sm:size-24">♪</span>}
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold">{t.title}</h3>
                          <p className="text-sm text-neutral-500">{t.artist} · {t.vibe_tag} · {t.duration_label}</p>
                          <p className="mt-1 text-sm">{t.short_note}</p>
                        </div>
                        <div className="text-right tabular-nums">
                          <motion.p key={r.score.toFixed(2)} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="text-2xl font-semibold text-[#0071E3]">{r.score.toFixed(2)}</motion.p>
                          <p className="text-xs text-neutral-500">{r.percent.toFixed(1)}% match</p>
                        </div>
                      </div>
                      <div className="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-2">
                        {why.items.map((a) => (
                          <div key={a.label} className="text-xs">
                            <p className="flex justify-between tabular-nums text-neutral-500"><span>{a.label}</span><span>{a.x}/10</span></p>
                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-neutral-200">
                              <motion.div className="h-full rounded-full bg-[#0071E3]" initial={{ width: 0 }} animate={{ width: `${a.x * 10}%` }} transition={{ duration: 0.6 }} />
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                        <button className="cursor-pointer text-[#0071E3]" aria-expanded={open} onClick={() => setOpenId(open ? 'none' : t.id)}>Kenapa Lagu Ini Direkomendasikan?</button>
                        <a href={(useSpotify && info?.url) || searchLink(t)} target="_blank" rel="noreferrer" aria-label="Buka di Spotify" title="Buka di Spotify">
                          <SiSpotify className="size-6 text-[#1DB954]" />
                        </a>
                        {!useSpotify && info?.url && (
                          <a href={info.url} target="_blank" rel="noreferrer" aria-label="Dengar di Apple Music" title="Dengar di Apple Music">
                            <SiApplemusic className="size-6 text-[#FA243C]" />
                          </a>
                        )}
                      </div>
                      {open && <div className="mt-2 rounded-xl bg-[#FBFBFD] p-3 text-sm"><p>{why.reason}</p><p className="mt-1 text-neutral-500">{why.tradeoff}</p></div>}
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </section>

            <section className="reveal card p-5">
              <h2 className="text-xl font-semibold">Before vs. After</h2>
              {!previous ? <p className="mt-2 text-sm text-neutral-500">Ubah preferensi sekali untuk melihat perbandingan.</p> : (
                <>
                  <p className="mt-1 text-xs tabular-nums text-neutral-500">
                    Sebelum: {METHODS[previous.config.method]}, {previous.config.category}, U=[{previous.config.pref.join(', ')}]<br />
                    Sesudah: {METHODS[config.method]}, {config.category}, U=[{config.pref.join(', ')}]
                  </p>
                  {!sameMethod && <p className="mt-1 text-xs text-amber-700">Metode berbeda: selisih skor tidak dibandingkan, hanya peringkat.</p>}
                  <div data-lenis-prevent className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[520px] text-sm tabular-nums">
                      <thead className="text-left text-neutral-500"><tr><th>Rank</th><th>Lagu</th><th>Sebelum</th><th>Δ Rank</th><th>Skor</th><th>Δ Skor</th></tr></thead>
                      <tbody>
                        {rows.slice(0, 10).map((r) => (
                          <motion.tr layout key={r.track.id} className="border-t border-black/5">
                            <td className="py-2">{r.rank}</td><td className="pr-2">{r.track.title}</td>
                            <td>{r.delta === null ? '—' : r.rank + r.delta}</td>
                            <td className={r.delta > 0 ? 'text-green-700' : r.delta < 0 ? 'text-red-600' : ''}>
                              {r.isNew ? 'NEW' : r.delta > 0 ? `▲ +${r.delta}` : r.delta < 0 ? `▼ ${r.delta}` : '—'}
                            </td>
                            <td>{r.score.toFixed(2)}</td>
                            <td>{sameMethod && r.scoreDiff !== null ? signed(r.scoreDiff, 2) : '—'}</td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>

            {found.length > 0 && (
              <section className="card p-5">
                <h2 className="text-xl font-semibold">Temuan lain dari {SOURCE}</h2>
                <p className="text-xs text-neutral-500">Hasil pencarian "{mood}" di {SOURCE}. Tidak ikut dinilai oleh engine.</p>
                <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {found.map((x) => (
                    <li key={x.id}>
                      <a href={x.url} target="_blank" rel="noreferrer">
                        {x.art && <img src={x.art} alt={`Sampul album ${x.title}`} className="aspect-square w-full rounded-lg" />}
                        <p className="mt-2 text-sm font-medium">{x.title}</p>
                        <p className="text-xs text-neutral-500">{x.artist}</p>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {spotifyOn && (
              <section className="card p-5">
                <h2 className="font-semibold">Cari langsung di {SOURCE}</h2>
                <p className="text-xs text-neutral-500">Hasil pencarian tidak ikut dinilai.</p>
                <form onSubmit={runSearch} className="mt-2 flex gap-2">
                  <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Cari lagu" className="min-w-0 flex-1 rounded-full border border-black/10 px-4 py-2 text-sm" />
                  <button className="chip chip-on">Cari</button>
                </form>
                <ul className="mt-2 text-sm">{live.map((x) => <li key={x.id}><a className="text-[#0071E3]" href={x.url} target="_blank" rel="noreferrer">{x.title} – {x.artist}</a></li>)}</ul>
              </section>
            )}
            </>)}
          </main>
        </div>
        <footer className="reveal mt-10 text-center text-xs text-neutral-500">Proyek Akademik AI · Kategori F: Recommendation System · Nilai atribut bersifat subjektif.</footer>
      </div>
    </MotionConfig>
  );
}
