# aemctech.com

The website of AEMC Technologies: React and TypeScript on Vite, PHP 8.1 endpoints, MySQL. One build, served from shared hosting.

`docs/ADMIN-GUIDE.md` explains the admin, for the people who run the site.

## Run it

You need Node 22 (`.nvmrc`) and Docker.

```sh
npm ci
cp public/private/config.example.php public/private/config.php   # then fill in the local values below
npm run preview                                                   # build, database and PHP in Docker: http://127.0.0.1:4540/
```

The local database (`docker-compose.yml`) is `aemctech` on `127.0.0.1`, port 3307, user `aemctech`, password `local-only`. Put those in `config.php`. Set `AEMC_DB_PORT` in a `.env` file to move the port, and use the same port in `config.php`. Mail is never sent locally: it lands in `qa/mail/capture.eml`.

`npm run preview:php` serves the same build with your own PHP instead of Docker's. It needs `pdo_mysql` (and `gd` for picture uploads).

| Port | What |
| --- | --- |
| 4540 | `npm run preview` |
| 4541, 4542 | `npm run dev`: PHP, Vite |
| 4544 | `npm run check:htaccess` (Apache, while it runs) |
| 3307 or `AEMC_DB_PORT` | MariaDB 10.6 |

## Scripts

| Script | Does |
| --- | --- |
| `build` | The whole deployable site in `dist/` |
| `check` | Everything below except Lighthouse. **It resets the local database** |
| `check:php`, `check:htaccess`, `check:api`, `check:facts`, `check:links`, `check:contrast` | One check each |
| `test`, `test:e2e` | Unit tests, browser tests |
| `lighthouse`, `screens` | Scores and full-page pictures, in `qa/` |
| `db:up`, `db:reset`, `seed` | Start the local database; reset it; rebuild `database/seed.sql` from `content/` |
| `og`, `render:core`, `admin-guide` | Make pictures. Run by hand; the output is committed |

`node scripts/film.mjs <name> <path> <WxH> "<steps>"` plays a visit in Chromium (wheel, touch swipes, keys, clicks) and lays the frames out on contact sheets in `qa/film/`, to judge motion by eye.

## How pages are made

- **Static pages** (home, about, engineering, markets, the three notes, contact) are written at build time by `scripts/prerender.mjs`.
- **Products, news and posts** come from the database. `private/lib/Publisher.php` writes them as HTML files into the site's folder, after every change in the admin and after every new build (the first API call notices). The templates are in `private/templates/`.
- If the folder cannot be written to, the browser builds those pages from the API instead.
- The inline guard (`scripts/guard.mjs`) decides what to do at an address with no file: try the API, or go to `/404/`.

## Changing things

- **The database:** add `database/migrations/NNN_name.sql` and make the same change in `schema.sql`. Never edit a migration that has shipped.
- **Seeded content:** `seed.sql` runs once, on an empty database. After that, change products and news in the admin, or with a migration of guarded statements keyed by slug.
- **A new schematic:** draw it in its own file in `src/schematics/` as a `Drawing` (`kit.tsx`), list it in `DRAWINGS` in `Schematic.tsx`, add its labels to `labels.ts` with their sources, and add its name to `KINDS` in `src/admin/Products.tsx` and to `Catalog::SCHEMATICS`.
- **Styles:** every file in `src/styles/` is loaded on every page, and each belongs to one part of the site (listed at the top of `main.css`). Give classes names that cannot be met elsewhere; `tests/e2e/scope.spec.ts` fails when a page file styles another file's pages.
- **The thermal core's pictures** are rendered layers in `src/assets/img/core/` (`npm run render:core`). `src/core/layers.json` says where each part stands; read the boxes from it rather than copying numbers.
- **Legal pages:** add `content/legal/privacy.md` or `terms.md`. The page and its footer link appear with the next build.

## Deploying

The server needs PHP 8.1 or later with `pdo_mysql` and `gd`, a working `mail()`, a MySQL or MariaDB database (developed against MariaDB 10.6), and a web server that reads `.htaccess` files (Apache or LiteSpeed, with rewrites on).

### Before replacing the old site

Back up the WordPress files and database, and export the WooCommerce orders and customers. The new site does not import them.

### First time

1. **Settings.** Make `private/config.php` from `config.example.php`: the database login, `mail.to` (where enquiries and orders go), `mail.from`, `mail.from_name` and `site_url`. It is git-ignored; never commit it. If `public/private/config.php` exists when you build, the build copies it into `dist/private/`, so make sure the copy that goes to the server holds the server's values, not your local ones.
2. **Database.** Into the empty database, import `database/schema.sql`, then `database/seed.sql` (32 products, 3 news posts). A database made this way already includes every file in `database/migrations/`.
3. **Files.** Run `npm run build` and upload the contents of `dist/` to the site's root folder, including the `.htaccess` files (`/.htaccess` and `/private/.htaccess`). PHP must be able to write to that folder: it publishes the product and news pages there, keeps uploads in `uploads/` and its own state in `private/state/`.
4. **Check.** Open `/api/health.php`. It should answer `{"ok":true,…,"db":true}`. This first call after a new build also publishes the product and news pages.
5. **Admin.** Open `/admin/`. The first visit writes a setup token to `private/state/setup-token.txt` on the server; read it over FTP or the host's file manager, and create the owner account with it. The token then stops working. `docs/ADMIN-GUIDE.md` covers the rest.
6. In the admin, the dashboard should not say "Static publishing: not available". If it does, PHP cannot write to the site's folder.
7. Ask the host to compress text responses. The `.htaccess` has no compression rules.

### Later releases

1. Apply each new file in `database/migrations/`, once and in order, before uploading the build that needs it.
2. Build, and upload `dist/` with the server's `private/config.php` in it (step 1 above).
3. Open `/api/health.php` once, so the pages are published again from the new templates.

### After going live

1. Send one real enquiry and one real order. Check that both the business's and the customer's copies arrive, and not in spam. Set SPF and DKIM for the domain if they do not.
2. Open each old address below and check where it lands.
3. Submit `https://aemctech.com/sitemap.xml` again in Google Search Console.

### Old addresses

Unchanged: the main pages, all 32 `/product/…/` pages and the three news posts. These old addresses lead to new ones:

| Old | New |
| --- | --- |
| `/shop/` | `/products/#order-online` |
| `/my-account/` | `/contact-us/` |
| `/mobile-application-design/` | `/engineering/#mobile-application-design` |
| `/our-services/` | `/engineering/` |
| `/our-story/` | `/about-us/` |
| `/products-old/` | `/products/` |
| `/products-old-2/` | `/products/` |
| `/news-old/` | `/news/` |
| `/category/uncategorized/` | `/news/` |
| `/product-category/thermal-cores-and-components/` | `/products/#thermal-cores` |
| `/product-category/mini-thermal-scope/` | `/products/#thermal-scopes` |
| `/product-category/next-level-media-processors/` | `/products/#media-processors` |
| `/product-category/oled-displays/` | `/products/#oled-displays` |
| `/product-category/flcos/` | `/products/#flcos-displays` |
| `/product-category/components-oem/` | `/products/#components` |
| `/global-styles/` | `/` |
| `/sample-page/` | `/` |
