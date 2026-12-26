import { useEffect } from 'react'

/** Keep `document.title` in sync with the active route page. */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = title
  }, [title])
}
