# Shadow & Repeat

German vocabulary app built on the Ebbinghaus forgetting curve: one codebase for
**iPhone, Android and the web** (React Native + Expo).

- `website/`: the pages at the top of the site (home, how it works, privacy). Plain HTML and CSS. English is in the HTML; German and Turkish are in `website/js/i18n.js` (same keys as the `data-i18n` attributes).
- `webapp/`: the app (see [`webapp/README.md`](webapp/README.md)). On the website it is served at `/app/`.
- Languages: English, Deutsch, Türkçe (app: Today → ⚙️ Settings → App language; website: EN / DE / TR in the menu). App texts: English is the key, translations in `webapp/src/locales/de.json` and `tr.json`. `npm test` lists any missing translation.
- Website: published automatically to **GitHub Pages** at
  `https://<your-github-username>.github.io/shadowandrepeat/` on every push to `main`
  (see `.github/workflows/deploy-web.yml`).

## Quick start

```bash
cd webapp
npm install
npm run dev        # website on http://localhost:8081
npm test           # type check + scheduling tests
```

## Turn on the website (one time)

1. Push this repository to GitHub as `shadowandrepeat`.
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Open **Actions**, wait for "Deploy website" to go green, then open the link it shows.

Your words and recordings are saved in each visitor's own browser (no server, no account).
