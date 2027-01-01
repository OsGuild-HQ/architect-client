import { useRef } from 'react'
import { O_TURN } from '../art/oPath'
import { InstallCta, SourceLink } from '../components/Cta'
import { Heading } from '../components/Heading'
import { Logo, OSymbol } from '../components/OSymbol'
import { links } from '../content/site'
import { outBack } from '../motion/ease'
import { hide, pixelIn } from '../motion/reveal'
import { useScene, type Scene } from '../motion/useScene'

/** The O builds itself from pixels. Then its tile keeps turning, a half turn at a time. */
const closingScene: Scene<HTMLElement> = (end, s) => {
  const big = end.querySelector<HTMLElement>('.big')!
  const tile = big.querySelector('.o-tile')!
  const acts = end.querySelector<HTMLElement>('.acts')!
  hide(s, big, acts)
  const turn = (ms: number) =>
    s.tween(ms, (p) => s.attr(tile, 'transform', `rotate(${180 * p} ${O_TURN.x} ${O_TURN.y})`), outBack).then(() => s.restore(tile))
  const play = async () => {
    void pixelIn(s, acts, { cell: 14, ms: 620, delay: 620 })
    void s.wait(520).then(() => turn(1500))
    await pixelIn(s, big, { cell: big.offsetWidth / 15, ms: 1300, from: 'bottom' })
    await s.wait(3200)
    await s.loop(big, async () => {
      await turn(1300)
      await s.wait(3600)
    })
  }
  return () => void play()
}

export function Closing() {
  const ref = useRef<HTMLElement>(null)
  useScene(ref, closingScene, 0.3)
  return (
    <section className="end" ref={ref}>
      <div className="big" aria-hidden="true">
        <OSymbol color="#199444" style={{ width: '100%', height: 'auto' }} />
      </div>
      <div className="wrap">
        <Heading>Your first pull request starts with reading.</Heading>
        <div className="acts">
          <InstallCta white />
          <SourceLink className="more no-m" />
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <Logo color="#FFFFFF" />
        <nav aria-label="Footer">
          <a href={links.repo}>GitHub</a>
          <a href={links.osguild}>osguild.dev</a>
        </nav>
      </div>
    </footer>
  )
}
