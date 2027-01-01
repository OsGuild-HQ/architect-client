export type Ease = (t: number) => number

export const linear: Ease = (t) => t
export const outCubic: Ease = (t) => 1 - (1 - t) ** 3
export const outQuart: Ease = (t) => 1 - (1 - t) ** 4
export const inOut: Ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
/** Overshoots a little, then settles. */
export const outBack: Ease = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2
/** Falls, lands, and bounces once. */
export const land: Ease = (t) => (t < 0.62 ? (t / 0.62) ** 2 : 1 - 0.34 * ((t - 0.62) / 0.38) * (1 - (t - 0.62) / 0.38))

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Progress of one item in a staggered group, from the group's own progress. */
export const stagger = (p: number, i: number, n: number, overlap = 0.5) => {
  const span = 1 / (1 + (Math.max(n, 1) - 1) * (1 - overlap))
  return clamp((p - i * span * (1 - overlap)) / span)
}

/** Mix two #rrggbb colours. */
export function mixColor(a: string, b: string, t: number) {
  const at = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16)
  return `rgb(${[1, 3, 5].map((i) => Math.round(mix(at(a, i), at(b, i), t))).join(' ')})`
}
