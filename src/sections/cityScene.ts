import { CITY } from '../art/cityArt'
import { DotField } from '../motion/dotField'
import { clamp, inOut, land, mix, outBack, outCubic } from '../motion/ease'
import { hide, pixelIn } from '../motion/reveal'
import type { Scene } from '../motion/useScene'

const DIM = '#6E6F68'
const INK = '#1E1E1E'
const GREEN = '#199444'
const LIME = '#C6F432'
const RISE = 2300
const FALL = 620
const HEADROOM = 130

export const cityScene: Scene<HTMLElement> = (el, s) => {
  const map = el.querySelector<HTMLElement>('.map')!
  const svg = map.querySelector('svg')!
  const canvas = map.querySelector<HTMLCanvasElement>('canvas.sky')!
  const ctx = canvas.getContext('2d')!
  const flag = map.querySelector<HTMLElement>('.flag')!
  const wire = map.querySelector<HTMLElement>('.wire')!
  const words = flag.querySelector('p')!
  const streets = [...el.querySelectorAll<HTMLElement>('.street > div')]
  const count = new DotField(s, flag.querySelector<HTMLElement>('.dot')!)

  // Each line of code falls at its own moment: district by district, ground first.
  const fall = CITY.dots.map((d) => ({
    ...d,
    at: d.district * 190 + (d.row / CITY.rows) * 1050 + Math.random() * 260,
    from: 70 + Math.random() * 60,
    lock: 0.15 + ((d.row % 12) / 12) * 0.5 + Math.random() * 0.15,
  }))

  let clock = 0
  let beam = { x: 0, width: 60, power: 0 }
  let lock = 0
  let torch = { x: 0, y: 0, power: 0 }
  let scale = 1

  const fit = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2)
    scale = map.clientWidth / CITY.w
    canvas.width = Math.round(map.clientWidth * ratio)
    canvas.height = Math.round((CITY.h * scale + HEADROOM) * ratio)
    canvas.style.height = `${canvas.height / ratio}px`
    canvas.style.top = `${-HEADROOM}px`
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, HEADROOM * ratio)
  }

  const paint = () => {
    ctx.clearRect(0, -HEADROOM / scale, CITY.w, CITY.h + HEADROOM / scale)
    const pen: Record<string, Path2D> = { [DIM]: new Path2D(), [INK]: new Path2D(), [GREEN]: new Path2D(), [LIME]: new Path2D() }
    for (const d of fall) {
      const p = clamp((clock - d.at) / FALL)
      if (!p) continue
      const y = d.y - d.from * (1 - land(p))
      let r = (d.size / 2) * Math.min(1, p * 3)
      let color = DIM
      if (beam.power) {
        const g = Math.exp(-(((d.x - beam.x) / beam.width) ** 2)) * beam.power
        r = mix(r, 3.3, g * 0.85)
        if (g > 0.45) color = INK
      }
      if (torch.power) {
        const g = Math.exp(-(((d.x - torch.x) ** 2 + (y - torch.y) ** 2) / 1500)) * torch.power
        r = mix(r, 3.5, g)
        if (g > 0.4) color = INK
      }
      if (d.lit && lock) {
        const q = clamp((lock - d.lock) / 0.22)
        if (q) {
          r = Math.max(r, (d.litSize / 2) * mix(0.6, 1, outBack(q)) * (1 + 0.45 * Math.sin(q * Math.PI)))
          color = q < 0.45 ? LIME : GREEN
        }
      }
      pen[color].moveTo(d.x + r, y)
      pen[color].arc(d.x, y, r, 0, 7)
    }
    for (const [color, path] of Object.entries(pen)) {
      ctx.fillStyle = color
      ctx.fill(path)
    }
  }

  const live = (on: boolean) => {
    canvas.style.display = on ? 'block' : 'none'
    if (on) fit()
    s.style(svg, 'opacity', on ? '0' : '')
  }
  s.onKill(() => (canvas.style.display = 'none'))
  s.on(window, 'resize', () => canvas.style.display === 'block' && fit())

  s.style(svg, 'opacity', '0')
  hide(s, flag, ...streets)
  s.style(wire, 'transform', 'scaleY(0)')
  s.style(wire, 'transform-origin', 'bottom')

  const torchlight = () => {
    if (!matchMedia('(hover: hover)').matches) return
    let held = false
    let stop: (() => void) | undefined
    s.on(map, 'pointermove', (e) => {
      const box = map.getBoundingClientRect()
      torch.x = (e.clientX - box.left) / scale
      torch.y = (e.clientY - box.top) / scale
      held = true
      if (stop) return
      live(true)
      stop = s.frame((dt) => {
        torch.power = clamp(torch.power + (held ? dt : -dt) / 180)
        paint()
        if (held || torch.power) return
        stop?.()
        stop = undefined
        live(false)
      })
      paint()
    })
    s.on(map, 'pointerleave', () => (held = false))
  }

  const play = async () => {
    live(true)
    streets.forEach((street, i) => void pixelIn(s, street, { cell: 8, ms: 520, delay: 150 + i * 190 }))
    await s.tween(RISE, (p) => {
      clock = p * (RISE + 400)
      paint()
    })
    clock = Infinity

    // A light crosses the whole city, then comes back to the right street.
    await s.tween(1250, (p) => {
      beam = { x: mix(-120, CITY.w + 60, p), width: 62, power: 1 }
      paint()
    }, inOut)
    await s.tween(780, (p) => {
      beam = { x: mix(CITY.w + 60, CITY.spotX, p), width: mix(62, 34, p), power: 1 }
      paint()
    }, outCubic)

    void s.tween(1150, (p) => {
      lock = p
      beam.power = clamp(1 - p * 2.2)
      paint()
    }).then(() => {
      beam.power = 0
      lock = 2
      live(false)
    })
    await s.wait(430)
    await s.tween(260, (p) => s.style(wire, 'transform', `scaleY(${p})`), outCubic)
    s.restore(wire)
    hide(s, words)
    void count.count(900)
    await s.tween(380, (p) => s.style(flag, 'clip-path', `inset(${(1 - p) * 100}% -60px -2px -60px)`), outCubic)
    s.restore(flag)
    await pixelIn(s, words, { cell: 9, ms: 480 })
    await s.wait(500)
    torchlight()
  }
  return () => void play()
}
