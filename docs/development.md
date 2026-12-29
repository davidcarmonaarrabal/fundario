# Development

React and Vite on the front end, Supabase (Postgres, Auth and Storage) behind it. See the [README](../README.md#run-it-locally) to run the app locally. With Node.js 22.11 or earlier, `npm run dev` can fail with "Cannot find native binding".

## Tests

`npm test` checks the database permissions against a test Postgres, the collection logic, and Excel import and export.

GitHub Actions runs the tests and the build on every push to `main` and on every pull request (`.github/workflows/pruebas.yml`).

## Where things are

| File | What it does |
|---|---|
| `supabase/schema.sql` | Tables, permissions and catalog |
| `supabase/config.toml` | Supabase account settings |
| `src/catalog.json` | List of cards. If you change it, add the row to `schema.sql` too |
| `src/model.js` | Collection logic: states, forms that count, binder pages, history |
| `src/store.js` | Session, loading and saving |
| `src/Album.jsx` | Album view |
| `src/Card.jsx` | Card details |
| `src/Binder.jsx` | Binder view |
| `src/Hunt.jsx` | Cards still to find |
| `src/Progress.jsx`, `src/History.jsx` | Stats and the progress chart |
| `src/Profile.jsx` | Profile, friends, requests and search |
| `src/Friend.jsx` | A friend's collection |
| `src/News.jsx` | News of the cards friends add |
| `src/Wanted.jsx` | The specific cards a friend (or a shared collection) is looking for |
| `src/Shared.jsx` | Public page of a shared collection |
| `src/Collection.jsx` | Read-only view used by shared links and friends |
| `src/install.js`, `src/Install.jsx` | Invitation to install the app: a button where the browser allows it, steps on iPhone and iPad |
| `src/Tour.jsx` | Guided tour for new users. It opens by itself once, on an empty album; the steps are in `STEPS` |
| `src/tcgdex.js` | Card search on TCGdex |
| `src/excel.js` | Excel import and export |
| `src/i18n.js` | Spanish and English texts |
| `src/Legal.jsx` | Privacy policy and terms |
| `src/app.css` | Colors and layout |

## Which forms count

Each person chooses whether alternate forms, Mega (including Ash-Greninja and the Primals), Gigantamax (including Eternamax) and regional forms count towards completion. With alternate forms off, species without a base form (Burmy, Oricorio, Meowstic…) are completed by a card of any of their forms.

Preferences are saved in the account.

## Illustrations

Illustrations are in `public/img` (WebP, 320 px at most, quality 75), and `src/images.json` lists the ones that exist. To regenerate them, for example after adding new images:

```sh
node scripts/imagenes.mjs "<Sugimori folder containing 'Pokémon By Generation'>" "<RESTANTES folder>"
```

Images in the RESTANTES ("remaining") folder are assigned by hand in the script's `EXTRA` list. Cards without an image show only their number and name.

## Real cards (TCGdex)

The search in the card details uses [TCGdex](https://tcgdex.dev), which is free and needs no key. The search language depends on the card's:

- Japanese, Korean and Chinese cards are searched in Japanese, using the species' Japanese name from `src/names-ja.json`.
- Spanish cards are searched in Spanish.
- All others are searched in English.
- With no language set, the app's language is used.

Choosing a card saves its link (`tcg_id` and `tcg_image`) and fills in the set, number, era, year and illustrator. Language and category are filled in only if they were empty. The album then shows the card's picture instead of the illustration.

Cards that are missing or upgradable can also have a wanted card (`want_id`, `want_image` and `want_info`), picked with the same search. It is kept apart from the card you own and shows in To find, in shared links and to friends. "I got it!" turns it into the owned card, as final.

`src/names-ja.json` is generated from the [PokéAPI CSV](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv):

```sh
node scripts/nombres-ja.mjs pokemon_species_names.csv
```

## Binder

Page formats are 2×2, 3×3, 4×2, 3×4, 4×3 and 4×4 (columns × rows), and each generation can start on a new page. Both options are saved in the account. On a computer you see two pages at once, with the first one on the right, as in a real binder. Turn pages with the buttons, the slider, the arrow keys or by swiping.

`binderPages` in `src/model.js` splits the cards into pages. **Save image** downloads the visible page as a PNG, or opens the share menu on a phone; `src/snapshot.js` draws it.

## Sharing and progress

- **Share link**: Settings creates a `/c/<code>` link that shows the binder and the missing cards, read-only and without notes or annotations. The `shared_collection` function in `schema.sql` serves it, and turning sharing off deletes the code.
- **Progress over time**: the database records when each card was obtained and when it became final (`obtained_at`, `final_at`). Cards from before this feature use the date of their last change.
- **Bulk selection**: in the album, "Select several" marks many cards at once, with undo.

## Profile and friends

- **Profile** (`/perfil`): a unique username (3 to 20 lowercase letters, numbers or `_`), a display name and a photo. The browser crops the photo and reduces it to 256 px (`src/photo.js`); it is stored in the `avatars` bucket of Supabase Storage, inside each account's folder.
- **Friends**: people are found by the start of their username and sent a request. Once it is accepted, each can see the other's collection at `/amigos/<username>`, without notes or annotations.
- **News**: the profile page lists how many cards each friend added per day over the last 30 days (`friends_news`), and "See" shows which ones, nine per page (`src/News.jsx`). Days follow the viewer's time zone.
- **Permissions**: the database decides who sees what, through the `profiles` and `friendships` tables and the `befriend`, `unfriend`, `my_friends`, `search_profiles`, `friend_collection` and `friends_news` functions.

## Security

- **Database**: every table has row-level permissions, so people only read and change their own data. Anything shown to others (shared link, friends, search) comes from functions that check permission and return the minimum: never notes, annotations, emails or internal ids. Friendships can only be changed through those functions, which limit unanswered requests (30) and friends (500). A rejected request cannot be sent again.
- **Photos**: WebP or JPEG only, up to 512 KB, at most 5 per person and only in their own folder.
- **Names**: some usernames are reserved (`admin`, `soporte`, `fundario…`), and display names reject invisible characters and characters that reverse the text.
- **Website** (`vercel.json`): the content policy only allows the site's own code and connections to this Supabase project and TCGdex. If you change Supabase project, update its address there.
- **Accounts** (`supabase/config.toml`): passwords of at least 8 characters, confirmed email, and a recent sign-in to change the password.
