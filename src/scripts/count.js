// Counts what gets opened, with Umami.
//
// Umami's own data attributes would hold a link back until its server answers, so a slow server would
// break the links. Here the link opens at once and the count goes out next to it.

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-count]');
  if (!link) return;
  const { count, project, from } = link.dataset;
  window.umami?.track(count, project ? { project, from } : undefined);
});
