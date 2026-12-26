// The chrome "dx9": letters described as a distance field, ray-marched in one
// fragment shader. They reflect a picture (one per project) and the light bars of
// a photo studio. No DOM in here: the page and scripts/render.mjs both draw with
// this file, so the live logo and the still images always match.

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

const FS = `#version 300 es
precision highp float;
uniform vec2 uRes, uRot; uniform float uMix, uFit, uBase, uAA; uniform vec3 uTint;
uniform sampler2D uA, uB;
out vec4 outc;
const float R = .63, W = .27;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float glyphs(vec2 p){
  vec2 d = p - vec2(-2.02, 0.);
  float g = smin(abs(length(d) - R), seg(d, vec2(R, -.63), vec2(R, 1.5)), mix(.18, .004, smoothstep(R - .14, R + .02, d.x)));
  vec2 x = p - vec2(-.02, 0.);
  float gx = smin(seg(x, vec2(-.58, -.62), vec2(.58, .62)), seg(x, vec2(-.58, .62), vec2(.58, -.62)), .22);
  vec2 n = p - vec2(1.92, .87), t = n - vec2(0., -.87), e = R * vec2(cos(-1.95), sin(-1.95));
  float ang = atan(t.y, t.x);
  float arc = (ang < 0. && ang > -1.95) ? abs(length(t) - R) : min(length(t - vec2(R, 0.)), length(t - e));
  float g9 = smin(abs(length(n) - R), min(seg(n, vec2(R, 0.), vec2(R, -.87)), arc), mix(.18, .004, smoothstep(R - .14, R + .02, n.x)));
  return min(g, min(gx, g9)) - W;
}
float map(vec3 p){
  vec2 q = vec2(glyphs(p.xy) + .235, abs(p.z) - .10);
  return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - .235;
}
vec3 nrm(vec3 p){ vec2 e = vec2(.0015, 0.);
  return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx))); }
mat3 rot(vec2 a){ float c = cos(a.x), s = sin(a.x), C = cos(a.y), S = sin(a.y);
  return mat3(C, 0., -S, 0., 1., 0., S, 0., C) * mat3(1., 0., 0., 0., c, s, 0., -s, c); }
float bars(vec3 d){
  float b = smoothstep(.05, .0, abs(d.y - .60 + .10 * d.x)) * smoothstep(-.8, -.25, d.x) * smoothstep(.9, .35, d.x);
  return b + .75 * smoothstep(.09, .0, abs(d.x + .80)) * smoothstep(-.15, .12, d.y) * smoothstep(.78, .3, d.y);
}
vec3 studio(vec3 d){
  vec3 lit = mix(vec3(1.), uTint * 3.2 + .25, .45);
  vec3 sky = mix(vec3(.94, .99, 1.05), lit * .34, smoothstep(.0, .34, d.y));
  sky = mix(sky, uTint * .30, smoothstep(.30, .86, d.y));
  vec3 gr = mix(uTint * .12 + .004, lit * .40, smoothstep(-.10, -.92, d.y));
  return mix(gr, sky, smoothstep(-.010, .010, d.y));
}
// what the metal sees: the project's picture plus the studio's light bars; x is where on the logo we are
vec3 world(vec3 r, float x, float f, vec2 jit){
  vec2 uv = vec2(.5 + r.x * .50, .462 - r.y * .60) + jit;
  uv = abs(mod(uv + 1., 2.) - 1.);
  float lod = 1.4 + 2.2 * f;
  float front = uMix * 7.4 - 3.7;
  vec3 c = mix(textureLod(uA, uv, lod).rgb, textureLod(uB, uv, lod).rgb, smoothstep(.38, -.38, x - front));
  c = pow(c, vec3(2.1)) * 1.45 * mix(.95, 1.15, f);
  c = mix(studio(r), c + studio(r) * .08, .88) + vec3(1.25, 1.28, 1.4) * bars(r);
  float on = smoothstep(0., .06, uMix) * smoothstep(1., .94, uMix);
  return c * (1. + 1.1 * on * exp(-pow((x - front) / .26, 2.))) + vec3(.34, .35, .38) * on * exp(-pow((x - front) / .11, 2.));
}
vec4 trace(vec3 o, vec3 dv, mat3 M, int steps, float soft, vec2 jit, bool deep){
  o.y += .44;
  vec3 inv = 1. / dv, bc = vec3(0., .44, 0.), bs = vec3(3.05, 1.42, .40);
  vec3 t0 = (bc - bs - o) * inv, t1 = (bc + bs - o) * inv, mn = min(t0, t1), mx = max(t0, t1);
  float tn = max(max(mn.x, mn.y), mn.z), tf = min(min(mx.x, mx.y), mx.z);
  if (tn > tf) return vec4(0.);
  float t = max(tn, 0.), d = 1., m = 1.; vec3 p;
  for (int i = 0; i < steps; i++){ p = o + dv * t; d = map(p); m = min(m, d / t); if (d < .00015 || t > tf) break; t += d * .92; }
  float px = soft * uFit / uRes.y / 9.;
  if (d > .02 && m > px) return vec4(0.);
  float cov = clamp(1. - m / px, 0., 1.);
  vec3 n = nrm(p), ro = reflect(dv, n), nw = M * n;
  float f = pow(1. - clamp(dot(-dv, n), 0., 1.), 4.);
  vec3 c = world(M * ro, p.x, f, jit);
  if (deep && abs(ro.z) < .96){                 // letters reflected in letters
    float s = .05, h = 1.; vec3 q;
    for (int i = 0; i < 40; i++){ q = p + n * .012 + ro * s; h = map(q); if (h < .0008 || s > 2.6) break; s += max(h, .004); }
    if (h < .004){
      vec3 n2 = nrm(q), r2 = reflect(ro, n2);
      c = mix(c, world(M * r2, q.x, .35, jit) * .80, smoothstep(2.6, 1.2, s) * smoothstep(.05, .16, s));
    }
  }
  c *= .60 + .40 * smoothstep(-.95, .30, nw.y);
  c += (uTint * 1.5 + .18) * f * .5;
  c = c / (1. + c * .26) * 1.2;
  return vec4(pow(max(c, 0.), vec3(1. / 2.2)), cov);
}
vec4 pixel(vec2 fc, mat3 M){
  vec2 s = (fc - .5 * uRes) / uRes.y;
  float yb = s.y * uBase;
  s.y -= .186 / uBase;
  vec2 jit = (vec2(hash(fc), hash(fc + 17.3)) - .5) * .0014;
  vec3 ro = vec3(0., .35, 9.), rd = normalize(vec3(s * uFit / 9., -1.) + vec3(0., -.039, 0.));
  vec4 c = trace(ro * M, rd * M, M, 96, 1., jit, true);
  c.rgb *= c.a;
  if (c.a < .99 && rd.y < 0.){                  // polished floor
    float t = (-1.37 - ro.y) / rd.y; vec3 h = ro + rd * t;
    if (h.z > -3.){
      vec4 k = trace(h * M, vec3(rd.x, -rd.y, rd.z) * M, M, 44, 7., jit * 3., false);
      float s0 = -1.36 / uFit, fade = .46 * smoothstep(s0 - 1.05 / uFit, s0, s.y);
      fade *= fade * 2.2 * smoothstep(-1.69, -1.2, yb);
      c += vec4(k.rgb, 1.) * k.a * fade * (1. - c.a);
    }
  }
  return c;
}
void main(){
  mat3 M = rot(uRot);
  vec4 c = vec4(0.);
  if (uAA < 1.5) c = pixel(gl_FragCoord.xy, M);
  else { c += pixel(gl_FragCoord.xy + vec2(-.125, -.375), M); c += pixel(gl_FragCoord.xy + vec2(.375, -.125), M);
         c += pixel(gl_FragCoord.xy + vec2(.125, .375), M); c += pixel(gl_FragCoord.xy + vec2(-.375, .125), M); c *= .25; }
  c.rgb += (hash(gl_FragCoord.xy + .5) - .5) / 255. * c.a;
  outc = clamp(c, 0., 1.);
}`;

