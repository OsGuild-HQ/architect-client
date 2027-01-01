import { City } from './sections/City'
import { Closing, Footer } from './sections/Closing'
import { Hero } from './sections/Hero'
import { Install } from './sections/Install'
import { MindMap } from './sections/MindMap'
import { Session } from './sections/Session'
import { Tools } from './sections/Tools'

export default function App() {
  return (
    <div className="ar">
      <Hero />
      <MindMap />
      <City />
      <Session />
      <Tools />
      <Install />
      <Closing />
      <Footer />
    </div>
  )
}
