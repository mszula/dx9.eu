import type { APIRoute } from 'astro';

// Every page in this folder except the 404, so a new page gets in by itself.
const paths = Object.keys(import.meta.glob('./**/*.astro'))
  .map((file) => file.slice(1).replace(/\.astro$/, '/').replace(/\/index\/$/, '/'))
  .filter((path) => path !== '/404/')
  .sort();

export const GET: APIRoute = ({ site }) =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${new URL(path, site)}</loc></url>`).join('\n')}
</urlset>
`,
    { headers: { 'content-type': 'application/xml' } },
  );
