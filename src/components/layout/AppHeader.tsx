import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { cn } from '../../utils'
import { Icon } from '../ui/Icon'
import { BrandMark } from './BrandMark'

export const REPOSITORY_URL = 'https://github.com/AnacOnline/characterbuilder-3d'

const NAV_ITEMS = [
  { to: '/', label: 'Builder', end: true },
  { to: '/about', label: 'About', end: false },
] as const

export interface AppHeaderProps {
  /** Page-specific controls rendered on the right before the GitHub link. */
  actions?: ReactNode
}

/** Top application bar shared by every page. */
export function AppHeader({ actions }: AppHeaderProps) {
  return (
    <header className="app-header">
      <BrandMark />

      <nav className="app-nav" aria-label="Primary">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => cn('app-nav__link', isActive && 'is-active')}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="app-header__actions">
        {actions}
        {actions ? <span className="app-header__divider" aria-hidden="true" /> : null}
        <a
          className="btn btn--ghost btn--sm btn--icon-only app-header__repo"
          href={REPOSITORY_URL}
          target="_blank"
          rel="noreferrer"
          aria-label="View source on GitHub"
          title="View source on GitHub"
        >
          <Icon name="github" size={18} />
        </a>
      </div>
    </header>
  )
}
