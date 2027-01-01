import { DOTO, GLYPHS } from '../art/doto'
import { clamp } from './ease'
import type { Scope } from './scope'

type Cell = {
  hx: number; hy: number // home
  x: number; y: number; vx: number; vy: number
  size: number; vs: number; on: number
  heat: number
  char: number; bit: number; row: number
}

const BLEED = 56
const LIME = '#C6F432'
/** No vowels, so a shuffle never spells a word. */
const SHUFFLE = [...'CDGHJLMNPQRTVWXZ2357']
const SPRING = { pull: 190, drag: 15, grow: 430, settle: 25 }

/**
 * Plays a line of Doto text as a field of loose dots on a canvas laid exactly
 * over it. While the field moves, the real text is transparent; as soon as every
 * dot is home, the canvas goes away and the real text is back.
 */
export class DotField {
  private cells: Cell[] = []
  private chars = ''
  private radius = 0
  private color = ''
  private stop?: () => void
  private pointer?: { x: number; y: number }
  private busy = 0
  private s: Scope
  private host: HTMLElement
  private canvas: HTMLCanvasElement

  constructor(s: Scope, host: HTMLElement) {
    this.s = s
    this.host = host
    this.canvas = host.querySelector('canvas')!
    this.color = getComputedStyle(host).color
    s.onKill(() => this.release())
    s.on(window, 'resize', () => {
      if (!this.stop) return
      this.release()
      this.finish()
    })
  }

  /** False when Doto did not load, so the plain text is left alone. */
  private get ok() {
    return document.fonts.check('900 20px Doto')
  }

