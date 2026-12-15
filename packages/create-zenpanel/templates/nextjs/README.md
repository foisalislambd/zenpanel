# ZenPanel — Next.js template

Admin UI shell for Next.js (App Router): dashboard, resource tables, users,
messages, settings, command palette, AI chat panel, light/dark/system theme.
Preview data only — no backend required to explore the UI.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000 and sign in at `/admin/login`.
The preview login accepts username `admin` with password `admin`
(nothing is prefilled). Replace it with real auth before deploying:
see `src/components/admin/auth/` and `src/lib/admin-api/`.

## Customize

- Branding, navigation, login copy: `src/config/admin.config.ts`
- Brand colors (`--color-brand-*`): `src/app/globals.css`
- Preview/sample data: `src/lib/admin-api/preview.ts`,
  `src/lib/admin-data/`

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run lint` — ESLint
