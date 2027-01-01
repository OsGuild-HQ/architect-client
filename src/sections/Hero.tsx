import { useRef } from 'react'
import { HERO_DESKTOP, HERO_MOBILE } from '../art/heroArt'
import { InstallCta, SourceLink } from '../components/Cta'
import { DotText } from '../components/DotText'
import { Logo } from '../components/OSymbol'
import { example, links } from '../content/site'
import { useScene } from '../motion/useScene'
import { HeroDiagram } from './HeroDiagram'
import { heroScene } from './heroScene'

function Talk() {
  return (
    <>
      <p>You ask</p>
      <div>
        <span className="ask">{example.question}</span>
        <i className="ask-caret" aria-hidden="true" />
      </div>
      <p>Architect answers</p>
      <b>{example.answer}</b>
    </>
  )
}

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  useScene(ref, heroScene, 0)
  return (
    <header className="hero" ref={ref}>
      <div className="nav">
        <a className="home" href="#top" aria-label="OSGuild Architect, home">
          <Logo color="#050B06" />
          <i>architect</i>
        </a>
        <nav className="links" aria-label="Main">
          <a href="#mind-map">Mind map</a>
          <a href="#tools">Tools</a>
          <a href={links.repo}>GitHub</a>
        </nav>
        <a className="btn b-ink" href="#install">
          Install
        </a>
      </div>
      <div className="hero-in" id="top">
        <h1>
          <DotText text="READ THE CODE" /> <DotText text="THEN CHANGE IT" />
        </h1>
        <div className="dias">
          <div className="dia-d" style={{ position: 'relative', width: HERO_DESKTOP.w, height: HERO_DESKTOP.h, flex: 'none' }}>
            <HeroDiagram art={HERO_DESKTOP} absolute />
            <p className="hl" style={{ left: 0, top: 0 }}>
              Your project
            </p>
            <p className="hl" style={{ left: 352, top: 376 }}>
              Private files stay out
            </p>
            <div className="ha" style={{ position: 'absolute', left: 776, top: 108, width: 424 }}>
              <Talk />
            </div>
          </div>
          <div className="dia-m" style={{ width: HERO_MOBILE.w, flex: 'none' }}>
            <HeroDiagram art={HERO_MOBILE} />
            <div className="ha">
              <Talk />
            </div>
          </div>
        </div>
        <p className="lead">Ask any codebase a question, right from your terminal.</p>
        <div className="acts">
          <InstallCta />
          <SourceLink />
        </div>
      </div>
    </header>
  )
}
