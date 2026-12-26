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

### A clip over the first picture

A shot in `projects.ts` can have a `clip`: a silent MP4 (H.264) from `src/assets/clips` that loops over the picture while
it is on screen. Its first frame has to be the picture itself, and its end has to run into its start. Around 10 seconds
and 500 KB are enough. The video must be tagged as sRGB, or browsers show it lighter than the picture:

```bash
ffmpeg -i in.mp4 -an -vf "scale=1600:-2:out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset veryslow -crf 23 \
  -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1:video_full_range_flag=0 \
  -movflags +faststart out.mp4
```

A clip is downloaded only when somebody scrolls to it, and does not start by itself for people who asked their system
for less motion or less data.

The row of pictures next to the logo has five columns, set in `.picks` in `src/styles/global.css`.

## The page about work

`src/pages/work.astro` is https://dx9.eu/work/, the footer of the front page leads to it. The address to write to is at
the top of that file.

## The logo

`src/scripts/chrome.js` is the shader. `src/scripts/logo.js` runs it on the page and falls back to a still picture
where it cannot run: no WebGL2, no graphics card, a card that is too slow. `src/scripts/page.js` is everything else on
the front page. The page for a wrong address (`src/pages/404.astro`) has the live logo too, `/work/` only a still.

A phone turns the logo by being tilted (`src/scripts/tilt.js`). An iPhone asks for permission first, so there it takes a
tap.

The font is Saira, trimmed to the characters the page needs (`src/assets/fonts`, licence in `OFL.txt`). A new character
outside Latin and Polish needs a new cut of the font.

## Publishing

Every push to `main` builds the site and puts it on GitHub Pages at https://dx9.eu. The domain is set in the
repository's Pages settings, its DNS records are on Cloudflare.

A new page gets into `sitemap.xml` by itself (`src/pages/sitemap.xml.ts`).

## Statistics

Visits are counted by Umami, without cookies and only at the real address (`src/layouts/Layout.astro`). A link with
`data-count` also counts its clicks (`src/scripts/count.js`).

## Rights

The screenshots, the clips and the pictures made from them show games by other people and belong to their owners. Saira is
under the SIL Open Font License.
