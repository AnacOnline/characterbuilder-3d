import { Link } from 'react-router-dom'
import { AppHeader, Icon, REPOSITORY_URL, type IconName } from '../../components'
import { MODEL_IDS, MODEL_INFO } from '../../data'
import { usePageTitle } from '../../hooks'

const FEATURES: readonly { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'mesh',
    title: 'Real GLB base models',
    text: 'Start from the female or male GLB body shipped in src/models. Both are normalised upright, feet on the stage, facing forward.',
  },
  {
    icon: 'layers',
    title: 'Source & low-poly layers',
    text: 'Show or remove the original source mesh and a decimated low-poly proxy. Compare them side by side, or overlay the low-poly body as a wireframe cage.',
  },
  {
    icon: 'rotate',
    title: 'Heading & camera control',
    text: 'Turn with the heading slider, Q / E or auto-rotate, then orbit, zoom and jump between Front, Angle, Side and Back camera stations.',
  },
  {
    icon: 'footsteps',
    title: 'Movement & procedural motion',
    text: 'Walk manually with WASD or the D-pad, or animate both bases with scripted Walk, Run, Turn and Circulate modes, adjustable tempo and live telemetry.',
  },
]

const STEPS = [
  {
    num: '01',
    title: 'Pick a base body',
    text: 'Choose the high-detail female mesh or the rigged low-poly male mesh in the left rail. Both GLB files stay in the browser cache for fast swaps.',
  },
  {
    num: '02',
    title: 'Compare mesh layers',
    text: 'Use the Mesh tab to display or remove the source mesh and low-poly proxy, pick Light, Medium or Heavy decimation and tint the skin.',
  },
  {
    num: '03',
    title: 'Animate, move & export',
    text: 'Choose a procedural motion in Dynamics, move freely in the Motion tab, frame the shot and export a clean PNG snapshot.',
  },
] as const

const ARCHITECTURE = [
  [
    'src/three/',
    'All Three.js code: renderer, lights, circular stage, camera rig, GLB loading, SimplifyModifier decimation, generated / Mixamo character rigs and both movement simulations.',
  ],
  [
    'src/models/',
    'The two CC-BY-4.0 base assets (female_model.glb and male_model.glb) imported through Vite as URLs.',
  ],
  [
    'src/components/',
    'Reusable React blocks: UI primitives, layout, builder panels, the contact-sheet ModelRail and the CharacterViewport host.',
  ],
  [
    'src/hooks/',
    'useCharacterBuilder (persisted studio config, reset state) and usePageTitle — no Three.js imports.',
  ],
  [
    'src/pages/',
    'Route-level pages — Builder, About and Not Found.',
  ],
  [
    'src/styles/',
    'All styling: design tokens, base rules, animations, component, layout and page styles.',
  ],
  [
    'src/data/',
    'Model metadata and credits, skin and mood catalogs, shared simulation constants, defaults and config sanitisation.',
  ],
  [
    'src/types/ & src/utils/',
    'Shared TypeScript contracts plus framework-agnostic math, colour, formatting, storage, file and string helpers.',
  ],
] as const

const STACK = [
  'Three.js 0.188',
  'SimplifyModifier',
  'GLTFLoader',
  'React 19',
  'TypeScript',
  'Vite',
  'React Router',
  'CSS custom properties',
]

const FACTS = [
  'Both GLB assets are CC-BY-4.0 — attribution links sit in the model rail and below.',
  'Low-poly levels keep roughly 60%, 35% and 20% of the source body triangles; eye meshes stay intact.',
    'The female mesh is a static high-detail base auto-rigged in memory; the male mesh reuses its Mixamo skeleton. Both share the procedural motion presets.',
  'Your studio settings are saved locally in this browser; nothing is uploaded.',
  'Export PNG captures the current WebGL frame, including the model, stage and current lighting mood.',
] as const

/** Static project overview, architecture, usage guide and asset credits. */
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
              A GLB model studio that runs <em>entirely in your browser.</em>
            </h1>
            <p className="about-hero__lead">
              Character Builder 3D loads two real GLB base models, decimates a low-poly proxy on the fly
              with Three.js, and drives both characters with procedural walk, run, turn and circulate
              motion. Toggle mesh layers, compare topology, rotate, orbit, move on the disc and export a
              snapshot — no server, no upload, just meshes and a little bit of play.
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
              What the studio simulates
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
                From base GLB to a posed snapshot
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
              <div className="stack-card__notes">
                <h3 className="stack-card__label">Good to know</h3>
                <ul className="facts">
                  {FACTS.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
              </div>
            </article>
          </section>

          <section className="about-section" aria-labelledby="model-credits">
            <div className="about-section__head">
              <span className="eyebrow">Asset credits</span>
              <h2 id="model-credits" className="about-section__title">
                Base models, licensed CC-BY-4.0
              </h2>
              <p className="about-credits__lead">
                Both base meshes come from Sketchfab and are redistributed unmodified apart from
                normalising scale and position at load time. Low-poly variants are generated in the
                browser from these files.
              </p>
            </div>
            <div className="credit-grid">
              {MODEL_IDS.map((id) => {
                const info = MODEL_INFO[id]
                return (
                  <article key={id} className="credit-card">
                    <span className="credit-card__badge">{info.name}</span>
                    <h3>
                      <a href={info.credit.sourceUrl} target="_blank" rel="noreferrer">
                        {info.credit.title}
                      </a>
                    </h3>
                    <p>
                      By{' '}
                      <a href={info.credit.authorUrl} target="_blank" rel="noreferrer">
                        {info.credit.author}
                      </a>
                    </p>
                    <a
                      className="credit-card__license"
                      href={info.credit.licenseUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {info.credit.license} — Creative Commons Attribution 4.0
                    </a>
                  </article>
                )
              })}
            </div>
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
