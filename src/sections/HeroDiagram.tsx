import { O_BOX } from '../art/oPath'
import type { HeroArt } from '../art/heroArt'
import { OShapes } from '../components/OSymbol'

const GREEN = '#006838'
const LIME = '#C6F432'

function Flow({ d, name }: { d: string; name: string }) {
  return (
    <>
      <path data-flow={name} d={d} stroke={GREEN} strokeWidth="2" />
      <path data-pulse={name} className="pulse" d={d} pathLength="100" stroke={LIME} strokeWidth="2" />
    </>
  )
}

/** Real lines of code go in, one plain answer comes out. */
export function HeroDiagram({ art, absolute }: { art: HeroArt; absolute?: boolean }) {
  const { blocked, o } = art
  const k = o.w / O_BOX.w
  return (
    <svg
      aria-hidden="true"
      width={art.w}
      height={art.h}
      viewBox={`0 0 ${art.w} ${art.h}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={absolute ? { position: 'absolute', left: 0, top: 0, overflow: 'visible' } : { display: 'block', overflow: 'visible' }}
    >
      <g opacity={art.threadOpacity} stroke="#1E1E1E">
        {art.threads.map((t) => (
          <path key={t.d} data-thread={t.row} d={t.d} />
        ))}
      </g>
      <g strokeWidth="5">
        {art.rows.map((r, i) => (
          <g key={i} data-row={i} stroke={r.lit ? GREEN : '#A3A39C'}>
            {r.bars.map((b) => (
              <path key={b.x0} data-bar="" d={`M${b.x0.toFixed(1)} ${b.y}H${b.x1.toFixed(1)}`} />
            ))}
          </g>
        ))}
      </g>
      {blocked && (
        <g stroke="#8E8F88" strokeWidth="1" data-blocked="">
          {blocked.files.map(([x, y, w]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={w} height="6" rx="3" />
          ))}
          {blocked.wires.map((w) => (
            <path key={w.y} d={`M${w.x0} ${w.y}H${w.x1}`} strokeDasharray="2 5" />
          ))}
          <path data-wall="" d={`M${blocked.wall.x} ${blocked.wall.y0}V${blocked.wall.y1}`} stroke="#1E1E1E" strokeWidth="2" />
        </g>
      )}
      <Flow name="hot" d={art.hot} />
      <Flow name="out" d={art.out} />
      <g data-o="" transform={`translate(${o.x - o.w / 2} ${(o.y - (o.w * O_BOX.h) / O_BOX.w / 2).toFixed(1)}) scale(${k.toFixed(4)})`} fill={GREEN}>
        <OShapes />
      </g>
    </svg>
  )
}