/** How the logo stands when nobody touches it: [tilt, turn] in radians. */
export const REST = [-0.05, -0.32];
/** Width / height of the frame that the resting logo fills. */
export const ASPECT = 6.4 / 3.38;
/** The page's background: the shaded sides of the metal pick it up. */
const GROUND = [0x14, 0x16, 0x19].map((v) => (v / 255) ** 2.2);

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * Compiles the shader without blocking the page where the browser can do that.
 * Returns null if the shader does not build.
 * @param {WebGL2RenderingContext} gl
 */
export async function createChrome(gl) {
  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FS));
  gl.bindAttribLocation(program, 0, 'a');
  gl.linkProgram(program);
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await wait(30);
  if (gl.isContextLost() || !gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = {};
  for (const name of ['uRes', 'uRot', 'uMix', 'uA', 'uB', 'uFit', 'uBase', 'uAA', 'uTint']) u[name] = gl.getUniformLocation(program, name);
  gl.uniform1i(u.uA, 0);
  gl.uniform1i(u.uB, 1);
  gl.uniform3f(u.uTint, ...GROUND);
  gl.clearColor(0, 0, 0, 0);

  /** @type {WebGLTexture[]} */
  const pictures = [];
  return {
    has: (i) => Boolean(pictures[i]),
    setPicture(i, bitmap) {
      if (pictures[i]) gl.deleteTexture(pictures[i]);
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      pictures[i] = t;
    },
    /**
     * Fills the canvas. `mix` sweeps picture `to` over picture `from`, left to right;
     * `samples` is 1 while things move and 4 for a picture at rest.
     */
    draw({ rx = REST[0], ry = REST[1], from, to = from, mix = 0, samples = 4 }) {
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const base = Math.max(3.38, (6.4 * h) / w);
      gl.viewport(0, 0, w, h);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pictures[from]);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, pictures[to] ?? pictures[from]);
      gl.uniform2f(u.uRes, w, h);
      gl.uniform2f(u.uRot, rx, ry);
      gl.uniform1f(u.uMix, mix);
      gl.uniform1f(u.uAA, samples);
      gl.uniform1f(u.uBase, base);
      gl.uniform1f(u.uFit, base * (1 + 0.45 * Math.sin(ry) ** 2)); // step back when it turns edge-on
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    /** Milliseconds one frame really takes: reading a pixel back waits for the GPU. */
    time(options) {
      const t = performance.now();
      this.draw(options);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return performance.now() - t;
    },
  };
}
