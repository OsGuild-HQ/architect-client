import { MIND_DESKTOP, MIND_MOBILE, slab, type Block, type Key, type MindArt, type Wire } from '../art/mindArt'
import { O_TURN } from '../art/oPath'
import { clamp, inOut, land, mix, outBack, outCubic, stagger } from '../motion/ease'
import { hide, pixelIn } from '../motion/reveal'
import type { Scope } from '../motion/scope'
import type { Scene } from '../motion/useScene'

const SVG = 'http://www.w3.org/2000/svg'
const PIECES = ['fill', 'face', 'roof', 'floor', 'sides'] as const

/**
 * A block that can come apart into its layers, one per file. Closed and built,
 * it shows the design's own drawing.
 */
class Cube {
  hovered = false
  private built = 1
  private open = 0
  private speed = 0
  private nudge = 0
  private stop?: () => void
  private group: SVGGElement
  private solid: SVGGElement
  private layers: SVGGElement
  private lid: SVGGElement
  private dots: SVGCircleElement[]
  private dotSize: number
  private slabs: Record<(typeof PIECES)[number], SVGPathElement>[] = []
  private s: Scope
  private block: Block
  private art: MindArt
  private followers: (HTMLElement | SVGElement)[]

  constructor(s: Scope, svg: SVGSVGElement, block: Block, art: MindArt, followers: (HTMLElement | SVGElement)[]) {
    this.s = s
    this.block = block
    this.art = art
    this.followers = followers
    this.group = svg.querySelector(`[data-cube=${block.key}]`)!
    this.solid = this.group.querySelector('[data-solid]')!
    this.layers = this.group.querySelector('[data-layers]')!
    this.lid = this.group.querySelector('[data-lid]')!
    this.dots = [...this.lid.querySelectorAll('circle')]
    this.dotSize = Number(this.dots[0]?.getAttribute('r') ?? 0)
    s.onKill(() => this.layers.replaceChildren())
    s.on(this.group, 'pointerenter', () => this.hover(true))
    s.on(this.group, 'pointerleave', () => this.hover(false))
  }

  hide() {
    this.built = 0
    this.draw()
  }

  /** Layers drop into place, bottom first. */
  async build(ms: number) {
    await this.s.tween(ms, (p) => {
      this.built = p
      this.draw()
    })
  }

  private hover(on: boolean) {
    if (this.built < 1 || on === this.hovered) return
    this.hovered = on
    if (on) this.ripple()
    this.spring()
  }

  /** A signal passes through: the layers part and close, and the picture on top blinks. */
  pulse() {
    this.nudge = 0.62
    this.spring()
    void this.s.wait(190).then(() => (this.nudge = 0))
    this.ripple()
  }

  private ripple() {
    if (this.block.key === 'think') {
      const tile = this.lid.querySelector('.o-tile')!
      void this.s.tween(800, (p) => this.s.attr(tile, 'transform', `rotate(${180 * p} ${O_TURN.x} ${O_TURN.y})`), outBack).then(() => this.s.restore(tile))
      return
    }
    void this.s
      .tween(640, (p) => {
        this.dots.forEach((c, i) => {
          const q = stagger(p, i, this.dots.length, 0.86)
          this.s.attr(c, 'r', (this.dotSize * (1 + 0.75 * Math.sin(q * Math.PI))).toFixed(3))
        })
      })
      .then(() => this.s.restore(...this.dots))
  }

  private spring() {
    this.stop ??= this.s.frame((ms) => {
      const dt = ms / 1000
      const to = Math.max(this.hovered ? 1 : 0, this.nudge)
      this.speed += ((to - this.open) * 210 - this.speed * 17) * dt
      this.open = Math.max(0, this.open + this.speed * dt)
      if (!to && this.open < 0.004 && Math.abs(this.speed) < 0.05) {
        this.open = 0
        this.speed = 0
        this.stop?.()
        this.stop = undefined
      }
      this.draw()
    })
  }

  private makeSlabs() {
    const ink = '#050B06'
    const dark = this.block.key === 'think'
    for (let i = 0; i < this.block.layers; i++) {
      const g = document.createElementNS(SVG, 'g')
      const made = {} as (typeof this.slabs)[number]
      for (const name of PIECES) {
        const p = document.createElementNS(SVG, 'path')
        p.setAttribute('stroke-width', name === 'face' ? '1' : String(this.art.big ? 1.75 : 1.4))
        if (name === 'fill') p.setAttribute('fill', dark ? ink : '#FFFFFF')
        else p.setAttribute('stroke', name === 'face' ? (dark ? 'rgba(255,255,255,0.28)' : '#DDDCD6') : ink)
        made[name] = p
        g.append(p)
      }
      this.slabs.push(made)
      this.layers.append(g)
    }
  }

