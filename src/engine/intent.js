// Parser frasa bahasa Indonesia berbasis aturan (tanpa LLM), deterministik.
// Urutan preferensi: [energi, fokus, hangat, santai]
export const DEFAULT_PREF = [5, 5, 5, 5];

export const PRESETS = [
  { id: 'chill', label: 'Chill Loyalist / Santai', category: 'Santai & Chill', pref: [3, 6, 7, 10] },
  { id: 'mellow', label: 'Mellow & Reflektif', category: 'Galau & Mellow', pref: [3, 5, 2, 7] },
  { id: 'warm', label: 'Soft Pop Hangat', category: 'Semua', pref: [6, 4, 10, 6] },
  { id: 'focus', label: 'Fokus Tenang', category: 'Fokus & Kerja', pref: [2, 10, 5, 8] },
];

const RULES = [
  { re: /\b(fokus|belajar|kerja|ngoding|nugas|konsentrasi)\b/, set: { 1: 10, 0: 3 }, category: 'Fokus & Kerja', tag: 'fokus' },
  { re: /\b(santai|chill|rileks|relax|rebahan)\b/, set: { 3: 9, 0: 3 }, category: 'Santai & Chill', tag: 'santai' },
  { re: /\b(mellow|galau|sedih|reflektif|melankolis|patah hati)\b/, set: { 2: 3, 0: 3 }, category: 'Galau & Mellow', tag: 'mellow' },
  { re: /\b(semangat|enerjik|energik|cepat|upbeat|olahraga|gym)\b/, set: { 0: 9, 3: 3 }, category: 'Enerjik & Semangat', tag: 'berenergi' },
  { re: /\b(hangat|ceria|bahagia|romantis|soft pop)\b/, set: { 2: 9 }, tag: 'hangat' },
  { re: /\b(tenang|kalem|pelan|adem)\b/, set: { 0: 2, 3: 9 }, tag: 'tenang' },
  { re: /\b(malam|tidur)\b/, set: { 0: 3, 3: 9 }, tag: 'suasana malam' },
];

export function parseIntent(text, pref, category) {
  const clean = text.toLowerCase().replace(/\b(tidak|nggak|gak|ga|jangan|bukan)\s+(mau\s+|terlalu\s+|yang\s+)?[a-z]+/g, ' ');
  const negated = clean.trim() !== text.toLowerCase().trim();
  const hits = RULES.filter((r) => r.re.test(clean));
  if (!hits.length) return { matched: false, negated };

  // Nilai atribut yang disebut beberapa aturan dirata-rata
  const bucket = {};
  hits.forEach((h) => Object.entries(h.set).forEach(([i, v]) => (bucket[i] ||= []).push(v)));
  const next = pref.map((v, i) => (bucket[i] ? Math.round(bucket[i].reduce((a, b) => a + b, 0) / bucket[i].length) : v));

  const cats = [...new Set(hits.map((h) => h.category).filter(Boolean))];
  const isChange = /\b(ubah|ganti|lebih|tambah)\b/.test(clean);
  // "ubah/lebih..." atau campuran beberapa kategori => buka semua kategori
  const nextCategory = isChange || cats.length > 1 ? 'Semua' : cats[0] || category;
  return { matched: true, negated, pref: next, category: nextCategory, tags: hits.map((h) => h.tag) };
}
