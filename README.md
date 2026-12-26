# dx9.eu

The front page of dx9.eu: a chrome logo that reflects the project you point at, and a section for each project.
Static, built with [Astro](https://astro.build). Needs Node 22.12 or newer.

```bash
npm install
npm run dev       # http://localhost:4329
npm run build     # the finished site goes to dist/
npm run render    # redraws the still logos, the link preview and the icons (needs Google Chrome)
```

## Adding a project

1. Put its screenshots in `src/assets/shots`.
2. Put the picture the logo reflects in `src/assets/reflect/<id>.webp`: 1024 x 1024, bright things above a horizon a
   little higher than the middle, ground below it. Large shapes and strong colours work, details disappear.
3. Add an entry to `src/data/projects.ts` with the same `id`.
4. Run `npm run render`.

The row of pictures next to the logo has five columns, set in `.picks` in `src/styles/global.css`.

## The logo

`src/scripts/chrome.js` is the shader. `src/scripts/logo.js` runs it on the page and falls back to a still picture
where it cannot run: no WebGL2, no graphics card, a card that is too slow. `src/scripts/page.js` is everything else.

The font is Saira, trimmed to the characters the page needs (`src/assets/fonts`, licence in `OFL.txt`). A new character
outside Latin and Polish needs a new cut of the font.

## Publishing

Every push to `main` builds the site and puts it on GitHub Pages at https://dx9.eu. The domain is set in the
repository's Pages settings, its DNS records are on Cloudflare.

## Rights

The screenshots and the pictures made from them show games by other people and belong to their owners. Saira is
under the SIL Open Font License.
