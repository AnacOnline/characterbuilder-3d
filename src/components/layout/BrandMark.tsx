import { Link } from 'react-router-dom'

/** Logo + wordmark linking back to the builder. */
export function BrandMark() {
  return (
    <Link to="/" className="brand" aria-label="Character Builder 3D — home">
      <span className="brand__mark" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="7.2" r="3" fill="currentColor" />
          <path
            d="M5.6 19.6c.6-4.4 3-6.8 6.4-6.8s5.8 2.4 6.4 6.8"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="brand__text">
        <span className="brand__name">
          Character Builder <em>3D</em>
        </span>
        <span className="brand__sub">Prototype Studio</span>
      </span>
    </Link>
  )
}
