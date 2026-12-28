// Imagen de una o dos páginas de la carpeta, para guardarla o compartirla.
// Se dibuja en un canvas: fondo morado, páginas blancas y cada funda con su carta, su ilustración o vacía.
import { imageOf, pickItem, stateOf } from './model.js'
import { cardImage } from './tcgdex.js'
import { slotName, t } from './i18n.js'

const C = { plum: '#43214a', sheet: '#ffffff', ink: '#241528', soft: '#6a5a6e', line: '#d9cfdc', empty: '#efe9f1', gold: '#f0b93a', green: '#5fb27c', mark: '#5a3561', markLine: '#a98ab0' }
const FONT = '"Archivo Variable", system-ui, sans-serif'
// La misma funda del logo (312 × 434), escalada al tamaño de cada hueco.
const SLEEVE = new Path2D('M42 0H97A59 59 0 0 0 215 0H270A42 42 0 0 1 312 42V392A42 42 0 0 1 270 434H42A42 42 0 0 1 0 392V42A42 42 0 0 1 42 0Z')
const LOGO = ['gold', 'green', 'mark', 'green', 'gold', 'gold']

const load = (src, cors) => new Promise((resolve) => {
  const img = new Image()
  if (cors) img.crossOrigin = 'anonymous'
  img.onload = () => resolve(img)
  img.onerror = () => resolve(null) // sin imagen se dibuja la funda igual
  img.src = src
})

const roundRect = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r) }

function sleeveAt(ctx, x, y, w, h, fill, stroke) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(w / 312, h / 434)
  ctx.fillStyle = fill
  ctx.fill(SLEEVE)
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 6 / (w / 312); ctx.stroke(SLEEVE) }
  ctx.restore()
}

function logo(ctx, x, y, h) {
  const w = h * (3 * 312 + 2 * 56) / (2 * 434 + 56), sw = w * 312 / (3 * 312 + 2 * 56), sh = sw * 434 / 312, g = sw * 56 / 312
  LOGO.forEach((c, k) => sleeveAt(ctx, x + (k % 3) * (sw + g), y + Math.floor(k / 3) * (sh + g), sw, sh, C[c], c === 'mark' ? C.markLine : null))
  return w
}

function fitText(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text
  let s = text
  while (s.length > 1 && ctx.measureText(s + '…').width > max) s = s.slice(0, -1)
  return s + '…'
}

// pages: [{ n, slots }] (una o dos). Devuelve un PNG.
export async function snapshot({ pages, cards, cols, rows }) {
  await document.fonts?.load(`750 20px ${FONT}`).catch(() => {})
  const sw = 220, sh = Math.round(sw * 88 / 63), gap = 14, pad = 22
  const pw = pad * 2 + cols * sw + (cols - 1) * gap, ph = pad * 2 + rows * sh + (rows - 1) * gap + 34
  const margin = 48, head = 96, foot = 56, between = pages.length > 1 ? 6 : 0
  const W = margin * 2 + pages.length * pw + between, H = head + ph + foot + margin / 2
  const scale = 2
  const canvas = Object.assign(document.createElement('canvas'), { width: W * scale, height: H * scale })
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)

  // Las imágenes se piden todas a la vez.
  const items = pages.flatMap((p) => p.slots.filter(Boolean)).map((s) => {
    const item = pickItem(s, cards), card = cards[item.id], real = cardImage(card?.tcg_image, 'high')
    return { s, state: stateOf(card), real, art: imageOf(item) }
  })
  const imgs = new Map(await Promise.all(items.map(async (it) => [it.s.id, it.real ? await load(it.real, true) : it.art ? await load(it.art) : null])))
  const info = new Map(items.map((it) => [it.s.id, it]))

  ctx.fillStyle = C.plum
  ctx.fillRect(0, 0, W, H)
  const lw = logo(ctx, margin, 30, 40)
  ctx.fillStyle = '#f8eefa'
  ctx.font = `750 30px ${FONT}`
  ctx.textBaseline = 'middle'
  ctx.fillText('Fundario', margin + lw + 14, 51)
  ctx.textAlign = 'right'
  ctx.font = `600 18px ${FONT}`
  ctx.globalAlpha = 0.8
  ctx.fillText(pages.length > 1 ? t('binder.pagesN', { p: pages.map((p) => p.n + 1).join('–') }) : t('binder.pageN', { n: pages[0].n + 1 }), W - margin, 51)
  ctx.globalAlpha = 1
  ctx.textAlign = 'left'

  pages.forEach((p, i) => {
    const px = margin + i * (pw + between), py = head
    ctx.fillStyle = C.sheet
    roundRect(ctx, px, py, pw, ph, pages.length > 1 ? (i ? [4, 14, 14, 4] : [14, 4, 4, 14]) : 14)
    ctx.fill()
    p.slots.forEach((s, k) => {
      const x = px + pad + (k % cols) * (sw + gap), y = py + pad + Math.floor(k / cols) * (sh + gap)
      if (!s) { ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; roundRect(ctx, x, y, sw, sh, 10); ctx.stroke(); return }
      const it = info.get(s.id), img = imgs.get(s.id)
      if (it.real && img) {
        ctx.save(); roundRect(ctx, x, y, sw, sh, 10); ctx.clip()
        ctx.drawImage(img, x, y, sw, sh)
        ctx.restore()
        return
      }
      const owned = it.state !== 'falta'
      ctx.fillStyle = it.state === 'definitiva' ? C.gold : it.state === 'mejorable' ? C.green : C.empty
      roundRect(ctx, x, y, sw, sh, 10); ctx.fill()
      if (!owned) { ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ctx.stroke() }
      ctx.fillStyle = owned ? C.ink : C.soft
      ctx.font = `750 26px ${FONT}`
      ctx.textBaseline = 'top'
      ctx.textAlign = 'center'
      ctx.fillText(String(s.num).padStart(4, '0'), x + sw / 2, y + 16)
      if (img) {
        const size = sw - 36
        ctx.globalAlpha = owned ? 1 : 0.25
        if (!owned) ctx.filter = 'grayscale(1)'
        ctx.drawImage(img, x + 18, y + 54, size, size)
        ctx.filter = 'none'
        ctx.globalAlpha = 1
      }
      ctx.font = `650 17px ${FONT}`
      ctx.textBaseline = 'alphabetic'
      ctx.fillText(fitText(ctx, slotName(s), sw - 20), x + sw / 2, y + sh - 20)
      ctx.textAlign = 'left'
    })
    const have = p.slots.filter((s) => s && info.get(s.id).state !== 'falta').length, total = p.slots.filter(Boolean).length
    ctx.fillStyle = C.soft
    ctx.font = `500 15px ${FONT}`
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(t('binder.pageN', { n: p.n + 1 }), px + pad, py + ph - 14)
    ctx.textAlign = 'right'
    ctx.fillText(`${have}/${total}`, px + pw - pad, py + ph - 14)
    ctx.textAlign = 'left'
  })

  ctx.fillStyle = '#f8eefa'
  ctx.globalAlpha = 0.55
  ctx.font = `500 15px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText(t('snap.credit', { host: location.host }), W / 2, H - foot / 2 - 4)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/png'))
}

// Comparte la imagen si el dispositivo sabe (móvil) y, si no, la descarga.
export async function shareOrSave(blob, name) {
  const file = new File([blob], name, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Fundario' }); return 'shared' } catch (e) { if (e?.name === 'AbortError') return 'cancelled' }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  return 'saved'
}
