# ZenPanel (HTML)

Plain HTML / CSS / JavaScript - **no Vite / no React**. Tailwind CSS **v4** via the official CLI (`@import "tailwindcss"` in CSS).

## Scripts

```bash
npm install
npm run build   # compile Tailwind → src/css/styles.css
npm run dev     # CSS watch + static server
```

Open [http://localhost:5173/admin/login](http://localhost:5173/admin/login).

Preview credentials: `admin` / `admin` (shown as a hint on the login page; the
form itself is never prefilled). This is a UI preview — there is no real
authentication, and edits live only in the browser tab until you connect an API.
The AI assistant panel is a working preview chat with simulated replies;
connect your chat API for live answers.

## Layout

```
src/
  index.html
  admin/           # login, dashboard, resource pages
  css/
    input.css      # Tailwind v4 source (@import "tailwindcss")
    styles.css     # generated - linked from HTML
    admin.css
    shell.css
  js/
```

## Customize

- Theme tokens: `src/css/input.css` (`@theme`)
- Branding / nav: `src/js/config.js`

## Hosting requirements

- Serve from the **domain root**: asset and route paths are root-absolute
  (`/css/styles.css`, `/js/…`, `/admin/…`), so a subpath deployment will not
  resolve. Use the Astro template if you need a subpath (`base` support).
- The host must support **clean URLs** (`/admin/login` → `admin/login.html`),
  as `serve` does with its default cleanUrls. On other static hosts, add the
  equivalent rewrite, or links will 404.
- Icons load from the pinned Lucide CDN build with an SRI hash and `defer`;
  icon-only controls keep their `aria-label`s if the CDN is unreachable.
- Theme defaults to the system preference and is applied before first paint.
- `src/css/styles.css` is generated and committed: run `npm run build` after
  changing classes and commit the result.