  private draw() {
    const { s, block, art, built, open } = this
    const whole = built === 1 && open === 0
    if (whole) {
      this.layers.replaceChildren()
      this.slabs = []
      s.restore(this.solid, this.lid)
      for (const el of this.followers) s.style(el, 'transform', '')
      return
    }
    if (!this.slabs.length) this.makeSlabs()
    s.style(this.solid, 'visibility', 'hidden')
    const n = block.layers
    const spread = art.s * 0.62
    const gap = spread / Math.max(n - 1, 1.6)
    let top = 0
    let seen = 1
    this.slabs.forEach((piece, i) => {
      const q = stagger(built, i, n, 0.55)
      const drop = built < 1 ? (1 - land(q)) * art.s * 1.5 : 0
      const lift = i * gap * open + drop
      const shape = slab(block, art.s, i, lift)
      for (const name of PIECES) piece[name].setAttribute('d', shape[name])
      const apart = clamp(Math.max(open * 3, drop / 6))
      piece.roof.setAttribute('opacity', String(i === n - 1 ? 1 : apart))
      piece.floor.setAttribute('opacity', String(i === 0 ? 1 : apart))
      const g = piece.fill.parentElement as unknown as SVGGElement
      g.setAttribute('opacity', String(clamp(q * 5)))
      top = lift
      seen = clamp(q * 5)
    })
    s.attr(this.lid, 'transform', `matrix(.866 -.5 .866 .5 ${block.x} ${(block.y - art.s / 2 - top).toFixed(1)})`)
    s.attr(this.lid, 'opacity', seen)
    if (built === 1) for (const el of this.followers) s.style(el, 'transform', `translateY(${-top.toFixed(1)}px)`)
  }
}

const wireName = (w: Wire) => `${w.from}-${w.to}`

