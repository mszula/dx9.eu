// What the page does besides the live logo: which project is picked, which section is on
// screen, the bar at the top and the switches under the pictures.
import { createLogo } from './logo.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const stage = $('#stage');
const bar = $('#bar');
const picks = $$('.pick');
const abouts = $$('.about');
const sections = $$('.project');
const links = $$('.bar nav a');

const logo = createLogo({ stage, slot: $('#slot'), hint: $('#hint'), pictures: JSON.parse(stage.dataset.pictures) });

// ---- picking a project next to the logo ----

let picked = 0;
let hover = 0;
const pick = (i, focus = false) => {
  clearTimeout(hover);
  hover = 0;
  picked = i;
  picks.forEach((b, n) => {
    b.setAttribute('aria-selected', String(n === i));
    b.tabIndex = n === i ? 0 : -1;
  });
  abouts.forEach((a, n) => a.toggleAttribute('data-on', n === i));
  if (focus) picks[i].focus();
  logo.reflect(i);
};
picks.forEach((button, i) => {
  // Pointing is enough, but only on purpose: not a mouse on its way elsewhere, and not a
  // resting one that a picture slides under while the page scrolls.
  button.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && !hover && picked !== i) hover = setTimeout(pick, 140, i);
  });
  button.addEventListener('pointerleave', () => { clearTimeout(hover); hover = 0; });
  button.addEventListener('click', () => pick(i));
  button.addEventListener('keydown', (e) => {
    const last = picks.length - 1;
    const to = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick(to, true);
  });
});

// ---- the logo follows the page: big on the first screen, small in the bar below it ----

let onStage = true;
const show = (i) => {
  links.forEach((a, n) => (n === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  logo.reflect(i < 0 ? picked : i);
};
let current = -1;
const middle = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const i = sections.indexOf(e.target);
    if (e.isIntersecting) current = i;
    else if (current === i) current = -1;
  }
  if (!onStage && current >= 0) show(current);
}, { rootMargin: '-45% 0px -54% 0px' });
sections.forEach((s) => middle.observe(s));

new IntersectionObserver(([e]) => {
  onStage = e.isIntersecting;
  bar.toggleAttribute('data-on', !onStage);
  logo.moveTo(onStage ? 'stage' : 'slot');
  show(onStage ? -1 : current);
}, { rootMargin: '-40px 0px 0px 0px' }).observe(stage);

// ---- clips: a silent loop over the first picture, only while you can see it ----

// Nothing moves (or gets downloaded) unasked for people who told their system so.
let held = matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(navigator.connection?.saveData);

const clips = $$('.clip').map((video) => {
  const shot = video.parentElement;
  const mirror = $('canvas.twin', shot);
  const paper = mirror.getContext('2d', { alpha: false });
  const clip = { video, shot, button: $('.hold', shot), seen: false };
  let waiting = false;
  const reflect = () => {
    waiting = false;
    paper.drawImage(video, 0, 0, mirror.width, mirror.height);
    // the first frame is on both sides of the floor before either of them shows
    shot.toggleAttribute('data-live', true);
    if (!video.paused) next();
  };
  const next = () => {
    if (waiting) return;
    waiting = true;
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(reflect);
    else requestAnimationFrame(reflect);
  };
  video.addEventListener('playing', next);
  return clip;
});

const run = () => clips.forEach(({ video, shot, button, seen }) => {
  $('span', button).textContent = held ? 'Play' : 'Pause';
  button.toggleAttribute('data-held', held);
  if (held || !seen || !shot.hasAttribute('data-on')) return video.pause();
  if (!video.src) video.src = video.dataset.src;
  if (video.paused) video.play().catch((e) => {
    // Some phones refuse to start a video by themselves, for example to save the battery.
    if (e.name === 'NotAllowedError' && !held) { held = true; run(); }
  });
});

const visible = new IntersectionObserver((entries) => {
  for (const e of entries) clips.find((c) => c.video === e.target).seen = e.isIntersecting;
  run();
}, { threshold: 0.35 });
for (const { video, button } of clips) {
  visible.observe(video);
  button.hidden = false;
  // One button stops them all: whoever minds one of them minds the next one too.
  button.addEventListener('click', () => { held = !held; run(); });
}

// ---- switches under the pictures ----

for (const shots of $$('.shots')) {
  const all = $$('.shot', shots);
  shots.addEventListener('change', (e) => {
    all.forEach((s, i) => s.toggleAttribute('data-on', i === Number(e.target.value)));
    run();
  });
}

// ---- counting what gets opened ----

// Umami's own data attributes would hold a link back until its server answers, so a slow server would
// break the links. Here the link opens at once and the count goes out next to it.
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-count]');
  if (!link) return;
  const { count, project, from } = link.dataset;
  window.umami?.track(count, project ? { project, from } : undefined);
});
