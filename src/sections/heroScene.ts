import { O_TURN } from '../art/oPath'
import { HERO_DESKTOP, HERO_MOBILE, type HeroArt } from '../art/heroArt'
import { DotField } from '../motion/dotField'
import { clamp, inOut, linear, mixColor, outBack, outCubic, outQuart, stagger } from '../motion/ease'
import { hide, pixelIn, typist } from '../motion/reveal'
import type { Scope } from '../motion/scope'
import type { Scene } from '../motion/useScene'

const GREY = '#A3A39C'
const INK = '#1E1E1E'
const GREEN = '#006838'
const SVG = 'http://www.w3.org/2000/svg'

/** Everything in one diagram that moves, desktop or mobile. */
function rig(s: Scope, root: HTMLElement, art: HeroArt) {
  const svg = root.querySelector('svg')!
  const all = <T extends Element = SVGPathElement>(q: string) => [...svg.querySelectorAll<T & Element>(q)] as T[]
  const one = <T extends Element = SVGPathElement>(q: string) => svg.querySelector(q) as T
  const rows = all<SVGGElement>('[data-row]')
  const bars = rows.map((r) => [...r.querySelectorAll<SVGPathElement>('[data-bar]')])
  const threads = all('[data-thread]').map((el) => ({ el, row: Number(el.dataset.thread), len: el.getTotalLength() }))
  const o = one<SVGGElement>('[data-o]')
  const tile = o.querySelector('.o-tile')!
  const oHome = o.getAttribute('transform')!
  const wall = svg.querySelector<SVGPathElement>('[data-wall]')
  const blocked = svg.querySelector<SVGGElement>('[data-blocked]')

  // Loose packets, drawn under the O so they slip behind it.
  const layer = document.createElementNS(SVG, 'g')
  o.before(layer)
  s.onKill(() => layer.remove())
  const packet = (r: number, fill: string) => {
    const c = document.createElementNS(SVG, 'circle')
    c.setAttribute('r', String(r))
    c.setAttribute('fill', fill)
    c.setAttribute('opacity', '0')
    layer.append(c)
    return c
  }
  const at = (c: SVGCircleElement, x: number, y: number, opacity: number) => {
    c.setAttribute('cx', x.toFixed(1))
    c.setAttribute('cy', y.toFixed(1))
    c.setAttribute('opacity', String(opacity))
  }

  // The O is springy: each packet it swallows gives it a little push.
  let size = 1
  let speed = 0
  let base = 1
  let resting: (() => void) | undefined
  const drawO = () => s.attr(o, 'transform', `translate(${art.o.x} ${art.o.y}) scale(${size}) translate(${-art.o.x} ${-art.o.y}) ${oHome}`)
  const kick = (push: number) => {
    speed += push
    resting ??= s.frame((ms) => {
      const dt = ms / 1000
      speed += ((base - size) * 380 - speed * 17) * dt
      size = Math.max(0, size + speed * dt)
      drawO()
      if (Math.abs(base - size) < 0.0006 && Math.abs(speed) < 0.01) {
        resting?.()
        resting = undefined
        size = base
        if (base === 1) s.restore(o)
        else drawO()
      }
    })
  }
  const turn = (ms = 720) =>
    s
      .tween(ms, (p) => s.attr(tile, 'transform', `rotate(${180 * p} ${O_TURN.x} ${O_TURN.y})`), outBack)
      .then(() => s.restore(tile)) // a half turn looks the same as none

  const pulse = (name: 'hot' | 'out', ms: number) => {
    const el = one(`[data-pulse=${name}]`)
    return s
      .tween(ms, (p) => {
        s.style(el, 'opacity', '1')
        s.style(el, 'stroke-dashoffset', String(7 - 100 * p))
      }, inOut)
      .then(() => s.style(el, 'opacity', '0'))
  }

  const draw = (name: 'hot' | 'out', ms: number, delay = 0) => {
    const el = one(`[data-flow=${name}]`)
    const len = el.getTotalLength()
    return s
      .tween(ms, (p) => {
        s.style(el, 'opacity', p ? '1' : '0')
        s.style(el, 'stroke-dasharray', `${len * p} ${len + 10}`)
      }, inOut, delay)
      .then(() => s.restore(el))
  }

  const tone = (i: number, near: number, found: boolean) => {
    const rest = art.rows[i].lit && found ? GREEN : GREY
    s.style(rows[i], 'stroke', near > 0.01 ? mixColor(rest, art.rows[i].lit ? GREEN : INK, near) : rest)
    s.attr(rows[i], 'transform', `translate(${(near * 7).toFixed(2)} 0)`)
  }

  return {
    art, turn, pulse, draw, kick,

    hide() {
      s.attr(o, 'opacity', 0)
      for (const el of all('[data-flow], [data-pulse], [data-thread]')) s.style(el, 'opacity', '0')
      for (const el of bars.flat()) s.style(el, 'opacity', '0')
      if (blocked) s.style(blocked, 'opacity', '0')
      rows.forEach((r, i) => art.rows[i].lit && s.style(r, 'stroke', GREY))
    },

    arrive() {
      size = 0.5
      base = 1
      speed = 0
      drawO()
      s.attr(o, 'opacity', 1)
      kick(9)
      return turn(900)
    },

    /** Code is written out, one row chasing the next. */
    write(ms: number) {
      return s.tween(ms, (p) => {
        bars.forEach((row, i) => {
          const rp = stagger(p, i, bars.length, 0.86)
          row.forEach((el, j) => {
            const bp = stagger(rp, j, row.length, 0.35)
            const b = art.rows[i].bars[j]
            s.style(el, 'opacity', bp ? '1' : '0')
            s.attr(el, 'd', `M${b.x0.toFixed(1)} ${b.y}H${(b.x0 + (b.x1 - b.x0) * outCubic(bp)).toFixed(1)}`)
          })
        })
      })
    },

    wire(ms: number) {
      return s
        .tween(ms, (p) => {
          threads.forEach(({ el, len }, i) => {
            const t = outQuart(stagger(p, i, threads.length, 0.9))
            s.style(el, 'opacity', t ? '1' : '0')
            s.style(el, 'stroke-dasharray', `${len * t} ${len + 10}`)
          })
        })
        .then(() => s.restore(...threads.map((t) => t.el)))
    },

    /** A read head moves down the code. Every row it passes sends a packet to the O. */
    async read(ms: number, found: boolean) {
      const sent = new Set<number>()
      const travel: Promise<void>[] = []
      await s.tween(ms, (p) => {
        const head = -2 + (rows.length + 3) * p
        rows.forEach((_, i) => {
          const near = Math.exp(-(((i - head) / 1.5) ** 2))
          const passed = head > i
          tone(i, art.rows[i].lit && !found && passed ? 1 - clamp((head - i) / 3) : near, found || passed)
        })
        threads.forEach((t, k) => {
          if (sent.has(k) || head < t.row) return
          sent.add(k)
          const c = packet(2.4, INK)
          travel.push(
            s.tween(620, (q) => {
              const at2 = t.el.getPointAtLength(t.len * q)
              at(c, at2.x, at2.y, clamp(q * 6) * clamp((1 - q) * 9))
            }, inOut).then(() => {
              c.remove()
              kick(0.16)
            }),
          )
        })
      }, linear)
      rows.forEach((r, i) => {
        s.restore(r)
        if (art.rows[i].lit && !found) s.style(r, 'stroke', '')
      })
      // The first time through, the answer leaves while the last packets are still on their way.
      if (found) await Promise.all(travel)
    },

    showBlocked(ms: number) {
      return blocked ? s.tween(ms, (p) => s.style(blocked, 'opacity', String(p))) : Promise.resolve()
    },

    /** Private files try the same trip, hit the wall, and roll back. */
    async bounce() {
      const b = art.blocked
      if (!b || !wall) return
      await Promise.all(
        b.wires.map(async (w, i) => {
          const c = packet(2.4, '#8E8F88')
          const stop = b.wall.x - 4
          await s.tween(620, (p) => at(c, w.x0 + (stop - w.x0) * p, w.y, clamp(p * 5)), (t) => t * t, i * 170)
          void s.tween(420, (p) => s.attr(wall, 'transform', `translate(${(Math.sin(p * 16) * 4 * (1 - p) ** 2).toFixed(2)} 0)`))
          await s.tween(760, (p) => at(c, stop - (stop - w.x0) * 0.62 * p, w.y - Math.sin(Math.min(1, p * 1.25) * Math.PI) * 7, 1 - p), outCubic)
          c.remove()
        }),
      )
      s.restore(wall)
    },
  }
}

