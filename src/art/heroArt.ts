import { CODE, isAnswer } from './code'

export type Bar = { x0: number; x1: number; y: number }
export type Row = { bars: Bar[]; end: number; y: number; lit: boolean }

export type HeroArt = {
  w: number
  h: number
  rows: Row[]
  /** Thin wires from the code to the O. row is the code row each one leaves. */
  threads: { d: string; row: number }[]
  threadOpacity: number
  hot: string
  out: string
  o: { x: number; y: number; w: number }
  /** Private files: outlines, the dashed wires that stop short, and the wall. */
  blocked?: { files: readonly (readonly [number, number, number])[]; wires: readonly { x0: number; x1: number; y: number }[]; wall: { x: number; y0: number; y1: number } }
}

const THICK = 5

/** One rounded bar per word of code. */
function toRows(code: readonly string[], x: number, y: number, charWidth: number, pitch: number): Row[] {
  return code.map((line, i) => ({
    y: y + i * pitch,
    end: x + line.length * charWidth,
    lit: isAnswer(line),
    bars: [...line.matchAll(/\S+/g)].map((m) => {
      const x0 = x + m.index * charWidth + THICK / 2
      return { x0, x1: Math.max(x + (m.index + m[0].length) * charWidth - THICK / 2, x0 + 0.1), y: y + i * pitch }
    }),
  }))
}

function desktop(): HeroArt {
  const cy = 196
  const rows = toRows(CODE, 0, 40, 4.5, 12)
  const threads: HeroArt['threads'] = []
  let hot = ''
  rows.forEach((r, i) => {
    const ty = (cy + (i - (rows.length - 1) / 2) * 2.7).toFixed(1)
    const d = `M${(r.end + 12).toFixed(1)} ${r.y}H404C464 ${r.y} 464 ${ty} 520 ${ty}`
    if (r.lit) hot = d
    else threads.push({ d, row: i })
  })
  return {
    w: 1200,
    h: 404,
    rows,
    threads,
    threadOpacity: 0.24,
    hot,
    out: `M678 ${cy}H752`,
    o: { x: 600, y: cy, w: 164 },
    blocked: {
      files: [[1, 378, 62], [70, 378, 112], [1, 392, 96], [104, 392, 44]],
      wires: [{ x0: 196, x1: 330, y: 381 }, { x0: 162, x1: 330, y: 395 }],
      wall: { x: 338, y0: 374, y1: 402 },
    },
  }
}

function mobile(): HeroArt {
  const n = 13
  const h = 322
  const base = 4 + (n - 1) * 11
  const oy = base + 98 + 40
  const threads: HeroArt['threads'] = []
  for (let i = 0; i < 15; i++) {
    if (i === 7) continue
    const x = (10 + i * 23.5).toFixed(1)
    const tx = (175 + (i - 7) * 3.2).toFixed(1)
    threads.push({ d: `M${x} ${base + 14}C${x} ${base + 60} ${tx} ${base + 46} ${tx} ${base + 98}`, row: Math.round((Math.abs(i - 7) / 7) * (n - 1)) })
  }
  return {
    w: 350,
    h,
    rows: toRows(CODE.slice(-n), 10, 4, 4.3, 11),
    threads,
    threadOpacity: 0.26,
    hot: `M175 ${base + 14}V${base + 98}`,
    out: `M175 ${oy + 40}V${h}`,
    o: { x: 175, y: oy, w: 88 },
  }
}

export const HERO_DESKTOP = desktop()
export const HERO_MOBILE = mobile()
