# global-design

Shared design system for [anandmoghan.me](https://anandmoghan.me): styles, fonts and React components, plus a template and writing rules for standalone HTML files.

## What is in here

| Path | Purpose |
|---|---|
| `styles/tokens.css` | Colours (light and dark), fonts, type scale, spacing, measure |
| `styles/prose.css` | Article typography, tables, callouts, tags, columns, details |
| `styles/ui.css` | Buttons, chips, badges and cards |
| `styles/shell.css` | Document layout: top bar, left navigation, chapter navigation, mobile drawer |
| `styles/print.css` | A4 portrait print rules |
| `styles/standalone.css` | Tokens, prose and print, plus a centred single-column layout |
| `react/` | Components for the Next.js sites: cards, sheets, tab bar, skeletons, theme |
| `fonts/` | Self-hosted fonts and their licences |
| `scripts/shell.js` | Scrollspy, drawer and theme toggle for the shell layout |
| `templates/standalone.html` | Starter file for a standalone note, with KaTeX wired in |
| `guides/html-authoring.html` | Rules for hand-written HTML |

## Use it in a Next.js site

Install a tagged version:

```bash
npm install github:anandmoghan/global-design#v1.1.0
```

Import components from `@anandmoghan/global-design/react`. Run `copy-design-assets` before the build to copy the styles and fonts into `public/global/`.

## Use it in an HTML file

Link the hosted stylesheet, and put `class="prose"` on the `body` element:

```html
<link rel="stylesheet" href="https://global.anandmoghan.me/styles/standalone.css">
```

Copy `templates/standalone.html` to start a new file.
