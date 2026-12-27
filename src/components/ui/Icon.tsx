import type { ReactNode, SVGProps } from 'react'
import { cn } from '../../utils'

/**
 * Hand-drawn 24×24 line icons. Everything is inline SVG so the bundle has no
 * icon-font or icon-library dependency.
 */
const ICONS = {
  body: (
    <>
      <circle cx="12" cy="4.6" r="2.4" />
      <path d="M5.5 9.6c2.1-1.2 4.2-1.8 6.5-1.8s4.4.6 6.5 1.8" />
      <path d="M5.5 9.6 4.4 15.2" />
      <path d="M18.5 9.6l1.1 5.6" />
      <path d="M9.2 9.2v11" />
      <path d="M14.8 9.2v11" />
    </>
  ),
  mesh: (
    <>
      <path d="M12 3.8 3.6 19h16.8L12 3.8Z" />
      <path d="M7.8 11.4h8.4" />
      <path d="M12 3.8v7.6" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </>
  ),
  move: (
    <>
      <path d="M12 3.5v17" />
      <path d="M3.5 12h17" />
      <path d="m9 6.5 3-3 3 3" />
      <path d="m9 17.5 3 3 3-3" />
      <path d="m6.5 9-3 3 3 3" />
      <path d="m17.5 9 3 3-3 3" />
    </>
  ),
  walk: (
    <>
      <circle cx="8" cy="5.2" r="2" />
      <path d="m8 7.6-1.2 5.1 3.1 2.2 1.2 5" />
      <path d="m7 12.2-3.4 3.2-1.1 3" />
      <path d="m8.6 9.8 4.2 1.2 2.8-1.5" />
      <path d="m14.5 4.5 2.4 2.2 3.4.5" />
      <path d="m14.7 13.7 3.7 1.6 2.1 3" />
    </>
  ),
  run: (
    <>
      <circle cx="14.5" cy="4.5" r="2" />
      <path d="m12.8 7-3.3 3.1 3.7 2.2 3.9-.9 2.1 2.3" />
      <path d="m9.5 10.1-3.8-.3-2.8 2.1" />
      <path d="m13.2 12.3-2.4 4.1-4.5 1.4-2.1 2" />
      <path d="m16.5 11.4-1.2 4.2 2.1 2.5 3.5.4" />
    </>
  ),
  footsteps: (
    <>
      <path d="M8.2 4.2c-1.5.1-2.3 2.1-2.1 4.4.2 2.2 1.3 3.6 2.8 3.5 1.6-.1 2.3-1.8 2.1-4.1-.2-2.4-1.2-3.9-2.8-3.8Z" />
      <path d="M6.8 13.4c-2.2.1-3.7 1.4-3.6 3.2.1 1.6 1.6 2.5 3.6 2.4 2-.2 3.1-1.1 3-2.7-.1-1.8-1.2-3-3-2.9Z" />
      <path d="M16.2 10.3c-1.5-.1-2.4 1.5-2.7 3.7-.2 2.3.4 4 2 4.2 1.5.1 2.7-1.3 2.9-3.5.2-2.3-.7-4.3-2.2-4.4Z" />
      <path d="M17.2 5.8c1.9-.1 3.3.8 3.3 2.4 0 1.5-1.3 2.6-3.2 2.7-1.9.1-3-.8-3-2.3 0-1.6 1.1-2.7 2.9-2.8Z" />
    </>
  ),
  orbit: (
    <>
      <ellipse cx="12" cy="12" rx="8.5" ry="4.3" transform="rotate(-28 12 12)" />
      <circle cx="12" cy="12" r="2.1" />
      <path d="m18.8 5.2 2.1.1-.1 2.1" />
    </>
  ),
  rotate: (
    <>
      <path d="M20 12a8 8 0 1 1-2.35-5.65" />
      <path d="M20 4.5v4.2h-4.2" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.1-1.6h6.4L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-8Z" />
      <circle cx="12" cy="12.4" r="3.3" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11" />
      <path d="m7.6 11 4.4 4.4 4.4-4.4" />
      <path d="M5 19.5h14" />
    </>
  ),
  reset: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4 4.5v4.3h4.3" />
    </>
  ),
  check: <path d="m5 12.6 4.4 4.4L19 7.4" />,
  'arrow-up': (
    <>
      <path d="M12 19.5v-15" />
      <path d="m6 10.5 6-6 6 6" />
    </>
  ),
  'arrow-down': (
    <>
      <path d="M12 4.5v15" />
      <path d="m6 13.5 6 6 6-6" />
    </>
  ),
  'arrow-right': (
    <>
      <path d="M4.5 12h15" />
      <path d="m13.5 6 6 6-6 6" />
    </>
  ),
  'arrow-left': (
    <>
      <path d="M19.5 12h-15" />
      <path d="m10.5 6-6 6 6 6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.2" />
      <circle cx="12" cy="7.7" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.8v2.1" />
      <path d="M12 19.1v2.1" />
      <path d="m4.9 4.9 1.5 1.5" />
      <path d="m17.6 17.6 1.5 1.5" />
      <path d="M2.8 12h2.1" />
      <path d="M19.1 12h2.1" />
      <path d="m4.9 19.1 1.5-1.5" />
      <path d="m17.6 6.4 1.5-1.5" />
    </>
  ),
  github: (
    <path
      fill="currentColor"
      stroke="none"
      d="M12 2.2a9.9 9.9 0 0 0-3.13 19.3c.5.09.68-.22.68-.48v-1.7c-2.76.6-3.34-1.33-3.34-1.33-.45-1.15-1.1-1.45-1.1-1.45-.9-.62.07-.6.07-.6 1 .07 1.52 1.02 1.52 1.02.88 1.52 2.32 1.08 2.88.83.09-.64.35-1.08.63-1.33-2.2-.25-4.51-1.1-4.51-4.9 0-1.08.38-1.97 1.02-2.66-.1-.25-.44-1.26.1-2.62 0 0 .83-.27 2.73 1.02a9.4 9.4 0 0 1 4.97 0c1.9-1.3 2.73-1.02 2.73-1.02.54 1.36.2 2.37.1 2.62.63.69 1.01 1.58 1.01 2.66 0 3.81-2.31 4.65-4.52 4.9.36.3.67.91.67 1.84v2.73c0 .27.18.58.69.48A9.9 9.9 0 0 0 12 2.2Z"
    />
  ),
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof ICONS

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName
  size?: number
  strokeWidth?: number
}

/** Render one of the built-in icons. Decorative by default (`aria-hidden`). */
export function Icon({ name, size = 20, strokeWidth = 1.8, className, ...rest }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cn('icon', className)}
      {...rest}
    >
      {ICONS[name]}
    </svg>
  )
}
