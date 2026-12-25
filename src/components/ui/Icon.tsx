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
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18h1.4a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4H16a5 5 0 0 0 5-5c0-3-4-5-9-5Z" />
      <circle cx="7.6" cy="11.4" r=".9" fill="currentColor" stroke="none" />
      <circle cx="9.8" cy="7.6" r=".9" fill="currentColor" stroke="none" />
      <circle cx="14.2" cy="7" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  shirt: (
    <path d="M8.5 4 4 6.6l1.9 4.2L8 9.6V20h8V9.6l2.1 1.2L20 6.6 15.5 4a3.6 3.6 0 0 1-7 0Z" />
  ),
  pose: (
    <>
      <path d="M12 3.5c.5 4.2 1.8 5.5 6 6-4.2.5-5.5 1.8-6 6-.5-4.2-1.8-5.5-6-6 4.2-.5 5.5-1.8 6-6Z" />
      <path d="M18.5 14.5c.25 2 .9 2.65 2.9 2.9-2 .25-2.65.9-2.9 2.9-.25-2-.9-2.65-2.9-2.9 2-.25 2.65-.9 2.9-2.9Z" />
      <path d="M5.5 15.5c.2 1.5.7 2 2.2 2.2-1.5.2-2 .7-2.2 2.2-.2-1.5-.7-2-2.2-2.2 1.5-.2 2-.7 2.2-2.2Z" />
    </>
  ),
  sparkle: (
    <path d="M12 3.5c.6 4.3 2.2 5.9 6.5 6.5-4.3.6-5.9 2.2-6.5 6.5-.6-4.3-2.2-5.9-6.5-6.5 4.3-.6 5.9-2.2 6.5-6.5Z" />
  ),
  dice: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle cx="8.4" cy="8.4" r="1.05" fill="currentColor" stroke="none" />
      <circle cx="15.6" cy="8.4" r="1.05" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.05" fill="currentColor" stroke="none" />
      <circle cx="8.4" cy="15.6" r="1.05" fill="currentColor" stroke="none" />
      <circle cx="15.6" cy="15.6" r="1.05" fill="currentColor" stroke="none" />
    </>
  ),
  rotate: (
    <>
      <path d="M20 12a8 8 0 1 1-2.35-5.65" />
      <path d="M20 4.5v4.2h-4.2" />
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
  camera: (
    <>
      <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.1-1.6h6.4L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-8Z" />
      <circle cx="12" cy="12.4" r="3.3" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h9" />
      <path d="M17 7h3" />
      <circle cx="15" cy="7" r="2" />
      <path d="M4 17h3" />
      <path d="M11 17h9" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h10" />
    </>
  ),
  check: <path d="m5 12.6 4.4 4.4L19 7.4" />,
  'chevron-down': <path d="m6 9 6 6 6-6" />,
  'chevron-right': <path d="m9 6 6 6-6 6" />,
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
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />,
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
