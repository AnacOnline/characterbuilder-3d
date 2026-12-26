import { Link } from 'react-router-dom'
import { AppHeader, Icon, REPOSITORY_URL } from '../../components'
import { usePageTitle } from '../../hooks'

const FEATURES = [
  {
    icon: 'body',
    title: 'Presets & parametric bodies',
    text: 'Start from one of six curated characters or a female or male base, then morph height, shoulders, chest, waist, hips and limbs in real time.',
  },
  {
    icon: 'palette',
    title: 'Face, hair & colour',
    text: 'Pick from eight skin tones, nine hair shades and seven eye colours, across six sculpted hairstyles — from a clean buzz cut to a flowing long cut.',
  },
  {
    icon: 'shirt',
    title: 'Mix-and-match outfit',
    text: 'Combine tank tops, tees, long sleeves or none with shorts, pants or a skirt, plus sneakers, boots or barefoot. Every piece has 16 colours to choose from.',
  },
  {
    icon: 'camera',
    title: 'Pose, stage & export',
    text: 'Try six poses, three studio moods and a turntable, orbit freely with mouse or touch, then save a clean PNG snapshot from any camera angle.',
  },
] as const

const STEPS = [
  {
    num: '01',
    title: 'Pick a base',
    text: 'Choose the female or male prototype, start from one of six curated presets, or roll the Randomize dice for a fresh starting point.',
  },
  {
    num: '02',
    title: 'Shape the character',
    text: 'Dial in proportions with the body sliders, then style the hair, eyes and outfit. Every edit is saved in your browser as you go.',
  },
  {
    num: '03',
    title: 'Set the scene',
    text: 'Strike a pose, switch between studio moods, spin the turntable and export a PNG from the Front, Angle, Side or Back camera.',
  },
] as const

const ARCHITECTURE = [
  ['src/three/', 'Every Three.js concern: renderer, stage, lighting, camera rig, character builders, hair, outfit, poses and animation.'],
  ['src/components/', 'Reusable React building blocks: UI primitives, layout, builder panels and the viewport wrapper.'],
  ['src/hooks/', 'Builder state hook and page-title helper: config updates, presets, randomize, reset and local persistence.'],
  ['src/pages/', 'Route-level pages — Builder, About and Not Found.'],
  ['src/styles/', 'All styling: design tokens, base rules, animations, component, layout and page styles.'],
  ['src/data/', 'Catalogs, palettes, presets, defaults and config sanitisation shared by UI and engine.'],
  ['src/types/', 'Shared TypeScript domain model for characters, outfits, scenes and UI contracts.'],
  ['src/utils/', 'Framework-agnostic helpers for math, colour, random, storage, files and strings.'],
] as const

const STACK = ['Three.js 0.188', 'React 19', 'TypeScript', 'Vite', 'React Router', 'CSS custom properties']

const FACTS = [
  'Pick a preset or hit Randomize for an instant starting point.',
  'Drag to orbit, scroll or pinch to zoom — or jump between four camera stations.',
  'Your latest character is saved locally in this browser; nothing is uploaded.',
  'No 3D models to download: every mesh is generated at runtime with Three.js.',
] as const

/** Static project overview, architecture and usage guide. */
export function AboutPage() {
  usePageTitle('About — Character Builder 3D')

  return (
    <div className="builder-shell">
      <AppHeader />
      <main className="page-scroll">
        <article className="about-page">
          <header className="about-hero anim-fade-up">
            <span className="eyebrow">About the project</span>
            <h1 className="about-hero__title">
              A character studio that runs <em>entirely in your browser.</em>
            </h1>
            <p className="about-hero__lead">
              Character Builder 3D turns presets, sliders and colour swatches into a fully volumetric
              character prototype. Bodies are generated procedurally with Three.js geometry and parametric
              profiles — no downloaded models, no server, just light, shapes and a little bit of play.
            </p>
            <div className="about-hero__actions">
              <Link to="/" className="btn btn--primary btn--lg">
                <span className="btn__label">Open the builder</span>
                <Icon name="arrow-right" size={18} className="btn__icon" />
              </Link>
              <a
                className="btn btn--outline btn--lg"
                href={REPOSITORY_URL}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="github" size={18} className="btn__icon" />
                <span className="btn__label">View on GitHub</span>
              </a>
            </div>
          </header>

          <section className="about-grid" aria-labelledby="about-features">
            <h2 id="about-features" className="sr-only">
              What you can create
            </h2>
            {FEATURES.map((feature, index) => (
              <article
                key={feature.title}
                className={`feature-card anim-fade-up anim-delay-${Math.min(index + 1, 3)}`}
              >
                <span className="feature-card__icon">
                  <Icon name={feature.icon} size={22} />
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </section>

          <section className="about-section" aria-labelledby="how-it-works">
            <div className="about-section__head">
              <span className="eyebrow">Three steps</span>
              <h2 id="how-it-works" className="about-section__title">
                From blank stage to shareable character
              </h2>
            </div>
            <div className="steps">
              {STEPS.map((step) => (
                <article key={step.num} className="step-card">
                  <span className="step-card__num">{step.num}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="about-columns" aria-label="Architecture and stack">
            <article className="architecture-card">
              <h2>Modular by design</h2>
              <p>Each layer has one job, and everything reusable is exported through folder barrels.</p>
              <ul className="architecture-list">
                {ARCHITECTURE.map(([path, description]) => (
                  <li key={path}>
                    <code>{path}</code>
                    <span>{description}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="stack-card">
              <h2>Built with</h2>
              <p>A deliberately small toolset: the base Three.js library plus a typed React front end.</p>
              <div className="chips">
                {STACK.map((item) => (
                  <span key={item} className="chip">
                    {item}
                  </span>
                ))}
              </div>
              <h3 className="stack-card__label">Good to know</h3>
              <ul className="facts">
                {FACTS.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </article>
          </section>

          <footer className="about-footer">
            <span>Character Builder 3D — an open-source prototype studio.</span>
            <a href={REPOSITORY_URL} target="_blank" rel="noreferrer">
              github.com/AnacOnline/characterbuilder-3d
            </a>
          </footer>
        </article>
      </main>
    </div>
  )
}
