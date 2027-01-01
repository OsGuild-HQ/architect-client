export type Point = readonly [number, number]

/** A path through points, with every corner rounded by r. */
export function roundPath(pts: readonly Point[], r: number, close = false) {
  const n = pts.length
  const f = (v: number) => v.toFixed(1)
  const toward = (a: Point, b: Point): Point => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [a[0] + ((b[0] - a[0]) * r) / len, a[1] + ((b[1] - a[1]) * r) / len]
  }
  let d = ''
  pts.forEach((p, i) => {
    if (!close && (i === 0 || i === n - 1)) {
      d += `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}`
      return
    }
    const u = toward(p, pts[(i - 1 + n) % n])
    const v = toward(p, pts[(i + 1) % n])
    d += `${d ? 'L' : 'M'}${f(u[0])} ${f(u[1])}Q${f(p[0])} ${f(p[1])} ${f(v[0])} ${f(v[1])}`
  })
  return close ? `${d}Z` : d
}
