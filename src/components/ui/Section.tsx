import type { ReactNode } from 'react'
import { cn } from '../../utils'

export interface SectionProps {
  title: string
  /** Optional supporting line under the title. */
  description?: string
  /** Optional control aligned to the right of the heading (e.g. a reset button). */
  action?: ReactNode
  children: ReactNode
  className?: string
}

/** Titled group of related controls used to structure a control panel. */
export function Section({ title, description, action, children, className }: SectionProps) {
  return (
    <section className={cn('ui-section', className)}>
      <div className="ui-section__head">
        <div className="ui-section__titles">
          <h3 className="ui-section__title">{title}</h3>
          {description ? <p className="ui-section__desc">{description}</p> : null}
        </div>
        {action ? <div className="ui-section__action">{action}</div> : null}
      </div>
      <div className="ui-section__body">{children}</div>
    </section>
  )
}
