<div align="center">

<img src="public/favicon.svg" width="96" alt="Fundario logo">

# Fundario

**Complete the National Pokédex in Pokémon TCG cards, sleeve by sleeve.**

[![Tests](https://github.com/davidcarmonaarrabal/fundario/actions/workflows/pruebas.yml/badge.svg)](https://github.com/davidcarmonaarrabal/fundario/actions/workflows/pruebas.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-43214a)](LICENSE)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3fcf8e?logo=supabase&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-f0b93a)

### [Open the app →](https://fundario.vercel.app)

<img src="docs/img/album.webp" width="820" alt="Album view: Generation 1 cards marked as final, upgradable or missing">

</div>

Fundario tracks one goal: owning a card of every Pokémon. Each sleeve is **missing**, **upgradable** (you have a card, but want a better one) or **final**. You choose whether alternate, Mega, Gigantamax and regional forms count.

## Features

- **Album**: browse by generation, illustrator, year, era, set, category or language, and update many cards at once.
- **Binder**: see your collection as a physical binder, from 2×2 to 4×4 pages, and save any page as an image.
- **Real cards**: look up the exact card you own on [TCGdex](https://tcgdex.dev) to fill in its details and show its picture.
- **To find**: a list of everything you still need, with the exact artwork you want for each Pokémon.
- **Stats**: progress by generation and over time.
- **Sharing**: a read-only link to your collection, or add friends, see each other's and get news of the cards they add. Your notes stay private.
- **Excel**: import and export your whole album.
- **Guided tour**: a short walkthrough for new users, which you can replay from Settings.
- **Phone and desktop**: installable, in English and Spanish, with light and dark themes.

## Screenshots

| Binder | Stats |
|---|---|
| <img src="docs/img/binder.webp" alt="Binder view: two 3×3 pages side by side"> | <img src="docs/img/progress.webp" alt="Stats view: totals and a chart of progress over time"> |

<p align="center">
<img src="docs/img/mobile.webp" width="260" alt="Album on a phone, dark theme">
&nbsp;&nbsp;
<img src="docs/img/mobile-binder.webp" width="260" alt="Binder on a phone, dark theme">
</p>

## Run it locally

You need Node.js 22.12 or later.

```sh
git clone https://github.com/davidcarmonaarrabal/fundario.git
cd fundario
npm install
npm run dev
```

With nothing configured, it opens in **demo mode**: no accounts, and your data stays in the browser.

## Install it on your phone

On a phone, the app offers to install itself. You can also do it by hand:

- **Android (Chrome)**: menu > **Install app**.
- **iPhone (Safari)**: Share > **Add to Home Screen**.

## Documentation

- [Deployment](docs/deployment.md): publish your own copy with Supabase and Vercel.
- [Development](docs/development.md): code layout, tests, images, card search and security.

The code comments and commit history are in Spanish.

## License

The code is released under the [MIT License](LICENSE). Pokémon illustrations, names and trademarks belong to their respective owners and are not covered by it. Fundario is an unofficial fan project.
