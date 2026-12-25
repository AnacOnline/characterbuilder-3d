/** Shared element-id helpers that wire tabs to their panels (WAI-ARIA tabs pattern). */

export function tabButtonId(prefix: string, tabId: string): string {
  return `${prefix}-tab-${tabId}`
}

export function tabPanelId(prefix: string, tabId: string): string {
  return `${prefix}-panel-${tabId}`
}

/** Spread onto the panel element that belongs to `tabId`. */
export function tabPanelProps(prefix: string, tabId: string, active: boolean) {
  return {
    id: tabPanelId(prefix, tabId),
    role: 'tabpanel' as const,
    'aria-labelledby': tabButtonId(prefix, tabId),
    hidden: !active,
    tabIndex: active ? 0 : -1,
  }
}
