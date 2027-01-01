import type { CSSProperties } from 'react'

/** Doto text with a canvas on top for DotField. The canvas is only shown while dots move. */
export function DotText({ as: Tag = 'span', text, style, decorative }: { as?: 'span' | 'div'; text: string; style?: CSSProperties; decorative?: boolean }) {
  return (
    <Tag className="dot" style={style} aria-hidden={decorative || undefined}>
      {text}
      <canvas aria-hidden="true" />
    </Tag>
  )
}
