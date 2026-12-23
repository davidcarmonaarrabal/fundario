// Genera src/names-ja.json: el nombre japonés (katakana) de cada especie, en orden de Pokédex.
// Fuente: pokemon_species_names.csv de PokéAPI (https://github.com/PokeAPI/pokeapi, data/v2/csv).
// Uso: node scripts/nombres-ja.mjs ruta/a/pokemon_species_names.csv
import { readFileSync, writeFileSync } from 'node:fs'

const csv = process.argv[2]
if (!csv) throw new Error('Falta la ruta del CSV de PokéAPI')
const catalog = JSON.parse(readFileSync(new URL('../src/catalog.json', import.meta.url)))
const max = Math.max(...catalog.map((r) => r[2]))
const names = Array(max).fill(null)
for (const line of readFileSync(csv, 'utf8').split(/\r?\n/).slice(1)) {
  const [id, lang, name] = line.split(',')
  if (lang === '1' && +id >= 1 && +id <= max) names[+id - 1] = name
}
const missing = names.map((n, i) => (n ? null : i + 1)).filter(Boolean)
if (missing.length) throw new Error(`Sin nombre japonés: ${missing.join(', ')}`)
writeFileSync(new URL('../src/names-ja.json', import.meta.url), JSON.stringify(names) + '\n')
console.log(`${names.length} nombres japoneses`)
