import { linear, type Ease } from './ease'

type Frame = (dt: number) => void

// One requestAnimationFrame loop drives everything, and stops when nothing moves.
const frames = new Set<Frame>()
let raf = 0
let last = 0

function tick(now: number) {
  // Long gaps (a hidden tab) count as one frame, so scenes resume where they were.
  const dt = Math.min(Math.max(now - last, 0), 50)
  last = now
  for (const f of [...frames]) f(dt)
  raf = frames.size ? requestAnimationFrame(tick) : 0
}

function onFrame(f: Frame) {
  frames.add(f)
  if (!raf) {
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }
  return () => void frames.delete(f)
}

type Styled = HTMLElement | SVGElement

/**
 * Everything one scene does. Killing a scope stops its motion and puts back
 * every style and attribute it touched, so the page always falls back to the
 * design as drawn.
 */
export class Scope {
  alive = true
  private stops = new Set<() => void>()
  private undo = new Map<Element, Map<string, () => void>>()

  /** Runs each frame until the returned function is called. */
  frame(f: Frame) {
    if (!this.alive) return () => {}
    const off = onFrame(f)
    const stop = () => {
      off()
      this.stops.delete(stop)
    }
    this.stops.add(stop)
    return stop
  }

  /** Eases 0 to 1 over ms. Resolves at the end; never resolves once killed. */
  tween(ms: number, f: (p: number) => void, ease: Ease = linear, delay = 0) {
    return new Promise<void>((done) => {
      let t = -delay
      const stop = this.frame((dt) => {
        t += dt
        if (t < 0) return
        const p = Math.min(t / ms, 1)
        f(p === 1 ? 1 : ease(p))
        if (p === 1) {
          stop()
          done()
        }
      })
    })
  }

  wait(ms: number) {
    return this.tween(ms, () => {})
  }

  onKill(f: () => void) {
    if (this.alive) this.stops.add(f)
    else f()
  }

  on<K extends keyof HTMLElementEventMap>(
    target: Element | Window,
    type: K,
    f: (e: HTMLElementEventMap[K]) => void,
  ) {
    target.addEventListener(type, f as EventListener, { passive: true })
    this.onKill(() => target.removeEventListener(type, f as EventListener))
  }

  private remember(el: Element, key: string, restore: () => void) {
    const seen = this.undo.get(el) ?? new Map<string, () => void>()
    if (!seen.has(key)) seen.set(key, restore)
    this.undo.set(el, seen)
  }

  style(el: Styled, prop: string, value: string) {
    const was = el.style.getPropertyValue(prop)
    this.remember(el, `style:${prop}`, () => el.style.setProperty(prop, was))
    el.style.setProperty(prop, value)
  }

  attr(el: Element, name: string, value: string | number) {
    const was = el.getAttribute(name)
    this.remember(el, name, () => (was === null ? el.removeAttribute(name) : el.setAttribute(name, was)))
    el.setAttribute(name, String(value))
  }

  /** Puts one element back as the design has it. */
  restore(...els: Element[]) {
    for (const el of els) {
      this.undo.get(el)?.forEach((f) => f())
      this.undo.delete(el)
    }
  }

  animate(el: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
    const a = el.animate(keyframes, options)
    const cancel = () => a.cancel()
    this.stops.add(cancel)
    a.onfinish = () => this.stops.delete(cancel)
    return a
  }

  /** Repeats a cycle while el is on screen. */
  async loop(el: Element, cycle: () => Promise<unknown>) {
    let seen = false
    let wake = () => {}
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (seen) wake()
    })
    io.observe(el)
    this.onKill(() => io.disconnect())
    while (this.alive) {
      if (!seen) await new Promise<void>((r) => (wake = r))
      await cycle()
    }
  }

  kill() {
    this.alive = false
    for (const f of [...this.stops]) f()
    this.stops.clear()
    this.restore(...this.undo.keys())
  }
}
