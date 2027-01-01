import type { CSSProperties } from 'react'
import { O_BOX, O_RING, O_TILE } from '../art/oPath'

/** Ring and inner tile as separate shapes, so the tile can turn. */
export function OShapes() {
  return (
    <>
      <path fillRule="evenodd" d={O_RING} />
      <path className="o-tile" d={O_TILE} />
    </>
  )
}

export function OSymbol({ color = 'currentColor', style }: { color?: string; style?: CSSProperties }) {
  return (
    <svg viewBox={`0 0 ${O_BOX.w} ${O_BOX.h}`} aria-hidden="true" fill={color} style={{ display: 'block', ...style }}>
      <OShapes />
    </svg>
  )
}

export function Logo({ color }: { color: string }) {
  return (
    <span role="img" aria-label="OSGuild" className="logo" style={{ color }}>
      <OSymbol style={{ height: 21.6, width: 'auto', aspectRatio: '164 / 156' }} />
      <b aria-hidden="true">SGuild</b>
    </span>
  )
}
