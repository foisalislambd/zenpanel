# ZenPanel (Astro)

Admin UI shell for **Astro 7** with vanilla HTML, CSS, and JavaScript - same UI as the HTML and Next.js templates. No React islands.

Uses **Tailwind CSS v4** via `@tailwindcss/vite` (Vite-native, no CLI build step).

Based on the latest `create-astro` scaffold (`astro@^7`, Node `>=22.23.4` (Astro 7's requirement)).

## Scripts

```bash
npm install
npm run dev
npm run build
npm run preview
```

Open [http://localhost:4321/admin/login](http://localhost:4321/admin/login).

Preview credentials: `admin` / `admin` (shown as a hint on the login page; the
form itself is never prefilled). This is a UI preview — there is no real
authentication, and edits live only in the browser tab until you connect an API.
The AI assistant panel is a working preview chat with simulated replies;
connect your chat API for live answers.

## Structure

- `src/pages/admin/` - Astro routes for the admin shell
- `src/scripts/` - vanilla JS (auth, layout, dashboard, resource pages, theme)
- `src/styles/global.css` - Tailwind v4 entry (`@import "tailwindcss"`, `@theme`, `@source`)
- `src/styles/admin.css` / `shell.css` - admin shell tokens (shared with HTML template)
- `src/scripts/config.js` - branding and navigation

## Customize

Edit `src/scripts/config.js` for branding and sidebar links.

## Deploying under a subpath

Set `base` in `astro.config.mjs` (for example `base: "/panel"`). Internal
links, redirects, the command palette and the favicon all honour
`import.meta.env.BASE_URL`, so the admin works under that prefix.

## Notes

- Icons load from the pinned Lucide CDN build with an SRI hash and `defer`;
  icon-only controls keep their `aria-label`s if the CDN is unreachable.
- Theme defaults to the system preference and is applied before first paint.
