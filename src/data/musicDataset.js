// 24 kandidat lagu. Atribut (1-10) adalah PENILAIAN SUBJEKTIF penyusun untuk keperluan akademik,
// bukan data audio-features Spotify. Durasi bersifat perkiraan.
export const CATEGORIES = ['Fokus & Kerja', 'Santai & Chill', 'Galau & Mellow', 'Enerjik & Semangat'];

export const ATTRIBUTES = [
  { key: 'energy_tempo', label: 'Energi & Tempo' },
  { key: 'focus_suitability', label: 'Kecocokan Fokus' },
  { key: 'mood_warmth', label: 'Kehangatan Mood' },
  { key: 'chill_comfort', label: 'Kenyamanan Santai' },
];

const [F, S, G, E] = CATEGORIES;
// [title, artist, category, vibe_tag, duration, energy, focus, warmth, chill, note]
const rows = [
  ['Seasons', 'wave to earth', F, 'Dreamy Indie', '±4:21', 3, 8, 6, 9, 'Gitar lembut dan vokal yang tidak mendesak.'],
  ['bonfire', 'wave to earth', F, 'Lo-fi Indie', '±4:20', 4, 8, 6, 8, 'Groove pelan yang stabil untuk menemani kerja.'],
  ['Weightless', 'Marconi Union', F, 'Ambient', '±8:00', 1, 10, 5, 10, 'Instrumental ambient, nyaris tanpa distraksi.'],
  ['Experience', 'Ludovico Einaudi', F, 'Neo-Classical', '±5:15', 4, 9, 5, 7, 'Instrumental dengan intensitas yang naik bertahap.'],
  ['Sunset Lover', 'Petit Biscuit', F, 'Chill Electronic', '±3:58', 5, 8, 7, 7, 'Ritme ringan, minim lirik.'],
  ['Everlasting Love', 'Robert Knight', E, 'Retro Soul Pop', '±3:00', 7, 3, 9, 4, 'Soul pop klasik yang cerah.'],

  ['I DO', 'Justin Bieber', S, 'Soft Pop', '±3:44', 4, 6, 9, 8, 'Soft pop hangat bertema komitmen.'],
  ['ALL I CAN TAKE', 'Justin Bieber', S, 'R&B Pop', '±4:08', 6, 5, 7, 7, 'Groove bernuansa retro yang santai.'],
  ['Every Summertime', 'NIKI', S, 'Sunny R&B Pop', '±3:35', 5, 5, 9, 7, 'Nostalgia musim panas yang manis.'],
  ['ILYSB', 'LANY', S, 'Indie Pop', '±3:30', 5, 5, 8, 7, 'Synth pop ringan dan romantis.'],
  ['Best Part', 'Daniel Caesar ft. H.E.R.', S, 'Soul Ballad', '±3:29', 2, 7, 9, 10, 'Duet akustik yang sangat menenangkan.'],

  ['WALKING AWAY', 'Justin Bieber', G, 'Reflective Pop', '±4:04', 5, 5, 5, 6, 'Reflektif tentang bertahan dalam hubungan.'],
  ['Nanti Kita Seperti Ini', 'Batas Senja', G, 'Indie Folk', '±4:30', 3, 6, 7, 8, 'Folk pop pelan berisi harapan.'],
  ['Ghost', 'Justin Bieber', G, 'Pop Ballad', '±2:33', 6, 4, 4, 4, 'Tentang rindu pada yang sudah tiada.'],
  ['I Wanna Be Yours', 'Arctic Monkeys', G, 'Moody Indie', '±3:03', 3, 5, 4, 7, 'Lambat, gelap, dan intim.'],
  ['exile', 'Taylor Swift ft. Bon Iver', G, 'Indie Folk Ballad', '±4:45', 3, 4, 2, 5, 'Duet emosional tentang perpisahan.'],
  ['You\'ll Be in My Heart (versi NIKI)', 'NIKI', G, 'Soft Ballad', '±3:30', 3, 6, 7, 8, 'Balada lembut yang menghibur.'],
  ['Malibu Nights', 'LANY', G, 'Piano Ballad', '±4:46', 2, 5, 2, 6, 'Balada piano patah hati.'],

  ['The Only Exception', 'Paramore', G, 'Acoustic Ballad', '±4:27', 4, 5, 7, 6, 'Balada akustik tentang mulai percaya cinta.'],
  ['Cruel Summer', 'Taylor Swift', E, 'Synth Pop', '±2:58', 8, 2, 7, 2, 'Pop cepat dengan chorus meledak.'],
  ['R U Mine?', 'Arctic Monkeys', E, 'Indie Rock', '±3:21', 9, 2, 4, 1, 'Riff rock yang intens.'],
  ['Shake It Off', 'Taylor Swift', E, 'Dance Pop', '±3:39', 9, 2, 10, 2, 'Sangat ceria dan mengajak bergerak.'],
  ['Peaches', 'Justin Bieber ft. Daniel Caesar & Giveon', E, 'Groovy Pop', '±3:18', 7, 4, 9, 5, 'Groove cerah yang mudah dinikmati.'],
  ['Dancing With Our Hands Tied', 'Taylor Swift', E, 'Electro Pop', '±3:31', 8, 3, 5, 3, 'Beat elektronik yang mendorong.'],
];

export const TRACKS = rows.map(([title, artist, category, vibe_tag, duration_label, e, f, w, c, short_note], i) => ({
  id: `trk-${String(i + 1).padStart(2, '0')}`,
  title, artist, category, vibe_tag, duration_label,
  spotify_query: `${title.replace(/ \(versi NIKI\)/, '')} ${artist.split(' ft.')[0]}`,
  short_note,
  energy_tempo: e, focus_suitability: f, mood_warmth: w, chill_comfort: c,
}));
