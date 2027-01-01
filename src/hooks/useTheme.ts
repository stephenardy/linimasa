import { useSyncExternalStore } from 'react'
import type { Theme } from '../lib/mapStyle'

const query = matchMedia('(prefers-color-scheme: dark)')

const subscribe = (notify: () => void) => {
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}

export const useTheme = (): Theme =>
  useSyncExternalStore(subscribe, () => (query.matches ? 'dark' : 'light'))
