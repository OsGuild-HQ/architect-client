import { DISTRICTS } from './cityData'

const PITCH = 7
const STREET_GAP = 5
/** Dot diameter by line length: blank, short, medium, long. */
const DIM = [1.2, 2.6, 4, 5.4]
const LIT = [3.6, 4.8, 6, 6.8]

export type CityDot = { x: number; y: number; row: number; size: number; litSize: number; lit: boolean; district: number }

function build() {
  const raw: { col: number; row: number; kind: number; lit: boolean; district: number }[] = []
  const streets: { name: string; start: number; width: number }[] = []
  let col = 0
  let top = 0
  let spot = { col: 0, cols: 1, rows: 0, hitRow: 0 }
  DISTRICTS.forEach((d, district) => {
    const start = col
    for (const { lines, hit } of d.files) {
      const cols = Math.max(1, Math.round(Math.sqrt(lines.length / 3.1)))
      const rows = Math.ceil(lines.length / cols)
      top = Math.max(top, rows)
      for (let i = 0; i < lines.length; i++) {
        raw.push({ col: col + (i % cols), row: Math.floor(i / cols), kind: Number(lines[i]), lit: !!hit && i + 1 >= hit[0] && i + 1 <= hit[1], district })
      }
      if (hit) spot = { col, cols, rows, hitRow: Math.floor(hit[1] / cols) }
      col += cols + 1
    }
    streets.push({ name: d.name, start, width: col - 1 - start })
    col += STREET_GAP
  })
  const w = (col - STREET_GAP - 1) * PITCH
  const h = top * PITCH
  const pct = (v: number, of: number) => `${(((v * PITCH) / of) * 100).toFixed(2)}%`
  const dots: CityDot[] = raw.map((r) => ({
    x: r.col * PITCH + 3.5,
    y: h - r.row * PITCH - 3.5,
    row: r.row,
    size: DIM[r.kind],
    litSize: LIT[r.kind],
    lit: r.lit,
    district: r.district,
  }))
  const paths = (lit: boolean) =>
    (lit ? LIT : DIM).map((size) => ({
      size,
      d: dots.filter((c) => c.lit === lit && (lit ? c.litSize : c.size) === size).map((c) => `M${c.x} ${c.y}h0`).join(''),
    }))
  const x = spot.col + spot.cols / 2
  return {
    w,
    h,
    rows: top,
    dots,
    dim: paths(false),
    lit: paths(true),
    litCount: dots.filter((c) => c.lit).length,
    spotX: x * PITCH,
    streets: streets.map((s) => ({ name: s.name, left: pct(s.start, w), width: pct(s.width, w) })),
    flag: { left: pct(x, w), bottom: pct(spot.rows, h) },
    wire: { left: pct(x, w), bottom: pct(spot.hitRow + 1, h), height: pct(spot.rows - spot.hitRow - 1, h) },
  }
}

export const CITY = build()
