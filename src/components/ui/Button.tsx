import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../utils'
import { Icon, type IconName } from './Icon'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'accent'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual style. @default 'secondary' */
  variant?: ButtonVariant
  /** Control height. @default 'md' */
  size?: ButtonSize
  /** Optional icon rendered before the label. */
  icon?: IconName
  /** Optional icon rendered after the label. */
  iconRight?: IconName
  /** Stretch to the full width of the container. */
  block?: boolean
  /** Hide the label on narrow screens (icon stays visible). */
  collapseOnMobile?: boolean
  children?: ReactNode
}

/**
 * Reusable button. When `children` is omitted it renders as a square icon-only
 * button — always pass an `aria-label` in that case.
 */
export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  iconRight,
  block = false,
  collapseOnMobile = false,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const iconOnly = children === undefined || children === null || children === false
  const iconSize = size === 'sm' ? 16 : 18

  return (
    <button
      type={type}
      className={cn(
        'btn',
        `btn--${variant}`,
        `btn--${size}`,
        iconOnly && 'btn--icon-only',
        block && 'btn--block',
        collapseOnMobile && 'btn--collapse-sm',
        className,
      )}
      {...rest}
    >
      {icon ? <Icon name={icon} size={iconSize} className="btn__icon" /> : null}
      {!iconOnly ? <span className="btn__label">{children}</span> : null}
      {iconRight ? <Icon name={iconRight} size={iconSize} className="btn__icon" /> : null}
    </button>
  )
}
