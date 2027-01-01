import { useLayoutEffect, useSyncExternalStore, type RefObject } from 'react'
import { Scope } from './scope'

function useMedia(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const m = matchMedia(query)
      m.addEventListener('change', notify)
      return () => m.removeEventListener('change', notify)
    },
    () => matchMedia(query).matches,
  )
}

/**
 * Sets the stage before first paint, then returns what to play once the element
 * scrolls into view.
 */
export type Scene<T extends Element> = (el: T, scope: Scope) => () => void

/**
 * Scenes must be module-level functions. With reduced motion they never run.
 * depth is how far into the window the element comes before it plays, 0 to 1.
 */
export function useScene<T extends Element>(ref: RefObject<T | null>, scene: Scene<T>, depth = 0.18) {
  const still = useMedia('(prefers-reduced-motion: reduce)')
  // The design swaps its diagrams at this width, so scenes start over when it is crossed.
  const wide = useMedia('(min-width: 1240px)')
  const phone = useMedia('(max-width: 699px)')

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || still || !el.getClientRects().length) return
    const scope = new Scope()
    const play = scene(el, scope)
    // Capped, so the last section can still reach its mark in a very tall window.
    const margin = Math.min(innerHeight * depth, 300)
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        void fontsReady().then(() => scope.alive && play())
      },
      { rootMargin: `0px 0px ${-margin}px 0px` },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      scope.kill()
    }
  }, [ref, scene, depth, still, wide, phone])
}

let fonts: Promise<unknown> | undefined
/** Measuring text needs the real fonts, but motion never waits long for them. */
function fontsReady() {
  fonts ??= Promise.race([
    Promise.all(
      ['900 20px Doto', '500 20px "Stack Sans Notch"', '400 20px "Stack Sans Text"', '400 20px "JetBrains Mono"'].map((f) =>
        document.fonts.load(f),
      ),
    ).catch(() => {}),
    new Promise((r) => setTimeout(r, 1800)),
  ])
  return fonts
}
