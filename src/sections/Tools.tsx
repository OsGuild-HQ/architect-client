import { useRef } from 'react'
import { DotIcon } from '../components/DotIcon'
import { Heading } from '../components/Heading'
import { hide, pixelIn } from '../motion/reveal'
import type { Scope } from '../motion/scope'
import { useScene, type Scene } from '../motion/useScene'

const TOOLS = [
  { name: 'read', title: 'Open a file', icon: ['#######', '.......', '#####..', '.......', '#######', '.......', '###....'] },
  { name: 'glob', title: 'Find files', icon: ['...#...', '#..#..#', '.#.#.#.', '..###..', '.#.#.#.', '#..#..#', '...#...'] },
  { name: 'grep', title: 'Search the code', icon: ['.###...', '#...#..', '#...#..', '#...#..', '.###...', '....##.', '......#'] },
  { name: 'question', title: 'Ask you back', icon: ['.#####.', '#.....#', '......#', '...###.', '...#...', '.......', '...#...'] },
] as const

const POP = 'cubic-bezier(.34, 1.7, .5, 1)'
const GLIDE = 'cubic-bezier(.45, 0, .2, 1)'

/** Each icon acts out its own job. */
const ACTS: Record<string, (s: Scope, svg: SVGSVGElement) => void> = {
  // Text appears in reading order.
  read(s, svg) {
    for (const c of svg.querySelectorAll('circle')) {
      const at = Number(c.dataset.y) * 105 + Number(c.dataset.x) * 38
      s.animate(c, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 300, delay: at, easing: POP, fill: 'backwards' })
    }
  },
  // One pattern reaches out in every direction.
  glob(s, svg) {
    for (const c of svg.querySelectorAll('circle')) {
      const dx = 3 - Number(c.dataset.x)
      const dy = 3 - Number(c.dataset.y)
      s.animate(
        c,
        [{ transform: `translate(${dx}px, ${dy}px) scale(.7)` }, { transform: 'none' }],
        { duration: 620, delay: 90 + Math.hypot(dx, dy) * 70, easing: POP, fill: 'backwards' },
      )
    }
    s.animate(svg, [{ transform: 'rotate(-90deg)' }, { transform: 'none' }], { duration: 1000, easing: GLIDE })
  },
  // The glass looks around, leans in, and comes back.
  grep(s, svg) {
    s.animate(
      svg,
      [
        { transform: 'translate(0, 0)', easing: GLIDE },
        { transform: 'translate(58px, -6px)', offset: 0.26, easing: GLIDE },
        { transform: 'translate(104px, 22px)', offset: 0.5, easing: GLIDE },
        { transform: 'translate(104px, 22px) scale(1.16)', offset: 0.64, easing: GLIDE },
        { transform: 'translate(0, 0)' },
      ],
      { duration: 1700 },
    )
  },
  // The mark is drawn from its hook, and the dot drops in last.
  question(s, svg) {
    const order = ['0-1', '1-0', '2-0', '3-0', '4-0', '5-0', '6-1', '6-2', '5-3', '4-3', '3-3', '3-4']
    for (const c of svg.querySelectorAll('circle')) {
      const i = order.indexOf(`${c.dataset.x}-${c.dataset.y}`)
      if (i >= 0) s.animate(c, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 280, delay: i * 48, easing: POP, fill: 'backwards' })
      else
        s.animate(
          c,
          [
            { transform: 'translateY(-6px)', opacity: 0, easing: 'cubic-bezier(.5, 0, 1, .6)' },
            { transform: 'translateY(0)', opacity: 1, offset: 0.4, easing: 'cubic-bezier(0, .5, .5, 1)' },
            { transform: 'translateY(-1.3px)', offset: 0.6, easing: 'cubic-bezier(.5, 0, 1, .6)' },
            { transform: 'translateY(0)', offset: 0.8, easing: 'cubic-bezier(0, .5, .5, 1)' },
            { transform: 'translateY(-.35px)', offset: 0.9, easing: 'cubic-bezier(.5, 0, 1, .6)' },
            { transform: 'none' },
          ],
          { duration: 900, delay: 560, fill: 'backwards' },
        )
    }
  },
}

const toolsScene: Scene<HTMLUListElement> = (list, s) => {
  const cards = [...list.querySelectorAll('li')]
  hide(s, ...cards)
  const play = () =>
    cards.forEach(async (card, i) => {
      await s.wait(i * 130 + 1)
      const svg = card.querySelector('svg')!
      let busy = true
      const act = async () => {
        busy = true
        ACTS[card.dataset.tool!](s, svg)
        await s.wait(1700)
        busy = false
      }
      void s.wait(240 + i * 110).then(act)
      await pixelIn(s, card, { cell: 24, ms: 620, from: 'bottom' })
      s.on(card, 'pointerenter', () => void (busy || act()))
    })
  return play
}

export function Tools() {
  const ref = useRef<HTMLUListElement>(null)
  useScene(ref, toolsScene)
  return (
    <section className="sec no-m" id="tools">
      <div className="wrap">
        <Heading>
          Four tools. <span>None can write.</span>
        </Heading>
        <ul className="tools" ref={ref}>
          {TOOLS.map((t) => (
            <li key={t.name} data-tool={t.name}>
              <DotIcon rows={t.icon} size={72} color="#006838" />
              <h3>{t.title}</h3>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