export const mindScene: Scene<HTMLElement> = (hold, s) => {
  const wide = hold.querySelector('.dia-d')!.getClientRects().length > 0
  const root = hold.querySelector<HTMLElement>(wide ? '.dia-d' : '.dia-m')!
  const art = wide ? MIND_DESKTOP : MIND_MOBILE
  const svg = root.querySelector('svg')!
  const get = (attr: string, name: string) => svg.querySelector<SVGPathElement>(`[data-${attr}="${name}"]`)!
  const label = (k: Key) => root.querySelector<HTMLElement>(`[data-label=${k}]`)!
  const tick = (k: Key) => svg.querySelector<SVGPathElement>(`[data-tick=${k}]`)
  const cards = [...root.querySelectorAll<HTMLElement>('.mc')]
  const list = [...root.querySelectorAll<HTMLElement>('li')]
  const entry = svg.querySelector<SVGPathElement>('[data-entry]')!
  const exit = svg.querySelector<SVGPathElement>('[data-exit]')
  const cubes = Object.fromEntries(
    art.blocks.map((b) => [b.key, new Cube(s, svg, b, art, [label(b.key), tick(b.key)].filter((e) => e !== null))]),
  ) as Record<Key, Cube>

  for (const c of Object.values(cubes)) c.hide()
  hide(s, ...cards, ...list)
  for (const el of svg.querySelectorAll<SVGElement>('[data-wire],[data-plug],[data-port],[data-cone],[data-tick],[data-entry],[data-exit]')) s.style(el, 'opacity', '0')
  for (const b of art.blocks) s.style(label(b.key), 'opacity', '0')

  const trace = (el: SVGPathElement, ms: number, onTip?: (x: number, y: number, p: number) => void) => {
    const len = el.getTotalLength()
    return s
      .tween(ms, (p) => {
        s.style(el, 'opacity', p ? '1' : '0')
        s.style(el, 'stroke-dasharray', `${(len * p).toFixed(1)} ${len + 10}`)
        if (onTip) {
          const t = el.getPointAtLength(len * p)
          onTip(t.x, t.y, p)
        }
      }, inOut)
      .then(() => s.restore(el))
  }
  const port = (name: string) => {
    const el = get('port', name)
    const r = Number(el.getAttribute('r'))
    s.style(el, 'opacity', '1')
    return s.tween(420, (p) => s.attr(el, 'r', Math.max(0, r * p).toFixed(2)), outBack).then(() => s.restore(el))
  }
  /** Places a cone along its wire. 0.5 is home. */
  const ride = (w: Wire, t: number, size = 1) =>
    s.attr(get('cone', wireName(w)), 'transform', `translate(${mix(w.x1, w.ex, t).toFixed(1)} ${mix(w.y1, w.ey, t).toFixed(1)}) rotate(${w.angle}) scale(${((art.big ? 1 : 0.62) * size).toFixed(3)})`)

  const name = (k: Key) => {
    const el = label(k)
    const t = tick(k)
    if (t) void trace(t, 240)
    s.style(el, 'opacity', '')
    if (wide) void pixelIn(s, el, { cell: 8, ms: 380, delay: 80 })
  }
  const raise = async (k: Key, ms: number) => {
    await cubes[k].build(ms)
    name(k)
  }
  const connect = async (from: Key, to: Key, ms: number) => {
    const w = art.wires.find((x) => x.from === from && x.to === to)!
    const id = wireName(w)
    const cone = get('cone', id)
    ride(w, 0, 0)
    s.style(cone, 'opacity', '1')
    // The cone rides the tip of the wire as far as its own place, then lets go.
    await trace(get('wire', id), ms, (_, __, p) => ride(w, Math.min(p, 0.5) + 0.06 * Math.sin(clamp(p * 2 - 1) * Math.PI), clamp(p * 5)))
    s.restore(cone)
    await trace(get('plug', id), 130)
    void port(id)
    cubes[to].pulse()
  }

  /** One cone goes into its block while the next comes out behind it. */
  const pass = async (w: Wire) => {
    const cone = get('cone', wireName(w))
    await s.tween(360, (p) => ride(w, 0.5 + 0.44 * p, 1 - clamp((p - 0.72) / 0.28)), (t) => t * t)
    cubes[w.to].pulse()
    await s.tween(460, (p) => ride(w, 0.04 + 0.46 * p, clamp(p * 4)), outBack)
    s.restore(cone)
  }
  const wire = (from: Key, to: Key) => pass(art.wires.find((w) => w.from === from && w.to === to)!)

  const signal = document.createElementNS(SVG, 'circle')
  signal.setAttribute('opacity', '0')
  svg.append(signal)
  s.onKill(() => signal.remove())
  const run = (el: SVGPathElement, color: string, ms: number) => {
    const len = el.getTotalLength()
    signal.setAttribute('fill', color)
    return s.tween(ms, (p) => {
      const t = el.getPointAtLength(len * p)
      signal.setAttribute('cx', t.x.toFixed(1))
      signal.setAttribute('cy', t.y.toFixed(1))
      signal.setAttribute('r', String(art.big ? 4.5 : 3))
      signal.setAttribute('opacity', String(clamp(p * 8) * clamp((1 - p) * 12)))
    }, inOut)
  }
  const nod = (card?: HTMLElement) =>
    card && s.tween(460, (p) => s.style(card, 'transform', `translateY(${(Math.sin(p * Math.PI) * 5 * (1 - p * 0.4)).toFixed(2)}px)`), outCubic).then(() => s.style(card, 'transform', ''))

  const play = async () => {
    if (cards[0]) await pixelIn(s, cards[0], { cell: 10, ms: 420 })
    list.forEach((li, i) => void pixelIn(s, li, { cell: 10, ms: 420, delay: 500 + i * 260 }))
    const entryDone = trace(entry, wide ? 950 : 420)
    await s.wait(wide ? 430 : 80)
    await raise('start', 560)
    await entryDone
    const cone = svg.querySelector<SVGGElement>('[data-cone=entry]')
    if (cone) void s.tween(260, (p) => s.style(cone, 'opacity', String(p)))
    void port('entry')
    cubes.start.pulse()

    const screen = raise('screen', 820)
    await s.wait(360)
    await Promise.all([connect('start', 'screen', 520), screen])
    const think = raise('think', 760)
    await s.wait(300)
    await Promise.all([connect('screen', 'think', 520), think])
    // From the middle, the rest of the map goes up at once.
    await Promise.all([
      raise('chat', 700),
      s.wait(140).then(() => raise('read', 760)),
      s.wait(280).then(() => raise('test', 1100)),
      s.wait(380).then(() => connect('think', 'chat', 480)),
      s.wait(540).then(() => connect('think', 'read', 480)),
      s.wait(900).then(() => connect('test', 'think', 480)),
    ])
    if (exit) {
      await trace(exit, 760)
      await pixelIn(s, cards[1], { cell: 10, ms: 420 })
    }
    await s.wait(1600)

    await s.loop(root, async () => {
      void nod(cards[0])
      await run(entry, '#199444', wide ? 1100 : 420)
      cubes.start.pulse()
      await s.wait(220)
      await wire('start', 'screen')
      await wire('screen', 'think')
      await Promise.all([wire('think', 'read'), s.wait(90).then(() => wire('think', 'chat')), s.wait(180).then(() => wire('test', 'think'))])
      if (exit) {
        await run(exit, '#050B06', 820)
        await nod(cards[1])
      }
      await s.wait(2600)
    })
  }
  return () => void play()
}
