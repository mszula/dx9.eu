// The live chrome logo, and the still pictures behind it.
//
// The page starts with a still picture. If the live logo manages to draw a frame, it takes
// over in the same place and the same pose; if it cannot (no WebGL2, software rendering, a
// slow graphics card, a picture that does not load, a lost context), the stills stay and
// change their reflection with a sweep of their own.
import { createChrome, REST } from './chrome.js';

const TURN = Math.PI * 2;
/** Resolution steps for slower graphics cards. */
const SCALE = [1, 0.75, 0.55];
const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render|software/i;

const idle = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));

export function createLogo({ stage, slot, hint, pictures }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const hosts = { stage, slot };
  let host = stage;
  let want = 0;
  let live = false;
  /** The visitor's own picture has two places after the projects, so that a new one can sweep over the old one. */
  const own = [pictures.length, pictures.length + 1];

  // ---- stills ----

  const stillsOf = new Map([stage, slot].map((el) => [el, [...el.querySelectorAll('.still')]]));
  const showStill = async (el) => {
    const all = stillsOf.get(el), i = want, img = all[i] ?? all[0]; // there is no still of a visitor's picture
    if (img.dataset.src) {
      img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      delete img.dataset.src;
    }
    try { await img.decode(); } catch { return; }
    if (i !== want || img.hasAttribute('data-on')) return;
    for (const other of all) {
      other.removeAttribute('data-sweep');
      other.toggleAttribute('data-under', other.hasAttribute('data-on'));
      other.removeAttribute('data-on');
    }
    img.removeAttribute('data-under');
    img.setAttribute('data-on', '');
    if (!live && el === host) img.setAttribute('data-sweep', '');
  };
  const setLive = (on) => {
    live = on;
    for (const el of [stage, slot]) el.toggleAttribute('data-live', on && el === host);
    hint.toggleAttribute('data-on', on);
    if (!on) showStill(host);
  };

  // ---- live ----

  let wake = () => {};
  let repaint = () => {};
  let keep = () => {};
  let lean = () => {};
  const api = {
    get live() { return live; },
    /** Reflect project number `i`. */
    reflect(i) {
      if (i === want) return;
      want = i;
      if (live) wake();
      else showStill(host);
    },
    /**
     * Take in a picture that is not one of the projects'.
     * @param {ImageBitmap} bitmap
     * @returns {number} its number for `reflect`
     */
    add(bitmap) {
      const i = own.find((n) => n !== want);
      keep(i, bitmap);
      return i;
    },
    /** Turn the logo this far from its front, until told otherwise. */
    lean: (side, up) => lean(side, up),
    /** Move the logo between the first screen and the bar. */
    moveTo(name) {
      if (hosts[name] === host) return;
      host = hosts[name];
      if (!live) return void showStill(host);
      host.append(canvas);
      setLive(true);
      repaint();
    },
  };

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');

  const begin = () => {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, failIfMajorPerformanceCaveat: true });
    if (!gl) return;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    if (SOFTWARE.test(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) return;

    const v = { rx: REST[0], ry: REST[1], vx: 0, vy: 0, tx: REST[0], ty: REST[1], turn: 0, from: 0, to: 0, mix: 0, drag: null };
    let chrome = null, dead = false, raf = 0, last = 0, step = 0, slow = 0, resting = false;
    const loading = new Map();

    const load = (i) => {
      if (!loading.has(i)) {
        loading.set(i, fetch(pictures[i]).then((r) => { if (!r.ok) throw new Error(`${r.status} ${pictures[i]}`); return r.blob(); }).then((b) => createImageBitmap(b)));
        loading.get(i).catch(() => loading.delete(i));
      }
      return loading.get(i);
    };
    keep = (i, bitmap) => {
      loading.set(i, Promise.resolve(bitmap)); // for a context that gets lost and comes back
      chrome?.setPicture(i, bitmap);
    };
    /** Pictures come one at a time; the logo keeps the old one until the new one is here. */
    const need = async (i) => {
      if (!chrome || chrome.has(i)) return;
      const to = chrome;
      try {
        const bitmap = await load(i);
        if (chrome === to && !to.has(i)) { to.setPicture(i, bitmap); wake(); }
      } catch { if (i === want) stop(); }
    };

    lean = (side, up) => {
      if (!chrome || v.drag || host !== stage) return;
      const tx = REST[0] + up, ty = v.turn + REST[1] + side;
      if (Math.abs(tx - v.tx) + Math.abs(ty - v.ty) < 0.01) return; // a hand is never quite still
      v.tx = tx;
      v.ty = ty;
      wake();
    };

    const stop = () => {
      chrome = null;
      cancelAnimationFrame(raf);
      raf = 0;
      canvas.remove();
      if (live) setLive(false);
    };
    const size = () => {
      const d = Math.min(1.5, window.devicePixelRatio || 1) * (host === slot ? 1.3 : SCALE[step]);
      const w = Math.max(1, Math.round(host.clientWidth * d)), h = Math.max(1, Math.round(host.clientHeight * d));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    };
    const pose = (samples) => ({ rx: v.rx, ry: v.ry, from: v.from, to: v.to, mix: v.mix * v.mix * (3 - 2 * v.mix), samples });

    const spring = (dt) => {
      if (calm.matches && !v.drag) { v.rx = v.tx; v.ry = v.ty; v.vx = v.vy = 0; return; }
      const k = v.drag ? 420 : 30, c = v.drag ? 40 : 8.6, n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
      for (let i = 0; i < n; i++) {
        v.vx += ((v.tx - v.rx) * k - v.vx * c) * h;
        v.vy += ((v.ty - v.ry) * k - v.vy * c) * h;
        v.rx += v.vx * h;
        v.ry += v.vy * h;
      }
    };
    /** The new picture sweeps across. A change of mind half-way turns the sweep around. */
    const sweep = (dt) => {
      if (v.mix === 1) { v.from = v.to; v.mix = 0; }
      if (v.mix === 0) v.to = v.from;
      if (want !== v.from && want !== v.to) {
        if (v.mix === 0) {
          if (!chrome.has(want)) { need(want); return false; }
          v.to = want;
        }
      }
      if (v.to === v.from) return false;
      const by = calm.matches ? 1 : dt / 0.8;
      v.mix = want === v.from ? Math.max(0, v.mix - by) : Math.min(1, v.mix + by);
      return true;
    };
    const frame = (now) => {
      raf = 0;
      if (!chrome) return;
      const gap = last ? now - last : 16, dt = Math.min(0.05, gap / 1000);
      last = now;
      if (!resting && gap < 1000) {
        slow = Math.max(0, slow + (gap > 120 ? 4 : gap > 34 ? 1 : -1));
        if (slow > 10) {
          slow = 0;
          if (step < SCALE.length - 1) step++;
          else if (gap > 70) { dead = true; stop(); return; }
        }
      }
      spring(dt);
      const moving = sweep(dt) || v.drag || Math.abs(v.tx - v.rx) + Math.abs(v.ty - v.ry) + Math.abs(v.vx) + Math.abs(v.vy) > 0.004;
      size();
      chrome.draw(pose(moving ? 1 : 4));
      resting = !moving;
      if (moving) wake();
      else last = 0;
    };
    wake = () => { if (chrome && !raf && !document.hidden) raf = requestAnimationFrame(frame); };
    repaint = () => { if (chrome) { size(); chrome.draw(pose(4)); wake(); } };

    const start = async () => {
      try {
        const first = want;
        const [made, bitmap] = await Promise.all([createChrome(gl), load(first)]);
        if (!made || dead) return;
        made.setPicture(first, bitmap);
        v.from = v.to = first;
        v.mix = 0;
        size();
        made.time(pose(1)); // the first frame also pays for what the driver put off
        let cost = made.time(pose(1));
        while (cost > 28 && cost < 250 && step < SCALE.length - 1) { step++; size(); cost = made.time(pose(1)); }
        if (cost > 60) return;
        made.draw(pose(4));
        if (gl.getError() !== gl.NO_ERROR) return;
        chrome = made;
        last = 0;
        if (!calm.matches && host === stage) v.vy = 2.4; // one small sway: it is an object, and it turns
        host.append(canvas);
        setLive(true);
        wake();
        for (let i = 0; i < pictures.length; i++) idle(() => need(i));
      } catch (error) { console.warn('The live logo stays off:', error); stop(); }
    };

    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); });
    canvas.addEventListener('webglcontextrestored', () => { if (!dead) start(); });
    document.addEventListener('visibilitychange', () => { last = 0; wake(); });
    new ResizeObserver(() => { last = 0; wake(); }).observe(stage);

    addEventListener('pointermove', (e) => {
      if (!chrome) return;
      if (v.drag) {
        v.ty = v.drag.ry + (e.clientX - v.drag.x) * 0.0065;
        v.tx = Math.max(-0.7, Math.min(0.7, v.drag.rx + (e.clientY - v.drag.y) * 0.004));
      } else if (e.pointerType === 'mouse' && !calm.matches) {
        v.ty = v.turn + REST[1] + (e.clientX / innerWidth - 0.5) * 0.7;
        v.tx = REST[0] + (e.clientY / innerHeight - 0.5) * 0.22;
      } else return;
      wake();
    });
    stage.addEventListener('pointerdown', (e) => {
      if (!live || host !== stage || e.button) return;
      v.drag = { x: e.clientX, y: e.clientY, rx: v.rx, ry: v.ry };
      v.tx = v.rx;
      v.ty = v.ry;
      stage.setPointerCapture(e.pointerId);
    });
    const drop = () => {
      if (!v.drag) return;
      v.drag = null;
      const to = v.ry + Math.max(-9, Math.min(9, v.vy)) * 0.45; // a flick carries on, then the front comes back
      v.turn = Math.round((to - REST[1]) / TURN) * TURN;
      v.tx = REST[0];
      v.ty = REST[1] + v.turn;
      wake();
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(type, drop);

    start();
  };

  // The still is the page's first impression; the live logo waits until that is on screen.
  if (!navigator.connection?.saveData) {
    if (document.readyState === 'complete') idle(begin);
    else addEventListener('load', () => idle(begin), { once: true });
  }
  return api;
}
