import type { ReactNode } from 'react'
import { GLYPH, PARTS, solidBlock, type Block, type MindArt } from '../art/mindArt'
import { O_BOX } from '../art/oPath'
import { OShapes } from '../components/OSymbol'

const INK = '#050B06'
const GO = '#199444'

function Port({ x, y, side, s, color, name }: { x: number; y: number; side: number; s: number; color: string; name: string }) {
  return (
    <circle
      data-port={name}
      r={(s * 0.085).toFixed(1)}
      transform={`matrix(.866 ${0.5 * -side} 0 1 ${(x + side * 0.433 * s).toFixed(1)} ${(y + 0.25 * s).toFixed(1)})`}
      fill={color}
    />
  )
}

function Cone({ x, y, angle, k, color, name }: { x: number; y: number; angle: number; k: number; color: string; name: string }) {
  return (
    <g data-cone={name} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle}) scale(${k})`}>
      <path d="M-8 -6.5L9 -1Q10.5 0 9 1L-8 6.5Z" fill={color} />
      <ellipse cx="-8" rx="3.2" ry="6.5" fill={color} stroke="#FFFFFF" strokeWidth="1" />
    </g>
  )
}

function Glyph({ block, s }: { block: Block; s: number }) {
  if (block.key === 'think') {
    const k = (s * 0.58) / O_BOX.w
    return (
      <g transform={`scale(${k.toFixed(4)}) translate(${-O_BOX.w / 2} ${-O_BOX.h / 2})`} fill="#FFFFFF">
        <OShapes />
      </g>
    )
  }
  const rows = GLYPH[block.key]
  const c = s * 0.082
  return (
    <g fill={INK}>
      {rows.flatMap((r, j) =>
        [...r].map(
          (ch, i) =>
            ch === '#' && (
              <circle key={`${i}-${j}`} cx={((i - (r.length - 1) / 2) * c).toFixed(2)} cy={((j - (rows.length - 1) / 2) * c).toFixed(2)} r={(c * 0.38).toFixed(2)} />
            ),
        ),
      )}
    </g>
  )
}

function Cube({ block, art }: { block: Block; art: MindArt }) {
  const { s, big } = art
  const solid = block.key === 'think'
  const shape = solidBlock(block, s)
  return (
    <g data-cube={block.key}>
      <g data-solid="">
        <path d={shape.outline} fill={solid ? INK : '#FFFFFF'} />
        <path d={shape.seams} stroke={solid ? 'rgba(255,255,255,0.28)' : '#DDDCD6'} strokeWidth="1" />
        <path d={shape.outline} stroke={INK} strokeWidth={big ? 1.75 : 1.4} />
      </g>
      {/* Filled in by the scene while the layers are apart. */}
      <g data-layers="" />
      <g data-lid="" transform={`matrix(.866 -.5 .866 .5 ${block.x} ${(block.y - s / 2).toFixed(1)})`}>
        <Glyph block={block} s={s} />
      </g>
    </g>
  )
}

export function MindDiagram({ art, absolute, children }: { art: MindArt; absolute?: boolean; children?: ReactNode }) {
  const { s, big, entry } = art
  const first = art.blocks.find((b) => b.key === 'start')!
  const stroke = big ? 1.5 : 1.25
  return (
    <svg
      aria-hidden="true"
      width={art.w}
      height={art.h}
      viewBox={`0 0 ${art.w} ${art.h}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={absolute ? { position: 'absolute', left: 0, top: 0, overflow: 'visible' } : { display: 'block', width: '100%', height: 'auto', overflow: 'visible' }}
    >
      {[...art.blocks].sort((a, b) => a.y - b.y).map((b) => (
        <Cube key={b.key} block={b} art={art} />
      ))}
      {art.wires.map((w) => {
        const name = `${w.from}-${w.to}`
        const color = w.light ? '#FFFFFF' : INK
        const to = art.blocks.find((b) => b.key === w.to)!
        return (
          <g key={name}>
            <path data-wire={name} d={`M${w.x1.toFixed(1)} ${w.y1.toFixed(1)}L${w.ex.toFixed(1)} ${w.ey.toFixed(1)}`} stroke={INK} strokeWidth={stroke} />
            <path data-plug={name} d={`M${w.ex.toFixed(1)} ${w.ey.toFixed(1)}L${w.x2.toFixed(1)} ${w.y2.toFixed(1)}`} stroke={color} strokeWidth={stroke} />
            <Port name={name} x={to.x} y={to.y} side={w.side} s={s} color={color} />
            <Cone name={name} x={(w.x1 + w.ex) / 2} y={(w.y1 + w.ey) / 2} angle={w.angle} k={big ? 1 : 0.62} color={INK} />
          </g>
        )
      })}
      {big && art.blocks.map((b) => <path key={b.key} data-tick={b.key} d={`M${b.x} ${(b.y - s - 8).toFixed(1)}v-18`} stroke="#B9B8B1" />)}
      {/* The question comes in: the only green on the map. */}
      <path data-entry="" d={entry.d} stroke={GO} strokeWidth="1.5" />
      <Port name="entry" x={first.x} y={first.y} side={-1} s={s} color={GO} />
      {entry.cone && <Cone name="entry" x={entry.cone[0]} y={entry.cone[1]} angle={-30} k={1} color={GO} />}
      {art.exit && <path data-exit="" d={art.exit} stroke={INK} strokeWidth="1.5" />}
      {children}
    </svg>
  )
}

/** Numbers over the blocks, for the small map. */
export function MindNumbers({ art }: { art: MindArt }) {
  return PARTS.map((p, i) => {
    const b = art.blocks.find((x) => x.key === p.key)!
    return (
      <text key={p.key} data-label={p.key} x={b.x} y={(b.y - art.s - 8).toFixed(1)} textAnchor="middle" fill={INK} style={{ font: "500 14px 'JetBrains Mono', ui-monospace, monospace" }}>
        {i + 1}
      </text>
    )
  })
}