  private layout() {
    const size = parseFloat(getComputedStyle(this.host).fontSize)
    const box = this.host.getBoundingClientRect()
    const ratio = Math.min(devicePixelRatio || 1, 2)
    const { canvas } = this
    canvas.width = Math.ceil((box.width + BLEED * 2) * ratio)
    canvas.height = Math.ceil((box.height + BLEED * 2) * ratio)
    canvas.style.width = `${canvas.width / ratio}px`
    canvas.style.height = `${canvas.height / ratio}px`
    canvas.getContext('2d')!.setTransform(ratio, 0, 0, ratio, 0, 0)

    this.radius = size * DOTO.radius
    this.cells = []
    this.chars = ''
    const node = this.host.firstChild as Text
    const range = document.createRange()
    for (let i = 0; i < node.length; i++) {
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const r = range.getBoundingClientRect()
      const char = this.chars.length
      this.chars += node.data[i]
      if (node.data[i] === ' ' || !r.width) continue
      const base = r.top - box.top + BLEED + Math.round(size * DOTO.ascent)
      for (let row = 0; row < DOTO.rows; row++) {
        for (let col = 0; col < DOTO.cols; col++) {
          const hx = r.left - box.left + BLEED + size * (DOTO.firstX + DOTO.pitch * col)
          const hy = base - size * (DOTO.topY - DOTO.pitch * row)
          this.cells.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, size: 0, vs: 0, on: 0, heat: 0, char, row, bit: 1 << (DOTO.cols - 1 - col) })
        }
      }
    }
  }

  private lit(c: Cell, glyph: string) {
    return (GLYPHS[glyph]?.[c.row] ?? 0) & c.bit ? 1 : 0
  }

  /** Shows a character in one position. */
  private spell(char: number, glyph: string) {
    for (const c of this.cells) if (c.char === char) c.on = this.lit(c, glyph)
  }

  /** Swaps the real text for the field. Starts dark, or already spelled out. */
  private take(spelled: boolean) {
    if (!this.stop) {
      this.layout()
      for (const c of this.cells) {
        c.on = spelled ? this.lit(c, this.chars[c.char]) : 0
        c.size = c.on
      }
      this.canvas.style.display = 'block'
      this.s.style(this.host, 'color', 'transparent')
      this.stop = this.s.frame((dt) => this.step(dt / 1000))
    }
  }

  private release() {
    this.stop?.()
    this.stop = undefined
    this.canvas.style.display = 'none'
  }

  /** Gives the host its own colour back, inline or from the stylesheet. */
  private finish() {
    this.s.restore(this.host)
  }

  private step(dt: number) {
    const ctx = this.canvas.getContext('2d')!
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    const reach = this.radius * 17
    let moving = this.busy > 0 || !!this.pointer
    const draw = (hot: boolean) => {
      ctx.beginPath()
      for (const c of this.cells) {
        if (c.size < 0.02 || c.heat > 0.3 !== hot) continue
        const r = this.radius * c.size
        ctx.moveTo(c.x + r, c.y)
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2)
      }
      ctx.fillStyle = hot ? LIME : this.color
      ctx.fill()
    }
    for (const c of this.cells) {
      let ax = (c.hx - c.x) * SPRING.pull - c.vx * SPRING.drag
      let ay = (c.hy - c.y) * SPRING.pull - c.vy * SPRING.drag
      if (this.pointer) {
        const dx = c.x - this.pointer.x
        const dy = c.y - this.pointer.y
        const d = Math.hypot(dx, dy) || 1
        if (d < reach) {
          const push = (1 - d / reach) ** 2 * 11000
          ax += (dx / d) * push
          ay += (dy / d) * push
        }
      }
      c.vx += ax * dt
      c.vy += ay * dt
      c.x += c.vx * dt
      c.y += c.vy * dt
      c.vs += ((c.on - c.size) * SPRING.grow - c.vs * SPRING.settle) * dt
      c.size = Math.max(0, c.size + c.vs * dt)
      c.heat *= Math.exp(-7 * dt)
      if (Math.abs(c.hx - c.x) + Math.abs(c.hy - c.y) > 0.12 || Math.abs(c.vx) + Math.abs(c.vy) > 2 || Math.abs(c.on - c.size) > 0.02 || c.heat > 0.3) moving = true
    }
    draw(false)
    draw(true)
    if (!moving) {
      this.release()
      this.finish()
    }
  }

  /** Hides the text until something plays. */
  blank() {
    this.s.style(this.host, 'color', 'transparent')
  }

  /** A read head crosses the line and prints each column as it passes. */
  async scan(ms: number) {
    if (!this.ok) return this.finish()
    this.take(false)
    this.busy++
    const lines = [...new Set(this.cells.map((c) => Math.round(c.hy / (this.radius * 24))))]
    const left = Math.min(...this.cells.map((c) => c.hx))
    const right = Math.max(...this.cells.map((c) => c.hx))
    let was = left - 1
    await this.s.tween(ms, (p) => {
      const head = left + (right - left + 2) * p
      for (const c of this.cells) {
        if (c.hx <= was || c.hx > head) continue
        c.on = this.lit(c, this.chars[c.char])
        c.heat = 1
        // Dots off the letter flash small and go, like an unlit display being read.
        if (!c.on) c.size = 0.34
        else c.vs = 16
        c.vy = (Math.random() - 0.5) * 90 * (lines.length > 1 ? 0.6 : 1)
      }
      was = head
    })
    this.busy--
  }

  /** Letters keep changing until the returned function locks them, left to right. */
  churn(every = 120) {
    if (!this.ok) return async () => this.finish()
    this.take(false)
    this.busy++
    const n = this.chars.length
    const next = Array.from({ length: n }, (_, i) => 60 + i * 26)
    let locked = 0
    let t = 0
    const stop = this.s.frame((dt) => {
      t += dt
      for (let i = locked; i < n; i++) {
        if (t < next[i]) continue
        this.spell(i, SHUFFLE[Math.floor(Math.random() * SHUFFLE.length)])
        next[i] = t + every * (0.8 + Math.random() * 0.9)
      }
    })
    return async (ms: number) => {
      await this.s.tween(ms, (p) => {
        const upTo = Math.round(p * n)
        for (; locked < upTo; locked++) {
          this.spell(locked, this.chars[locked])
          for (const c of this.cells) if (c.char === locked && c.on) c.vs += 12
        }
      })
      stop()
      this.busy--
    }
  }

  /** Counts up to the number the text shows. */
  async count(ms: number) {
    if (!this.ok) return this.finish()
    this.take(false)
    this.busy++
    const goal = Number(this.chars)
    let shown = ''
    await this.s.tween(ms, (p) => {
      const text = String(Math.round(goal * clamp(1 - (1 - p) ** 2))).padStart(this.chars.length, ' ')
      if (text === shown) return
      for (let i = 0; i < text.length; i++) if (text[i] !== shown[i]) this.spell(i, text[i])
      shown = text
    })
    this.busy--
  }

  /** Dots make way for the cursor, then spring back. */
  interactive() {
    if (!this.ok || !matchMedia('(hover: hover)').matches) return
    this.s.on(window, 'pointermove', (e) => {
      const box = this.host.getBoundingClientRect()
      const x = e.clientX - box.left
      const y = e.clientY - box.top
      const near = x > -30 && y > -30 && x < box.width + 30 && y < box.height + 30
      if (near) this.take(true)
      this.pointer = near ? { x: x + BLEED, y: y + BLEED } : undefined
    })
    this.s.on(document.documentElement, 'pointerleave', () => (this.pointer = undefined))
  }
}
