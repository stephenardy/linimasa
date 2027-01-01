import { BASEMAPS, type Basemap } from '../../lib/mapStyle'
import styles from './BasemapSwitch.module.css'

const LABELS: Record<Basemap, string> = { plain: 'Plain', colourful: 'Colourful' }

interface Props {
  value: Basemap
  onChange: (basemap: Basemap) => void
}

export const BasemapSwitch = ({ value, onChange }: Props) => (
  <fieldset className={styles.group}>
    <legend>Map style</legend>
    <div className={styles.options}>
      {BASEMAPS.map((basemap) => (
        <label key={basemap}>
          <input
            type="radio"
            name="basemap"
            checked={value === basemap}
            onChange={() => onChange(basemap)}
          />
          {LABELS[basemap]}
        </label>
      ))}
    </div>
  </fieldset>
)
