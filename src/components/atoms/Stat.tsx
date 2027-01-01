import styles from './Stat.module.css'

export const Stat = ({ value, label }: { value: string; label: string }) => (
  <div className={styles.stat}>
    <dd>{value}</dd>
    <dt>{label}</dt>
  </div>
)
