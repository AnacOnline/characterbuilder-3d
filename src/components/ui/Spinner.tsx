import type { CSSProperties } from 'react'
import { cn } from '../../utils'

export interface SpinnerProps {
  /** Diameter in pixels. @default 20 */
  size?: number
  /** When set, announces itself as a live status with this label. */
  label?: string
  className?: string
}

/** Accent-ring loading spinner (decorative unless `label` is given). */
export function Spinner({ size = 20, label, className }: SpinnerProps) {
  const style: CSSProperties = {
    width: size,
    height: size,
    borderWidth: Math.max(2, Math.round(size / 14)),
  }
  if (label) {
    return (
      <span className={cn('spinner-wrap', className)} role="status" aria-live="polite">
        <span className="spinner" style={style} aria-hidden="true" />
        <span className="sr-only">{label}</span>
      </span>
    )
  }
  return <span className={cn('spinner', className)} style={style} aria-hidden="true" />
}
