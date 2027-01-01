import { roundPath, type Point } from './geometry'

/**
 * Architect's own repo as isometric blocks: one block per job, one layer per
 * file, and arrows that follow the real imports.
 */
export type Key = 'start' | 'screen' | 'think' | 'read' | 'chat' | 'test'

type Part = { key: Key; cell: Point; layers: number; title: string }
export const PARTS: readonly Part[] = [
  { key: 'start', cell: [-2, 0], layers: 2, title: 'Start up' },
  { key: 'screen', cell: [-1, 0], layers: 7, title: 'Show it on screen' },
  { key: 'think', cell: [0, 0], layers: 4, title: 'Think' },
  { key: 'read', cell: [1, 0], layers: 4, title: 'Read your files' },
  { key: 'chat', cell: [0, -1], layers: 3, title: 'Remember chats' },
  { key: 'test', cell: [0, 1], layers: 12, title: 'Prove it works' },
]

/** side is the face the wire plugs into: -1 left, 1 right. */
export const WIRES: readonly { from: Key; to: Key; side: -1 | 1 }[] = [
  { from: 'start', to: 'screen', side: -1 },
  { from: 'screen', to: 'think', side: -1 },
  { from: 'think', to: 'read', side: -1 },
  { from: 'think', to: 'chat', side: 1 },
  { from: 'test', to: 'think', side: 1 },
]

export const GLYPH: Record<Exclude<Key, 'think'>, readonly string[]> = {
  start: ['....#..', '.....#.', '#######', '.....#.', '....#..'],
  screen: ['#######', '#.....#', '#######', '#.....#', '#.....#', '#######'],
  read: ['.###...', '#...#..', '#...#..', '#...#..', '.###...', '....##.', '......#'],
  chat: ['#######', '#.....#', '#.###.#', '#.....#', '#######', '.#.....', '#......'],
  test: ['#.#####', '.......', '#.#####', '.......', '#.#####'],
}

export type Block = { key: Key; x: number; y: number; layers: number; title: string }
export type Wire = { from: Key; to: Key; x1: number; y1: number; x2: number; y2: number; ex: number; ey: number; light: boolean; angle: number; side: -1 | 1 }
export type MindArt = {
  w: number
  h: number
  /** Edge length of a block. */
  s: number
  big: boolean
  blocks: Block[]
  wires: Wire[]
  entry: { d: string; cone?: Point }
  exit?: string
}

const f = (v: number) => v.toFixed(1)
const ISO = 0.866

/** The block as the design draws it: outline, and the seams between layers. */
export function solidBlock({ x, y, layers }: Block, s: number) {
  const w = s * ISO
  const h = s / 2
  let seams = `M${f(x - w)} ${f(y - h)}L${x} ${y}L${f(x + w)} ${f(y - h)}M${x} ${y}V${y + s}`
  for (let k = 1; k < layers; k++) {
    const t = (s * k) / layers
    seams += `M${f(x - w)} ${f(y - h + t)}L${x} ${f(y + t)}L${f(x + w)} ${f(y - h + t)}`
  }
  return {
    outline: roundPath([[x, y - s], [x + w, y - h], [x + w, y + h], [x, y + s], [x - w, y + h], [x - w, y - h]], s * 0.09, true),
    seams,
  }
}

/** One layer, lifted off the one below. layer 0 is the bottom. */
export function slab({ x, y, layers }: Block, s: number, layer: number, lift: number) {
  const w = s * ISO
  const h = s / 2
  const t0 = ((layers - 1 - layer) * s) / layers - lift
  const t1 = t0 + s / layers
  const L = f(x - w)
  const R = f(x + w)
  return {
    fill: `M${x} ${f(y - s + t0)}L${R} ${f(y - h + t0)}V${f(y - h + t1)}L${x} ${f(y + t1)}L${L} ${f(y - h + t1)}V${f(y - h + t0)}Z`,
    sides: `M${L} ${f(y - h + t0)}V${f(y - h + t1)}M${R} ${f(y - h + t0)}V${f(y - h + t1)}`,
    roof: `M${L} ${f(y - h + t0)}L${x} ${f(y - s + t0)}L${R} ${f(y - h + t0)}`,
    floor: `M${L} ${f(y - h + t1)}L${x} ${f(y + t1)}L${R} ${f(y - h + t1)}`,
    face: `M${L} ${f(y - h + t0)}L${x} ${f(y + t0)}L${R} ${f(y - h + t0)}M${x} ${f(y + t0)}V${f(y + t1)}`,
  }
}

function build(w: number, h: number, s: number, ox: number, oy: number, dx: number) {
  const dy = (dx * 0.5) / ISO
  const blocks = PARTS.map(({ key, cell: [a, b], layers, title }) => ({ key, title, layers, x: ox + (a + b) * dx, y: Number((oy + (b - a) * dy).toFixed(1)) }))
  const at = (k: Key) => blocks.find((b) => b.key === k)!
  const hw = s * ISO
  const wires = WIRES.map(({ from, to, side }): Wire => {
    const a = at(from)
    const b = at(to)
    const x1 = a.x - side * hw
    const y1 = a.y - s / 2
    const x2 = b.x + side * 0.433 * s
    const y2 = b.y + 0.25 * s
    const ex = b.x + side * hw // where the wire crosses onto the next block
    return { from, to, side, x1, y1, x2, y2, ex, ey: y1 + ((y2 - y1) * (ex - x1)) / (x2 - x1), light: to === 'think', angle: side < 0 ? -30 : -150 }
  })
  return { w, h, s, big: s > 50, blocks, wires, at, hw }
}

function desktop(): MindArt {
  const { at, hw, ...art } = build(1200, 676, 68, 770, 290, 240)
  const { s } = art
  const first = at('start')
  const hx = first.x - 0.433 * s
  const hy = first.y + 0.25 * s
  const last = at('read')
  const qx = 1160
  const ry = last.y - s / 2
  return {
    ...art,
    entry: {
      d: roundPath([[120, 60], [120, hy + (hx - 120) * 0.5774], [hx, hy]], 16),
      cone: [first.x - hw - 34, hy + (0.433 * s + 34) * 0.5774],
    },
    exit: roundPath([[last.x + hw, ry], [qx, ry - (qx - last.x - hw) * 0.5774], [qx, 570]], 16),
  }
}

function mobile(): MindArt {
  const { at, hw: _, ...art } = build(350, 256, 35, 232, 116, 88)
  const first = at('start')
  const hx = first.x - 0.433 * art.s
  const hy = first.y + 0.25 * art.s
  return { ...art, entry: { d: `M2 ${f(hy + (hx - 2) * 0.5774)}L${f(hx)} ${f(hy)}` } }
}

export const MIND_DESKTOP = desktop()
export const MIND_MOBILE = mobile()
