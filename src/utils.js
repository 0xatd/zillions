// Small helpers: seeded RNG, value noise, math.

export function makeRNG(seed) {
  let s = seed >>> 0;
  const rng = function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // State is exposed so saved games restore mid-stream deterministically.
  rng.getState = () => s;
  rng.setState = (v) => { s = v >>> 0; };
  return rng;
}

// 2D value noise with a few octaves.
export function makeNoise(rng) {
  const SIZE = 256;
  const grid = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();
  const at = (x, y) => grid[((y & (SIZE - 1)) * SIZE + (x & (SIZE - 1)))];
  const smooth = (t) => t * t * (3 - 2 * t);

  function single(x, y) {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = smooth(x - x0), fy = smooth(y - y0);
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }

  return function (x, y, octaves = 4, lac = 2, gain = 0.5) {
    let amp = 1, freq = 1, sum = 0, norm = 0;
    for (let o = 0; o < octaves; o++) {
      sum += single(x * freq, y * freq) * amp;
      norm += amp;
      amp *= gain; freq *= lac;
    }
    return sum / norm;
  };
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist2 = (ax, az, bx, bz) => { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; };

// Blend two 0xRRGGBB colours in the linear-sRGB working space, standing in
// for THREE.Color(hex).lerp(other, t).getHex() with colour management on so
// the renderer's tile colours can be computed without three.js. It matches
// THREE.Color.lerp on every shipped palette pair; within 1/255 otherwise.
export function lerpHexLinear(a, b, t) {
  const toLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  const ch = (hex, sh) => toLin((hex >> sh & 255) / 255);
  const q = (v) => Math.max(0, Math.min(255, Math.round(toSrgb(v) * 255)));
  return (q(lerp(ch(a, 16), ch(b, 16), t)) << 16) | (q(lerp(ch(a, 8), ch(b, 8), t)) << 8) | q(lerp(ch(a, 0), ch(b, 0), t));
}

export function formatTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
