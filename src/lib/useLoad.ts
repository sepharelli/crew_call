import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from './format'

type State<T> = { loading: boolean; data: T | null; error: string | null }

// load has to keep the same identity between renders or this refetches every time.
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ loading: true, data: null, error: null })
  const latest = useRef(0)

  const reload = useCallback(() => {
    const call = ++latest.current
    return load().then(
      (data) => {
        if (call === latest.current) setState({ loading: false, data, error: null })
      },
      (error) => {
        if (call !== latest.current) return
        setState((prev) => ({ loading: false, data: prev.data, error: errorMessage(error) }))
      },
    )
  }, [load])

  useEffect(() => {
    reload()

    // phones keep the tab around for days, so refresh when someone comes back to it
    const onVisible = () => {
      if (document.visibilityState === 'visible') reload()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [reload])

  return { ...state, reload }
}
