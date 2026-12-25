import { useRef, type KeyboardEvent } from 'react'
import { cn } from '../../utils'
import { Icon, type IconName } from './Icon'
import { rovingIndexForKey } from './roving'
import { tabButtonId, tabPanelId } from './tabIds'

export interface TabItem<T extends string = string> {
  id: T
  label: string
  icon?: IconName
}

export interface TabsProps<T extends string> {
  tabs: readonly TabItem<T>[]
  value: T
  onChange: (id: T) => void
  /** Accessible name for the tab list. */
  label: string
  /** Prefix for the generated tab/panel element ids (see `tabIds.ts`). */
  idPrefix?: string
  className?: string
}

/**
 * WAI-ARIA tab strip with icon + label tabs. Pairs with `tabPanelProps` from
 * `tabIds.ts` so each tab points at its panel via `aria-controls`.
 */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  idPrefix = 'tabs',
  className,
}: TabsProps<T>) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])
  const found = tabs.findIndex((tab) => tab.id === value)
  const activeIndex = found >= 0 ? found : 0

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = rovingIndexForKey({
      key: event.key,
      index,
      count: tabs.length,
      orientation: 'horizontal',
    })
    if (next === null) return
    event.preventDefault()
    const tab = tabs[next]
    if (!tab) return
    onChange(tab.id)
    buttonRefs.current[next]?.focus()
  }

  return (
    <div role="tablist" aria-label={label} className={cn('tabs', className)}>
      {tabs.map((tab, index) => {
        const selected = tab.id === value
        return (
          <button
            key={tab.id}
            ref={(node) => {
              buttonRefs.current[index] = node
            }}
            id={tabButtonId(idPrefix, tab.id)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={tabPanelId(idPrefix, tab.id)}
            tabIndex={index === activeIndex ? 0 : -1}
            className={cn('tabs__tab', selected && 'is-active')}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {tab.icon ? <Icon name={tab.icon} size={17} className="tabs__icon" /> : null}
            <span className="tabs__label">{tab.label}</span>
          </button>
        )
      })}
    </div>
  )
}
