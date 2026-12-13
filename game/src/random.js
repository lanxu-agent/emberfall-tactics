// Tiny seeded PRNG (mulberry32) so battles, screenshots and tests are
// reproducible from a ?seed= parameter.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFromUrl(fallback = 7) {
  try {
    const raw = new URLSearchParams(location.search).get('seed');
    const n = Number(raw);
    return Number.isFinite(n) && raw !== null ? n : fallback;
  } catch {
    return fallback;
  }
}
