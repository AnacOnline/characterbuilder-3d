import { Link } from 'react-router-dom'
import { AppHeader, Icon, REPOSITORY_URL } from '../../components'

const FEATURES = [
  {
    icon: 'body',
    title: 'Parametric bodies',
    text: 'Start from a female or male base, then morph height, shoulders, chest, waist, hips and limb thickness in real time.',
  },
  {
    icon: 'palette',
    title: 'Face, hair & skin',
    text: 'Swap skin tones, eye colours and six sculpted hair styles — from a clean buzz cut to a flowing long cut.',
  },
  {
    icon: 'shirt',
    title: 'Mix-and-match outfit',
    text: 'Combine tank tops, tees and long sleeves with shorts, pants or a skirt, plus sneakers, boots or barefoot.',
  },
  {
    icon: 'camera',
    title: 'Pose, stage & export',
    text: 'Try six poses, three studio moods and a turntable, orbit with your mouse, then export a clean PNG snapshot.',
  },
] as const

const STEPS = [
  {
    num: '01',
    title: 'Pick a base',
    text: 'Choose the female or male body prototype, or start from one of the six curated character presets.',
  },
  {
    num: '02',
    title: 'Shape the character',
    text: 'Dial in proportions with the body sliders, then style the face, hair, colours and outfit until it feels right.',
  },
  {
    num: '03',
    title: 'Set the scene',
    text: 'Strike a pose, choose the lighting mood, spin the turntable and download a PNG to share your prototype.',
  },
]

const ARCHITECTURE = [
  ['src/three/', 'Every Three.js concern: renderer, stage, lighting, camera rig, character builders, hair, outfit, poses.'],
  ['src/components/', 'Reusable React building blocks: UI primitives, layout, builder panels and the viewport wrapper.'],
  ['src/pages/', 'Route-level pages — Builder, About and Not Found.'],
  ['src/styles/', 'All styling: design tokens, base rules, animations, component, layout and page styles.'],
  ['src/utils/', 'Framework-agnostic helpers for math, colour, random, storage, files and strings.'],
  ['src/data/', 'Catalogs, palettes, presets and defaults shared by UI and engine.'],
]

const STACK = ['Three.js', 'React 19', 'TypeScript', 'Vite', 'React Router', 'CSS custom properties']

/** Static project overview, architecture and usage guide. */
export function AboutPage() {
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
              Character Builder 3D turns a handful of sliders and swatches into a fully volumetric character
              prototype. Bodies are generated procedurally with Three.js primitives and parametric surfaces — no
              downloaded models, no server, just geometry, light and a little bit of play.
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

          <section className="about-grid" aria-label="Features">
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
              <ul className="facts">
                <li>Zero 3D model downloads — all geometry is generated at runtime.</li>
                <li>Your latest character is saved locally in the browser.</li>
                <li>Fully responsive: works with mouse, keyboard and touch.</li>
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