export const heroScene: Scene<HTMLElement> = (hero, s) => {
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => hero.querySelector<T>(sel)!
  const nav = q('.nav')
  const lead = q('.lead')
  const acts = q('.acts')
  const [read, change] = [...hero.querySelectorAll<HTMLElement>('h1 .dot')].map((el) => new DotField(s, el))
  const wide = q('.dia-d').getClientRects().length > 0
  const root = q(wide ? '.dia-d' : '.dia-m')
  const d = rig(s, root, wide ? HERO_DESKTOP : HERO_MOBILE)
  const notes = [...root.querySelectorAll<HTMLElement>('.hl')]
  const talk = root.querySelector<HTMLElement>('.ha')!
  const [youAsk, itAnswers] = talk.querySelectorAll('p')
  const ask = talk.querySelector<HTMLElement>('.ask')!
  const caret = talk.querySelector<HTMLElement>('.ask-caret')!
  const rule = ask.parentElement!
  const answer = talk.querySelector('b')!

  s.style(nav, 'transform', 'translateY(-110%)')
  read.blank()
  change.blank()
  hide(s, lead, acts, ask, youAsk, itAnswers, answer, ...notes)
  s.style(rule, 'border-color', 'transparent')
  d.hide()

  const askIt = async () => {
    await pixelIn(s, youAsk, { cell: 8, ms: 260 })
    const t = typist(s, ask)
    s.style(caret, 'opacity', '1')
    await t.to(t.chars.length, 34, (c) => s.style(caret, 'transform', `translate(${c.right + 2}px, ${c.top + 1}px)`))
    await s.wait(260)
    s.restore(caret)
    s.style(rule, 'transition', 'border-color .4s')
    s.style(rule, 'border-color', '')
  }

  const play = async () => {
    void s.tween(700, (p) => s.style(nav, 'transform', `translateY(${-110 * (1 - p)}%)`), outQuart).then(() => s.restore(nav))
    void read.scan(1000).then(() => read.interactive())
    // The page is usable at once: the button never waits for the story.
    void pixelIn(s, lead, { cell: 12, ms: 650, delay: 350 })
    void pixelIn(s, acts, { cell: 14, ms: 650, delay: 500 })

    await s.wait(450)
    const settle = change.churn()
    void pixelIn(s, notes[0] ?? youAsk, { cell: 8, ms: 320 })
    const written = d.write(900)
    void d.wire(1100)
    await s.wait(350)
    void d.arrive()
    await Promise.all([written, askIt()])

    // The second line makes up its mind while the code is being read.
    void settle(900).then(() => change.interactive())
    await d.read(950, false)
    await d.draw('hot', 420)
    void d.pulse('hot', 620)
    await s.wait(380)
    d.kick(1.4)
    void d.turn()
    await d.draw('out', 260, 180)
    void d.pulse('out', 500)
    void pixelIn(s, itAnswers, { cell: 8, ms: 300 })
    await pixelIn(s, answer, { cell: 9, ms: 620, delay: 120 })

    void d.showBlocked(400)
    if (notes[1]) void pixelIn(s, notes[1], { cell: 8, ms: 420, delay: 200 })
    await s.wait(700)

    await s.loop(root, async () => {
      await d.bounce()
      await s.wait(900)
      await d.read(1500, true)
      await d.pulse('hot', 760)
      d.kick(1.2)
      void d.turn()
      await s.wait(260)
      await d.pulse('out', 560)
      await s.wait(2400)
    })
  }
  return () => void play()
}
