import { useRef, type ReactNode } from 'react'
import { hide, pixelIn } from '../motion/reveal'
import { useScene, type Scene } from '../motion/useScene'

const reveal: Scene<HTMLHeadingElement> = (el, s) => {
  hide(s, el)
  return () => void pixelIn(s, el, { cell: 16, ms: 900 })
}

export function Heading({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useScene(ref, reveal, 0.12)
  return (
    <h2 className="h2" ref={ref}>
      {children}
    </h2>
  )
}
