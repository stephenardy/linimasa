import type { ReactNode } from 'react'
import styles from './ExplorerLayout.module.css'

interface Props {
  sidebar: ReactNode
  map: ReactNode
  range: ReactNode
}

export const ExplorerLayout = ({ sidebar, map, range }: Props) => (
  <div className={styles.layout}>
    <main className={styles.map}>{map}</main>
    <div className={styles.range}>{range}</div>
    <aside className={styles.sidebar}>{sidebar}</aside>
  </div>
)
