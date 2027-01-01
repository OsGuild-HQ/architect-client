import { clamp, linear } from './ease'
import type { Scope } from './scope'

const HIDDEN = 'inset(0 100% 100% 0)'

export function hide(s: Scope, ...els: (HTMLElement | SVGElement)[]) {
  for (const el of els) s.style(el, 'clip-path', HIDDEN)
}

type PixelOptions = { cell?: number; ms?: number; delay?: number; from?: 'left' | 'right' | 'bottom' }

/**
 * Uncovers an element in square cells, the OSGuild pixel grid. It only clips,
 * so nothing about the element itself changes.
 */
export async function pixelIn(s: Scope, el: HTMLElement, { cell = 14, ms = 700, delay = 0, from = 'left' }: PixelOptions = {}) {
  s.style(el, 'clip-path', HIDDEN)
  if (delay) await s.wait(delay)
  const bleed = 12 // room for letters that hang outside their line box
  const w = el.offsetWidth + bleed * 2
  const h = el.offsetHeight + bleed * 2
  const cells: { x: number; y: number; at: number }[] = []
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      const along = from === 'left' ? x / w : from === 'right' ? 1 - x / w : 1 - y / h
      cells.push({ x: x - bleed, y: y - bleed, at: along * 0.62 + Math.random() * 0.38 })
    }
  }
  cells.sort((a, b) => a.at - b.at)
  let n = 0
  let d = ''
  await s.tween(ms, (p) => {
    // A hair of overlap, so no seams show between neighbouring cells.
    while (n < cells.length && cells[n].at <= p) d += `M${cells[n].x} ${cells[n++].y}h${cell + 0.6}v${cell + 0.6}h-${cell + 0.6}z`
    if (d) s.style(el, 'clip-path', `path("${d}")`)
  })
  s.style(el, 'clip-path', '')
}

type Char = { left: number; right: number; top: number; bottom: number; ch: string }

function measure(el: HTMLElement): Char[] {
  const box = el.getBoundingClientRect()
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  const out: Char[] = []
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const text = node.textContent ?? ''
    for (let i = 0; i < text.length; i++) {
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const r = range.getBoundingClientRect()
      if (r.width) out.push({ left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top, ch: text[i] })
    }
  }
  return out
}

/** Types text that is already laid out, so nothing reflows. Returns a step function. */
export function typist(s: Scope, el: HTMLElement) {
  const chars = measure(el)
  let shown = 0
  const draw = (n: number) => {
    shown = n
    let d = ''
    let line: Char | undefined
    const flush = () => {
      if (line) d += `M${line.left - 6} ${line.top - 4}H${line.right}V${line.bottom + 4}H${line.left - 6}z`
    }
    for (const c of chars.slice(0, n)) {
      if (line && Math.abs(c.top - line.top) < 6) line = { ...line, right: Math.max(line.right, c.right + (c === chars[n - 1] ? 0 : 6)) }
      else {
        flush()
        line = { ...c }
      }
    }
    flush()
    s.style(el, 'clip-path', d ? `path("${d}")` : HIDDEN)
  }
  return {
    chars,
    /** Types up to a character index at a steady pace. */
    async to(end: number, msPerChar: number, onEdge?: (c: Char) => void) {
      const from = shown
      end = clamp(end, 0, chars.length)
      if (end <= from) return
      await s.tween((end - from) * msPerChar, (p) => {
        const n = Math.round(from + (end - from) * p)
        if (n !== shown) draw(n)
        if (onEdge && n) onEdge(chars[n - 1])
      }, linear)
      if (end === chars.length) s.style(el, 'clip-path', '')
    },
  }
}
