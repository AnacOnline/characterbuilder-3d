import { useId } from 'react'
import { cn } from '../../utils'
import { Icon, type IconName } from './Icon'

export interface ToggleProps {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
  icon?: IconName
  disabled?: boolean
  className?: string
}

/** On/off switch row (`role="switch"`) with optional icon and description. */
export function Toggle({
  label,
  description,
  checked,
  onChange,
  icon,
  disabled = false,
  className,
}: ToggleProps) {
  const id = useId()
  const descriptionId = description ? `${id}-desc` : undefined

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-describedby={descriptionId}
      disabled={disabled}
      className={cn('toggle', checked && 'is-on', className)}
      onClick={() => onChange(!checked)}
    >
      {icon ? (
        <span className="toggle__icon" aria-hidden="true">
          <Icon name={icon} size={18} />
        </span>
      ) : null}
      <span className="toggle__text">
        <span className="toggle__label">{label}</span>
        {description ? (
          <span id={descriptionId} className="toggle__desc">
            {description}
          </span>
        ) : null}
      </span>
      <span className="toggle__track" aria-hidden="true">
        <span className="toggle__thumb" />
      </span>
    </button>
  )
}
