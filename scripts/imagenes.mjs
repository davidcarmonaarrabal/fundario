// Genera public/img/<id>.webp para cada carta del catálogo y src/images.json con las que tienen imagen.
//
//   node scripts/imagenes.mjs "<carpeta Sugimori>" "<carpeta RESTANTES>"
//
// La carpeta Sugimori es la que contiene «Pokémon By Generation». Las imágenes se recortan,
// se reducen a 320 px como máximo y se guardan en WebP con calidad 75 (lo mismo que hace squish.addy.ie por defecto).
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const [sugimori, restantes] = process.argv.slice(2)
if (!sugimori) { console.error('Uso: node scripts/imagenes.mjs "<carpeta Sugimori>" ["<carpeta RESTANTES>"]'); process.exit(1) }
const root = path.resolve(import.meta.dirname, '..')
const cat = JSON.parse(fs.readFileSync(path.join(root, 'src/catalog.json'), 'utf8'))
const SIZE = 320, QUALITY = 75

// 1. Imágenes de Sugimori, con nombres como «0006 Charizard Mega X.png».
const files = []
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(path.join(d, e.name)) : files.push(path.join(d, e.name)) }
walk(path.join(sugimori, 'Pokémon By Generation'))
const simp = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9%]/g, '')
const byNum = new Map()
for (const f of files) {
  const m = path.basename(f).match(/^(\d{4}) ?(.*)\.png$/i)
  if (!m) continue
  const num = Number(m[1])
  if (!byNum.has(num)) byNum.set(num, new Map())
  byNum.get(num).set(m[2].replace(/-Gigantamax$/, ' Gigantamax').trim(), f)
}

// Lo que se busca a partir del nombre inglés: «Galarian Darmanitan Zen Mode» → «Galar Zen».
const REGION = { Alolan: 'Alola', Galarian: 'Galar', Hisuian: 'Hisui', Paldean: 'Paldea' }
const DROP = /\b(Forme|Form|Cloak|Style|Mode|Breed|Mask|Striped|Face)\b/g
function wanted(en, species) {
  let s = en, region = '', mega = '', gmax = ''
  for (const [k, v] of Object.entries(REGION)) if (s.startsWith(k + ' ')) { region = v; s = s.slice(k.length + 1) }
  if (s.startsWith('Mega ')) { mega = 'Mega'; s = s.slice(5) }
  if (s.startsWith('Gigantamax ')) { gmax = 'Gigantamax'; s = s.slice(11) }
  if (s.startsWith('Primal ')) { mega = 'Primal'; s = s.slice(7) }
  s = s.replace(species, '').replace(DROP, '').replace(/-/g, ' ').trim()
  return [region, gmax, mega, s].filter(Boolean).join(' ')
}
// Nombres de archivo que no siguen la regla.
const FILE = {
  '0122-mr-mime': 'Mr. Mime', '0250-ho-oh': 'Ho-Oh', '0772-type-null': 'Type Null',
  '0782-jangmo-o': 'Jangmo o', '0783-hakamo-o': 'Hakamo o', '0784-kommo-o': 'Kommo o',
  '0585-deerling': 'Deerling Spring', '0586-sawsbuck': 'Sawsbuck Spring', '0875-eiscue': 'Eiscue Ice', '0875-eiscue-deshielo': 'Eiscue Noice',
  '0421-cherrim': 'Cherrim Overcast', '0421-cherrim-forma-sol': 'Cherrim Sunny',
  '0412-burmy-planta': 'Burmy Plant', '0412-burmy-arena': 'Burmy Sandy', '0412-burmy-basura': 'Burmy Trash',
  '0413-wormadam-planta': 'Wormadam Plant', '0413-wormadan-arena': 'Wormadam Sandy', '0413-wormadan-basura': 'Wormadam Trash',
  '0521-unfezant-hembra': 'Unfezant Female', '0521-unfezant-macho': 'Unfezant Male',
  '0550-basculin-raya-azul': 'Basculin Blue', '0550-basculin-raya-roja': 'Basculin Red', '0550-basculin-raya-blanca': 'Basculin White',
  '0658-greninja-ash': 'Greninja Ash', '0668-pyroar-hembra': 'Pyroar Female', '0668-pyroar-macho': 'Pyroar Male',
  '0678-meowstic-hembra': 'Meowstic Female', '0678-meowstic-macho': 'Meowstic Male',
  '0718-zygarde-10': 'Zygarde 10Percent', '0718-zygarde-50': 'Zygarde', '0718-zygarde-100': 'Zygarde Complete',
  '0741-oricorio-apasionado': 'Oricorio', '0745-lycanroc-diurno': 'Lycanroc', '0800-ultra-necrozma': 'Necrozma Ultra',
  '0849-toxtricity-forma-aguda': 'Toxtricity Amped', '0849-toxtricity-forma-grave': 'Toxtricity Low Key', '0849-toxtricity-gigamax': 'Toxtricity Gigantamax',
  '0876-indeedee-hembra': 'Indeedee Female', '0876-indeedee-macho': 'Indeedee Male',
  '0877-morpeko-saciado': 'Morpeko Full', '0877-morpeko-voraz': 'Morpeko Hangry',
  '0892-urshifu-estilo-brusco': 'Urshifu Single Strike', '0892-urshifu-estilo-fluido': 'Urshifu Rapid Strike',
  '0829-urshifu-estilo-brusco-gigamax': 'Urshifu Gigantamax Single Strike', '0892-urshifu-estilo-fluido-gigamax': 'Urshifu Gigantamax Rapid Strike',
  '0964-palafin-ingenuo': 'Palafin Zero', '0964-palafin-heroico': 'Palafin Hero',
  '1017-ogerpon-teal-mask': 'Ogerpon Teal Mask', '1017-ogerpon-wellspring-mask': 'Ogerpon Wellspring Mask',
  '1017-ogerpon-cornerstone-mask': 'Ogerpon Cornerstone Mask', '1017-ogerpon-hearthflame-mask': 'Ogerpon Hearthflame Mask',
}
// 2. Imágenes sueltas de la carpeta RESTANTES (sobre todo Megas de Leyendas Pokémon: Z-A).
const EXTRA = {
  '0026-mega-raichu-x': 'Mega-Raichu_X.png', '0026-mega-raichu-y': 'Mega-Raichu_Y.png', '0071-mega-victreebel': 'Mega-Victreebel.png',
  '0149-mega-dragonite': 'images.jpg', '0154-mega-meganium': '154_f2.png', '0160-mega-feraligatr': '160_f2.png',
  '0358-mega-chimecho': '358_f2.png', '0359-mega-absol-z': 'artwork-shiny.webp', '0398-mega-staraptor': '398_f2.png',
  '0445-mega-garchomp-z': '0445-mega-z.webp', '0448-mega-lucario-z': 'gaatrwsmzpfg1.png', '0478-mega-froslass': '478_f2.png',
  '0485-mega-heatran': '485_f2.png', '0491-mega-darkrai': '491_f2.png', '0500-mega-emboar': '500_f2.png',
  '0530-mega-excadrill': '530_f2.png', '0545-mega-scolipede': '545_f2.png', '0609-mega-chandelure': '609_f2.png',
  '0623-mega-golurk': '623_f2.png', '0652-mega-chesnaught': '652_f2.png', '0655-mega-delphox': '655_f2.png',
  '0670-floette-de-az': 'Floette_eterna.png', '0678-mega-meowstic': '678_f3.png', '0687-mega-malamar': '687_f2.png',
  '0689-mega-barbaracle': '689_f2.png', '0740-mega-crabominable': '740_f2.png', '0768-mega-golisopod': '768_f2.png',
  '0780-mega-drampa': '780_f2.png', '0801-mega-magearna': '801_f3.png', '0807-mega-zeraora': '807_f2.png',
  '0870-mega-falinks': '870_f2.png', '0952-mega-scovillain': '180px-Mega-Scovillain.png', '0970-mega-glimmora': '10321-glimmora-mega-shiny.png',
  '0978-mega-tatsugiri': '0978-mega.webp', '0998-mega-baxcalibur': '998_f2.png',
}

