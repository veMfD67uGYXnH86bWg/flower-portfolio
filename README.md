# Flower portfolio

```
npm install
npm run dev      opens the page with the tweak panel (/#debug)
npm run build    makes dist/, the folder to publish
```

Without `#debug` in the address you see what visitors see. Tweaks are saved only in your browser, so use "Copy my changes" and type the values you like into `settings.js`.

| To change | Look in |
| --- | --- |
| The words, the typed lines | `src/site/languages/en.js` and `fr.js` |
| Your projects | `src/site/projects.js`, pictures in `public/projects/` |
| The resume | `src/site/languages/resume.en.html` and `resume.fr.html` |
| The PDF behind the download button | replace `public/resume.pdf`. For one per language: `resumePdf` in the language files |
| How long page changes take | `params` in `src/site/Site.js` |
| Name, email, social links, copyright | `index.html` |
| Fonts, sizes, page layout | `src/style.css` |
| Hover times in the header | `params` in `src/site/Header.js` |
| Every slider and its starting value | `src/Experience/World/Garden/settings.js` |
| Keep one garden (`KEEP`) | `src/Experience/World/Garden/Garden.js` |
| How vines are placed, which flower colours | `src/Experience/World/Garden/plan.js` |
| The flowers themselves | `src/Experience/World/Garden/flowers.js` |
| Colours of the page, day and night | the top of `src/style.css` |
| Colours of the garden, day and night | `src/Experience/World/Garden/palette.js` |

Each part of the garden grows on its own clock (see `Sway.js`): a section while it's in sight, a card while you hover it. Out of sight, they unwind.

Pages have real addresses (`/resume`), so the site must sit at the root of its domain. To add one, add it to `pages` in every language file and link to it in `index.html`.

To add a language, copy `en.js` and `resume.en.html` in `src/site/languages/` under the new language's code (`es`), translate them, and list them in `index.js` and `resumes.js`. The switch, the detection and the addresses follow by themselves.

A garden's number gives the same garden only at the same window size.

Earlier versions are in `Versions/`; each is a single page you can open directly.
