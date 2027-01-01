import { Fragment, useRef } from 'react'
import { DotText } from '../components/DotText'
import { Heading } from '../components/Heading'
import { links, steps } from '../content/site'
import { DotField } from '../motion/dotField'
import { hide, pixelIn, typist } from '../motion/reveal'
import { useScene, type Scene } from '../motion/useScene'

/** The steps run in order, like the shell would: one finishes, the next begins. */
const stepsScene: Scene<HTMLOListElement> = (list, s) => {
  const items = [...list.querySelectorAll('li')].map((li) => {
    const number = new DotField(s, li.querySelector<HTMLElement>('.dot')!)
    number.blank()
    const code = li.querySelector<HTMLElement>('.code')!
    const title = li.querySelector('h3')!
    hide(s, title, code)
    return { number, title, code, shown: code.getClientRects().length > 0 }
  })
  const play = async () => {
    for (const { number, title, code, shown } of items) {
      const settle = number.churn(90)
      void pixelIn(s, title, { cell: 9, ms: 460, delay: 120 })
      void s.wait(380).then(() => settle(60)).then(() => number.interactive())
      if (!shown) {
        await s.wait(260)
        continue
      }
      await s.wait(340)
      const t = typist(s, code)
      await t.to(t.chars.length, 9)
      await s.wait(160)
    }
  }
  return () => void play()
}

export function Install() {
  const ref = useRef<HTMLOListElement>(null)
  useScene(ref, stepsScene, 0.25)
  return (
    <section className="sec" id="install" style={{ background: '#FFFFFF' }}>
      <div className="wrap">
        <Heading>Three steps to start.</Heading>
        <p className="lead only-m">Best done at your desk.</p>
        <p className="lead no-m">
          Get <a href={links.uv}>uv</a> first.
        </p>
        <ol className="steps" ref={ref}>
          {steps.map((step, i) => (
            <li key={step.title}>
              <DotText as="div" text={String(i + 1)} decorative style={{ fontSize: 72, color: '#006838', marginLeft: -4 }} />
              <h3>{step.title}</h3>
              <pre className="no-m">
                <span className="code">
                  {step.code.map((line, n) => (
                    <Fragment key={line}>
                      {n > 0 && <br />}
                      {line.split('\u200b').map((part, k) => (
                        <Fragment key={part}>
                          {k > 0 && <wbr />}
                          {part}
                        </Fragment>
                      ))}
                    </Fragment>
                  ))}
                </span>
              </pre>
            </li>
          ))}
        </ol>
        <a className="btn b-ink only-m" href={links.guide}>
          Read the install guide
        </a>
      </div>
    </section>
  )
}
