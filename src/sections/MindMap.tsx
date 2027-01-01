import { useRef } from 'react'
import { MIND_DESKTOP, MIND_MOBILE, PARTS } from '../art/mindArt'
import { Heading } from '../components/Heading'
import { useScene } from '../motion/useScene'
import { MindDiagram, MindNumbers } from './MindDiagram'
import { mindScene } from './mindScene'

const Card = ({ left, top, text }: { left: number; top: number; text: string }) => (
  <div className="mc" style={{ left, top, width: 240 }}>
    <div>{text}</div>
  </div>
)

export function MindMap() {
  const ref = useRef<HTMLDivElement>(null)
  useScene(ref, mindScene, 0.25)
  const art = MIND_DESKTOP
  return (
    <section className="sec mind" id="mind-map">
      <div className="wrap">
        <Heading>Architect builds a mind map for any repo.</Heading>
        <div className="hold" role="group" aria-label="Example mind map, drawn from Architect’s own repo" ref={ref}>
          <div className="dia-d" style={{ position: 'relative', width: art.w, height: art.h, flex: 'none' }}>
            <MindDiagram art={art} absolute />
            {art.blocks.map((b) => (
              <div key={b.key} className="ml" data-label={b.key} style={{ left: b.x - 130, top: Math.round(b.y - art.s - 58) }}>
                <b>{b.title}</b>
              </div>
            ))}
            <Card left={0} top={24} text="Your question" />
            <Card left={960} top={558} text="A clear answer" />
          </div>
          <div className="dia-m mm">
            <MindDiagram art={MIND_MOBILE}>
              <MindNumbers art={MIND_MOBILE} />
            </MindDiagram>
            <ol>
              {PARTS.map((p, i) => (
                <li key={p.key}>
                  <span className="mono">{i + 1}</span>
                  <div>
                    <b>{p.title}</b>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <p className="note no-m">Example: Architect’s own repo</p>
      </div>
    </section>
  )
}
