import { Link } from 'react-router-dom'
import { AppHeader, Icon } from '../../components'
import { usePageTitle } from '../../hooks'

/** Fallback route for unknown URLs. */
export function NotFoundPage() {
  usePageTitle('Page not found — Character Builder 3D')

  return (
    <div className="builder-shell">
      <AppHeader />
      <main className="page-scroll">
        <section className="not-found">
          <div className="not-found__inner anim-fade-up">
            <p className="not-found__code" aria-hidden="true">
              404
            </p>
            <h1 className="not-found__title">This page stepped out of frame.</h1>
            <p className="not-found__text">
              The address you followed does not exist. Head back to the studio and keep building your character.
            </p>
            <Link to="/" className="btn btn--primary btn--lg">
              <Icon name="arrow-left" size={18} className="btn__icon" />
              <span className="btn__label">Back to the builder</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
