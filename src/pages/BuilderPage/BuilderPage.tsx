import { Link } from 'react-router-dom'
import { AppHeader, Icon } from '../../components'

/**
 * Builder page shell created in Part 1. The full studio (Three.js viewport,
 * control panels and presets) is wired in Parts 2–3.
 */
export function BuilderPage() {
  return (
    <div className="builder-shell">
      <AppHeader
        actions={
          <Link to="/about" className="btn btn--ghost btn--sm btn--collapse-sm">
            <Icon name="info" size={16} className="btn__icon" />
            <span className="btn__label">How it works</span>
          </Link>
        }
      />
      <main className="builder-placeholder">
        <div className="builder-placeholder__card anim-fade-up">
          <span className="eyebrow">Studio boot</span>
          <h1>The 3D character studio is being assembled.</h1>
          <p>
            The workspace, control panels and the Three.js viewport land in the next milestones. Everything is
            built in the open — follow the progress on the About page.
          </p>
        </div>
      </main>
    </div>
  )
}
