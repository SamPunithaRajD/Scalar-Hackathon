import { useEffect } from 'react'
import { Hero } from './Hero.jsx'
import { HowItWorks } from './HowItWorks.jsx'
import { Languages } from './Languages.jsx'
import { Nav } from './Nav.jsx'
import { Stats } from './Stats.jsx'
import { Journey } from './Journey.jsx'
import { Showcase } from './Showcase.jsx'
import { Closing, Footer, Trust } from './Trust.jsx'

export function Landing() {
  useEffect(() => {
    document.title = 'FoundationSpeech — When words are hard to find, connection should never be lost.'
  }, [])

  return (
    <div className="landing-grid min-h-screen overflow-x-clip bg-canvas font-sans text-fg">
      <a className="skip-link" href="#content">Skip to content</a>
      <Nav />
      <main id="content">
        <Hero />
        <Stats />
        <Journey />
        <HowItWorks />
        <Showcase />
        <Languages />
        <Trust />
        <Closing />
      </main>
      <Footer />
    </div>
  )
}
