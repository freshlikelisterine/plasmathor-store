# PlasmaThor Store

New online store for PlasmaThor, in Romanian, English and Italian.

Built with Next.js, React and Three.js (the 3D Rodin coil on the home page).

## Run it locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000 (it opens the English version; `/ro` and `/it` for the other languages).

## Production build

```bash
npm run build
npm start
```

## Where things are

- `apps/web/app/` pages
- `apps/web/components/` UI pieces (nav, footer, 3D coil)
- `apps/web/content/` all texts, per language (`ro`, `en`, `it`) and the product catalogue
- `apps/web/public/photos/` product images
