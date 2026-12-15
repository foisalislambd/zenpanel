# ZenPanel (Astro template)

This is the ZenPanel admin shell for Astro (vanilla JS, no React islands).
The scripts in `src/scripts/` and styles in `src/styles/` are shared with the
HTML template (`../html/`) — keep them in sync: apply the same change to both
(`html/src/js/`, `html/src/css/`), except `config.js` (base-path handling and
file paths differ) and the `@source` line in the CSS entry. After class
changes in the HTML template, run its `npm run build` to regenerate the
committed `src/css/styles.css`.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
