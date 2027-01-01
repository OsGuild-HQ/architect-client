import { useRef } from 'react'
import { CITY } from '../art/cityArt'
import { DotText } from '../components/DotText'
import { Heading } from '../components/Heading'
import { useScene } from '../motion/useScene'
import { cityScene } from './cityScene'

const Dots = ({ paths, color }: { paths: typeof CITY.dim; color: string }) =>
  paths.map((p) => <path key={p.size} d={p.d} stroke={color} strokeWidth={p.size} strokeLinecap="round" fill="none" />)

/** One dot per line of code, one building per file, one street per job. */
export function City() {
  const ref = useRef<HTMLDivElement>(null)
  useScene(ref, cityScene, 0.35)
  return (
    <section className="sec city no-m">
      <div className="wrap">
        <Heading>
          Every codebase is a city. <span>Find the right street.</span>
        </Heading>
        <div ref={ref}>
          <div className="map">
            <svg
              viewBox={`0 0 ${CITY.w} ${CITY.h}`}
              role="img"
              aria-label={`Architect’s own source drawn as a city, one dot per line, grouped by job. The ${CITY.litCount} lines that held the answer are green.`}
              style={{ display: 'block', width: '100%', height: 'auto' }}
            >
              <Dots paths={CITY.dim} color="#6E6F68" />
              <Dots paths={CITY.lit} color="#199444" />
            </svg>
            <canvas className="sky" aria-hidden="true" />
            <div className="flag" style={CITY.flag}>
              <DotText as="div" text={String(CITY.litCount)} />
              <p>lines held the answer</p>
            </div>
            <div className="wire" style={CITY.wire} />
          </div>
          <div className="street">
            {CITY.streets.map((s) => (
              <div key={s.name} style={{ left: s.left, width: s.width }}>
                <b>{s.name}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
