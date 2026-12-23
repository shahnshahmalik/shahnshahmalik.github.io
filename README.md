# Shahnshah

One-page portfolio. Static HTML, CSS, and JavaScript — GitHub Pages serves this repository from the site root. No build step.

The homepage is a 3D city built with three.js. Each building is a company, each floor is a project, and a floor opens into a 3D floor plan whose rooms hold the case study. The same content is in the page as plain text, under "Text version".

To change what the city says, edit [city/data.js](city/data.js). It holds the buildings, floors, text, links and screenshots. Then raise the `?v=` number on `app.js` in `index.html` and on `data.js` in `city/app.js`, because shahnshah.dev lets browsers keep scripts for 7 days.

Display name on the site is Shahnshah. Location on the site is New Delhi, India.

## Run locally

From the repository root:

```bash
python3 -m http.server 4173
```

Open [http://localhost:4173](http://localhost:4173).

Any static server works the same way. Paths are relative, so the site does not need to be mounted at `/`.

Resume file: [public/Shahnshah-Resume-2026.pdf](public/Shahnshah-Resume-2026.pdf).

## Deploy

On a user GitHub Pages site, the default branch root is the site. There is no install and no build. `.nojekyll` keeps Pages from running Jekyll on these files.

three.js is in `city/vendor`, so the page does not need a CDN for it. The font loads from Google Fonts.
