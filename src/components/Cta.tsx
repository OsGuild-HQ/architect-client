import { links } from '../content/site'
import { DotIcon } from './DotIcon'

const ARROW = ['...#...', '....#..', '#######', '....#..', '...#...']

export function InstallCta({ white = false }: { white?: boolean }) {
  return (
    <a className={white ? 'cta white' : 'cta'} href="#install">
      <span className="chip">
        <DotIcon rows={ARROW} size={22} />
      </span>
      <span>Install Architect</span>
    </a>
  )
}

export function SourceLink({ className = 'more' }: { className?: string }) {
  return (
    <a className={className} href={links.repo}>
      View the source
    </a>
  )
}
