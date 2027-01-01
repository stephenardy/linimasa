import { formatCount, formatKm } from '../../lib/format'
import type { Basemap } from '../../lib/mapStyle'
import type { DayGroup, Entry } from '../../lib/select'
import type { DayRange, Mode, Trip } from '../../lib/types'
import { Stat } from '../atoms/Stat'
import { BasemapSwitch } from '../molecules/BasemapSwitch'
import { FilePicker } from '../molecules/FilePicker'
import { ModeFilter } from '../molecules/ModeFilter'
import { TripSelect } from '../molecules/TripSelect'
import { DayList } from './DayList'
import styles from './Sidebar.module.css'

interface Props {
  meters: number
  placeCount: number
  days: DayGroup[]
  trips: Trip[]
  range: DayRange
  modes: ReadonlySet<Mode>
  basemap: Basemap
  selectedId: string | null
  onBasemapChange: (basemap: Basemap) => void
  onModesChange: (modes: ReadonlySet<Mode>) => void
  onTripSelect: (range: DayRange) => void
  onEntrySelect: (entry: Entry) => void
  onFile: (file: File) => void
}

export const Sidebar = (props: Props) => (
  <>
    <header className={styles.header}>
      <h1>Linimasa</h1>
      <FilePicker label="Open file" onFile={props.onFile} />
    </header>
    <div className={styles.filters}>
      <dl className={styles.stats}>
        <Stat value={formatKm(props.meters)} label="travelled" />
        <Stat value={formatCount(props.placeCount)} label={props.placeCount === 1 ? 'place' : 'places'} />
      </dl>
      <ModeFilter active={props.modes} onChange={props.onModesChange} />
      <BasemapSwitch value={props.basemap} onChange={props.onBasemapChange} />
      <TripSelect trips={props.trips} range={props.range} onSelect={props.onTripSelect} />
    </div>
    <DayList
      key={`${props.range.from}-${props.range.to}`}
      days={props.days}
      selectedId={props.selectedId}
      onSelect={props.onEntrySelect}
    />
  </>
)
