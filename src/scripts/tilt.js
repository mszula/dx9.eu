// Turns the logo with the phone. The logo stays where it was and the phone moves around it, as if
// the screen were a window; after a while the way the phone is held becomes the new front.

const RAD = Math.PI / 180;
/** How far the logo turns at most, in radians: sideways, and up or down. */
const SIDE = 0.55, UP = 0.2;
/** Seconds after which about two thirds of a new position count as the front. */
const SETTLE = 2.5;

const within = (v, most) => Math.max(-most, Math.min(most, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Which way the device leans: sideways (its right edge up is more) and up or down (standing
 * upright is a quarter turn, lying on a table is zero). Made from where "up" is, because the
 * angles that the browser gives jump when the phone stands upright.
 */
export function lie(beta, gamma, screenAngle) {
  const b = beta * RAD, g = gamma * RAD, a = screenAngle * RAD;
  const x = -Math.cos(b) * Math.sin(g), y = Math.sin(b), z = Math.cos(b) * Math.cos(g);
  const sx = x * Math.cos(a) - y * Math.sin(a), sy = x * Math.sin(a) + y * Math.cos(a);
  return [Math.asin(within(sx, 1)), Math.atan2(sy, z)];
}

/** Whether the browser knows how to ask for the sensor. Only some of those insist on it (iPhone, iPad). */
export const canAsk = () => typeof window.DeviceOrientationEvent?.requestPermission === 'function';

/** Works only right after a tap. @returns {Promise<boolean>} */
export const ask = () => DeviceOrientationEvent.requestPermission().then((answer) => answer === 'granted', () => false);

/**
 * @param {(side: number, up: number) => void} lean gets how far to turn from the front
 * @param {() => void} first called once, when the device turns out to have the sensor
 * @returns {() => void} stops it
 */
export function followTilt(lean, first) {
  let front = null, last = 0, screenWas = 0;
  const off = new AbortController();
  addEventListener('deviceorientation', (e) => {
    if (e.beta === null || e.gamma === null) return;
    const screenAngle = window.orientation ?? screen.orientation?.angle ?? 0;
    const now = lie(e.beta, e.gamma, screenAngle), gap = (e.timeStamp - last) / 1000;
    if (!last) first();
    if (!front || gap > 1 || screenAngle !== screenWas) front = now;
    last = e.timeStamp;
    screenWas = screenAngle;
    const away = [wrap(now[0] - front[0]), wrap(now[1] - front[1])];
    lean(within(away[0], SIDE), within(away[1] * -0.5, UP));
    const share = 1 - Math.exp(-gap / SETTLE);
    if (gap > 0) front = front.map((f, i) => f + away[i] * share);
  }, { signal: off.signal });
  return () => off.abort();
}
