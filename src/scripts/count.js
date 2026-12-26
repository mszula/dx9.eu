// Counts what gets opened and used, with Umami.
//
// Umami's own data attributes would hold a link back until its server answers, so a slow server would
// break the links. Here the link opens at once and the count goes out next to it.

export const count = (name, data) => { window.umami?.track(name, data); };

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-count]');
  if (!link) return;
  const { count: name, project, from } = link.dataset;
  count(name, project ? { project, from } : undefined);
});
