# mendelow.me

Source for [mendelow.me](https://mendelow.me), a small, owned identity-and-proof hub, and one of the Ouro family of sites.

Built with [Astro](https://astro.build) and [Ouro HX](https://ui.ouroboros.bot/). Astro renders every page from React on the server to static HTML; only the controls that need script ship any, as islands: the navigation (its phone menu and the light or dark switch), the "Live on this page" showcase, its "Show me the parts" X-ray, Copy beside the email address, the 404 page's guess and the RAPID video. Every link and button is an Ouro HX component, installed with shadcn from an Ouro UI release tag into `src/components/ouro/` and `src/lib/ouro/`.

- `src/pages/`: the home page, the Sulis page (`/sulis/`, the startup's old website, kept here) and the 404 page, whose `LostGuess` island guesses the place on the home page an address meant. `src/layouts/Base.astro` is the shell: head and share metadata, the family bar, the site's navigation and the family footer.
- `src/components/sections.tsx`: the home page's content. `sulis.tsx` is the Sulis page's. `SiteNav.tsx`, `OuroShowcase.tsx` ("Live on this page": Ouro HX controls that change the page itself, beside a stage where Ouro leaps and flings on Ouro UI's spring), `XrayToggle.tsx` (Ouro HX's X-ray over the whole page), `CopyEmail.tsx`, `LostGuess.tsx` and `RapidVideo.tsx` are the islands; `Family.tsx` is the family bar and footer.
- `src/family.json`: a byte-for-byte copy of [ourostack/.github `brand/family.json`](https://github.com/ourostack/.github/blob/main/brand/family.json), the family's links in their one order. `tests/family.test.mjs` compares the two.
- `src/styles/global.css`: the Ouro theme tokens, in ouroboros.bot's palette (its warm paper light theme and its night dark theme), and the family's faces, Cormorant Garamond and Outfit. `src/styles/site.css`: the site's own layout.
- `public/`: pictures, fonts, favicons, `robots.txt`, `sitemap.xml` and `CNAME`, served as they are.

## Working on it

```sh
npm ci
npm run dev        # http://localhost:4321
npm run build      # into dist/, with the social card
npm run check      # the fade check, the family test and the page checks on dist/
```

To move Ouro HX to a newer release, add every installed item again at the new tag in one go, so all of them are on the same release: `npx shadcn@latest add ourostack/ouro-ui/<item>#vX.Y.Z --overwrite` for each item in `src/components/ouro/` and `scripts/ouro/check/`.

## Checks

- `scripts/check-fades.mjs` runs Ouro check's fade check over `src/`: no picture fades into the page or into nothing, at any edge.
- `scripts/check-hx.mjs <built folder>`: Ouro UI leads Selected work, Ouro lists every tool, the family bar and footer carry the family's links in order, every link and button is an Ouro HX component, no text has its own width cap, every section reads top to bottom, and `/favicon.ico` is served.
- `scripts/check-showcase.mjs <built folder>` plays the showcase in Chromium: the type is calm at a laptop's width (16px body, 40px section headings, a 56px h1), the window rests compact, the Palette and Night mode repaint the whole page and the browser's bar, a tap sends Ouro across his stage and a flick throws him, "Surprise me" picks a fresh look and mood and bursts Celebrate, Reset puts the page back, "Copy for your agent" opens the hand-off with Copy and closes it, "Show me the parts" turns X-ray on over the whole page and off again, Copy puts the email address on the clipboard, and on a phone the five looks fit one row (`npm run check:showcase`).
- `scripts/check-lost.mjs <built folder>` opens addresses that don't exist on a phone-sized screen, served the 404 page as GitHub Pages does: one that names a place on the home page, or misspells it (`/spoonjoyy`, `/contcat`, `/wrok`), offers the way there, and one that names nothing offers only Go home (`npm run check:lost`).
- `scripts/check-site.mjs`, run by the build: every title, description and image tag agrees, and the card matches the page.
- Ouro check (`scripts/ouro/check/check.ts`) opens the built site at a phone (390×844), a laptop (1440×900), a 4K display at 2x (1920×1080) and at 1x (3840×2160), light and dark, and fails on any finding: sideways scroll, overlap, clipped text, blurry or giant pictures, a corner showing through its frame, more text sizes than a type scale holds, heading order, repaints at rest, slow first content and slow presses, among others. It runs in CI (`npm run check:screens` locally) and exits 3 on findings, so it gates the merge. A deliberate exception carries `data-ouro-allow="<rule>"` and its reason in `data-ouro-allow-why`.

## Deploys

`node scripts/build-site.mjs <outDir>` builds the site, generates `assets/social-card.png` from the page's own name, hero headline and portrait, and checks that every title, description and image tag agrees. The card is never edited by hand; change the hero and the next deploy redraws it. It needs Chrome or Chromium (`CHROME=/path` to choose one).

- **Production:** `.github/workflows/pages.yml` builds, checks and deploys `master` to Cloudflare, and to GitHub Pages as the fallback. Pull requests run every check without deploying. Pages must be set to deploy from GitHub Actions (Settings → Pages → Source).
- **Preview:** `scripts/deploy-preview.sh` builds a noindex copy and deploys it to <https://mendelow-me-preview.mendelow-studio.workers.dev> (needs `npx wrangler login`).

`scripts/grade-night.py` rebuilds the hero portrait's dusk twin (`public/assets/ari-portrait-night*.jpg`, shown in dark mode) from `ari-portrait.jpg`. It is a deterministic photo grade, not a generated image, and `art/ari-portrait-night/provenance.json` records the source hash and every parameter. Run it with `python3 scripts/grade-night.py` (needs numpy, opencv-python and Pillow); its output is deterministic on the same library versions.

`scripts/build-assets.sh` regenerates the favicons from `public/assets/favicon-source.jpg`.
