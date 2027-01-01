import { useRef } from 'react'
import { Heading } from '../components/Heading'
import { example } from '../content/site'
import { outBack } from '../motion/ease'
import { hide, typist } from '../motion/reveal'
import { useScene, type Scene } from '../motion/useScene'

/** The session happens in front of you: typed at the prompt, sent, worked out, answered. */
const sessionScene: Scene<HTMLElement> = (term, s) => {
  const [asked, work, reply] = term.querySelectorAll<HTMLElement>('.chat p')
  const typed = term.querySelector<HTMLElement>('.typed')!
  const caret = term.querySelector<HTMLElement>('.caret')!
  const ticks = [...work.querySelectorAll<HTMLElement>('.g')]
  hide(s, asked, work, reply)
  for (const t of ticks) s.style(t, 'opacity', '0')
  s.onKill(() => (typed.textContent = ''))

  const play = async () => {
    await s.wait(500)
    s.style(caret, 'animation', 'none')
    for (const c of example.question) {
      typed.textContent += c
      await s.wait(c === ' ' ? 75 : 26 + Math.random() * 46)
    }
    await s.wait(380)
    typed.textContent = ''
    s.restore(caret, asked)
    await s.wait(420)

    const log = typist(s, work)
    let from = 0
    for (const tick of ticks) {
      const end = log.chars.findIndex((c, i) => i >= from && c.ch === '✓') + 1
      await log.to(end, 11)
      // Working: the tick breathes until the tool is done.
      await s.tween(620, (p) => s.style(tick, 'opacity', String(0.16 + 0.16 * Math.sin(p * Math.PI * 4))))
      s.style(tick, 'display', 'inline-block')
      await s.tween(320, (p) => {
        s.style(tick, 'opacity', '1')
        s.style(tick, 'transform', `scale(${0.4 + 0.6 * p})`)
      }, outBack)
      s.restore(tick)
      from = end
    }
    await s.wait(360)
    const say = typist(s, reply)
    await say.to(say.chars.length, 20)
  }
  return () => void play()
}

export function Session() {
  const ref = useRef<HTMLDivElement>(null)
  useScene(ref, sessionScene, 0.3)
  return (
    <section className="sec ink no-m" id="session">
      <div className="wrap see">
        <div>
          <Heading>Ask in plain words.</Heading>
          <p className="note">Example session</p>
        </div>
        <div className="term" ref={ref}>
          <div className="chat">
            <p className="w">❯ {example.question}</p>
            <p className="d">
              → grep 'is_secret|hidden_reason' in *.py <span className="g">✓</span>
              <br />→ read src/architect/files.py <span className="g">✓</span>
            </p>
            <p style={{ marginBottom: 0 }}>
              At one checkpoint: <code>src/architect/files.py:197</code>
            </p>
          </div>
          <div className="prompt">
            <span className="w">❯ </span>
            <span className="w typed" aria-hidden="true" />
            <span className="caret" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  )
}
