// Búsqueda de cartas reales en TCGdex (https://tcgdex.dev): gratuita, sin clave y en varios idiomas.
const API = 'https://api.tcgdex.net/v2'
export const ASSETS = 'https://assets.tcgdex.net/'

// Idiomas de la ficha (como se escriben en el Excel) y su código en TCGdex.
export const LANGS = [
  ['Español', 'es'], ['Inglés', 'en'], ['Japonés', 'ja'], ['Italiano', 'it'], ['Francés', 'fr'],
  ['Alemán', 'de'], ['Portugués', 'pt-br'], ['Coreano', 'ko'], ['Chino', 'zh-tw'],
]
const languageOf = (code) => LANGS.find(([, c]) => c === code)?.[0] || null

// Idiomas en los que se busca: las cartas asiáticas (japonés, coreano, chino) se buscan siempre en
// japonés; las occidentales, en inglés, salvo las españolas, que se buscan en español.
export const SEARCH_LANGS = ['es', 'en', 'ja']
export function searchLang(language, fallback) {
  const l = String(language || '').trim().toLowerCase()
  if (!l) return fallback
  if (/^(japon|japan|corea|korea|chin)/.test(l) || ['ja', 'ko', 'zh', 'zh-tw'].includes(l)) return 'ja'
  if (/^(espa|spani|castell)/.test(l) || l === 'es') return 'es'
  return 'en'
}

// Las series de TCGdex con el nombre de era que se usa en el álbum.
const ERA = {
  base: 'Base', gym: 'Base', neo: 'Neo', lc: 'Legendary Collection', ecard: 'e-Card', ex: 'ex', pop: 'POP',
  dp: 'Diamond/Pearl', pl: 'Platinum', hgss: 'HeartGold & SoulSilver', col: 'HeartGold & SoulSilver',
  bw: 'Black/White', xy: 'X/Y', sm: 'Sun/Moon', swsh: 'Sword/Shield', sv: 'Scarlet/Violet', me: 'Mega Evolutions',
}

// Las cartas de TCG Pocket (el juego de móvil) no son cartas físicas.
const POCKET = /^(A\d|B\d|P-[AB])/

// Solo se aceptan imágenes de TCGdex: es lo único que la web tiene permitido cargar.
export const validImage = (url) => typeof url === 'string' && url.startsWith(ASSETS) && /^[\w./-]+$/.test(url.slice(ASSETS.length))
export const cardImage = (base, size = 'low') => (validImage(base) ? `${base}/${size}.webp` : null)

async function get(url, signal) {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(res.status === 404 ? 'not-found' : 'network')
  return res.json()
}

export async function search(name, lang, signal) {
  const q = name.trim()
  if (!q) return []
  const list = await get(`${API}/${lang}/cards?name=${encodeURIComponent(q)}`, signal).catch((e) => {
    if (e.message === 'not-found') return []
    throw e
  })
  const exact = q.toLowerCase()
  return (Array.isArray(list) ? list : [])
    .filter((c) => validImage(c.image) && !POCKET.test(c.id))
    // Primero las que se llaman igual que lo buscado («Mew» antes que «Mewtwo»).
    .sort((a, b) => (b.name.toLowerCase().startsWith(exact) - a.name.toLowerCase().startsWith(exact)))
}

// El idioma de la edición, que va en la dirección de la imagen (…tcgdex.net/en/sv/…).
export const imageLang = (base) => (validImage(base) ? base.slice(ASSETS.length).split('/')[0] : 'en')

// Los datos de la carta elegida, con los nombres de campo de la ficha.
export async function details(id, lang, signal) {
  const card = await get(`${API}/${lang}/cards/${encodeURIComponent(id)}`, signal)
  const set = card.set?.id ? await get(`${API}/${lang}/sets/${encodeURIComponent(card.set.id)}`, signal).catch(() => null) : null
  const official = card.set?.cardCount?.official
  return {
    tcg_id: card.id,
    tcg_image: validImage(card.image) ? card.image : null,
    set_name: card.set?.name || null,
    number: official && /^\d+$/.test(card.localId) ? `${card.localId}/${String(official).padStart(String(card.localId).length, '0')}` : card.localId || null,
    artist: card.illustrator || null,
    year: set?.releaseDate?.slice(0, 4) || null,
    era: set?.serie ? ERA[set.serie.id] || set.serie.name : null,
    language: languageOf(lang),
    rarity: card.rarity || null,
  }
}