const source = {}, missing = []
for (const [id, , num, , , en] of cat) {
  if (restantes && EXTRA[id]) { source[id] = path.join(restantes, EXTRA[id]); continue }
  const map = byNum.get(num) || new Map()
  const species = [...map.keys()].sort((a, b) => a.length - b.length)[0] || en
  let hit = FILE[id] ? map.get(FILE[id]) : null
  if (!hit && !FILE[id]) {
    const want = simp(wanted(en, species))
    for (const [k, f] of map) if (simp(k.replace(species, '')) === want) { hit = f; break }
  }
  if (hit) source[id] = hit
  else missing.push(`${id} (${en})`)
}

const out = path.join(root, 'public/img')
fs.mkdirSync(out, { recursive: true })
for (const f of fs.readdirSync(out)) if (f.endsWith('.webp') && !source[f.slice(0, -5)]) fs.rmSync(path.join(out, f))

let bytes = 0, done = 0
const ids = Object.keys(source)
const queue = [...ids]
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let id; (id = queue.shift());) {
    const info = await sharp(source[id]).trim({ threshold: 4 })
      .resize(SIZE, SIZE, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: QUALITY, effort: 6, alphaQuality: 90, smartSubsample: true })
      .toFile(path.join(out, id + '.webp'))
    bytes += info.size
    if (++done % 200 === 0) console.log(`${done}/${ids.length}`)
  }
}))

const order = cat.map((r) => r[0]).filter((id) => source[id])
fs.writeFileSync(path.join(root, 'src/images.json'), JSON.stringify(order) + '\n')
console.log(`${order.length} imágenes, ${(bytes / 1024 / 1024).toFixed(1)} MB en total, ${(bytes / order.length / 1024).toFixed(1)} KB de media`)
if (missing.length) console.log(`Sin imagen (${missing.length}):\n  ` + missing.join('\n  '))
