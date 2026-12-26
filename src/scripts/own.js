// Makes a picture for the logo out of a visitor's own file. All of it happens in the browser.

/** The same as the projects' pictures (src/assets/reflect). */
const SIZE = 1024;

/**
 * Steel shows a dark or a flat photo as a grey smudge, so the levels are stretched and the middle
 * is moved to where the projects' pictures have it.
 * @param {Uint8ClampedArray} d
 */
function brighten(d) {
  const count = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < d.length; i += 4 * 37) { count[Math.round(d[i] * 0.213 + d[i + 1] * 0.715 + d[i + 2] * 0.072)]++; n++; }
  const at = (share) => { let sum = 0, v = 0; while (v < 255 && (sum += count[v]) < n * share) v++; return v; };
  const lo = at(0.02) * 0.8, hi = Math.max(lo + 40, 255 - (255 - at(0.98)) * 0.8);
  const middle = Math.min(0.95, Math.max(0.05, (at(0.5) - lo) / (hi - lo)));
  const gamma = Math.min(1.7, Math.max(0.5, Math.log(0.42) / Math.log(middle)));
  const to = Uint8ClampedArray.from({ length: 256 }, (_, v) => 236 * Math.min(1, Math.max(0, (v - lo) / (hi - lo))) ** gamma);
  for (let i = 0; i < d.length; i += 4) { d[i] = to[d[i]]; d[i + 1] = to[d[i + 1]]; d[i + 2] = to[d[i + 2]]; }
}

/**
 * @param {Blob} file
 * @returns {Promise<ImageBitmap>} rejects if the browser cannot open the file as a picture
 */
export async function toPicture(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight, side = Math.min(w, h);
    if (!side) throw new Error('The picture has no size');
    const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
    const paper = canvas.getContext('2d', { willReadFrequently: true });
    paper.fillStyle = '#9aa0a6'; // behind a see-through picture
    paper.fillRect(0, 0, SIZE, SIZE);
    paper.imageSmoothingQuality = 'high';
    // a tall picture keeps more of its top: that is where faces and the sky are
    paper.drawImage(img, (w - side) / 2, (h - side) * 0.35, side, side, 0, 0, SIZE, SIZE);
    const data = paper.getImageData(0, 0, SIZE, SIZE);
    brighten(data.data);
    paper.putImageData(data, 0, 0);
    return await createImageBitmap(canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
}
