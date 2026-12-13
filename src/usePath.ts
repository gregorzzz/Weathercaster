import { useCallback, useEffect, useState } from 'react'

/** The current path, plus a way to change it that keeps the browser's back button working. */
export function usePath(): [string, (path: string) => void] {
  const [path, setPath] = useState(() => window.location.pathname)

  useEffect(() => {
    const update = () => setPath(window.location.pathname)
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])

  const go = useCallback((next: string) => {
    window.history.pushState(null, '', next)
    setPath(next)
    window.scrollTo(0, 0)
  }, [])

  return [path, go]
}
