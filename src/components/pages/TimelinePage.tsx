import { useDeferredValue, useMemo, useState } from 'react'
import { useBasemap } from '../../hooks/useBasemap'
import { usePlayback } from '../../hooks/usePlayback'
import { useTimeline } from '../../hooks/useTimeline'
import { MODES } from '../../lib/modes'
import { groupDays, groupPlaces, monthlyActivity, selectMoves, selectVisits, type Entry } from '../../lib/select'
import type { DayRange, Mode, Timeline } from '../../lib/types'
import { RangeBar } from '../organisms/RangeBar'
import { Sidebar } from '../organisms/Sidebar'
import { TimelineMap } from '../organisms/TimelineMap'
import { WelcomePanel } from '../organisms/WelcomePanel'
import { ExplorerLayout } from '../templates/ExplorerLayout'

export function TimelinePage() {
  const { state, load } = useTimeline()
  if (state.status !== 'ready') {
    return (
      <WelcomePanel
        loading={state.status === 'loading'}
        error={state.status === 'empty' ? state.error : undefined}
        onFile={load}
      />
    )
  }
  return <Explorer timeline={state.timeline} onFile={load} />
}

function Explorer({ timeline, onFile }: { timeline: Timeline; onFile: (file: File) => void }) {
  const bounds = useMemo(() => ({ from: timeline.firstDay, to: timeline.lastDay }), [timeline])
  const bins = useMemo(() => monthlyActivity(timeline), [timeline])

  // Range and fitKey live together so the map re-frames with the data it belongs to.
  const [view, setView] = useState<{ range: DayRange; fitKey: number }>(() => ({
    range: { from: Math.max(bounds.from, bounds.to - 29), to: bounds.to },
    fitKey: 0,
  }))
  const [modes, setModes] = useState<ReadonlySet<Mode>>(() => new Set(MODES))
  const [basemap, setBasemap] = useBasemap()
  const [selected, setSelected] = useState<Entry | null>(null)

  const setRange = (range: DayRange) => {
    setSelected(null)
    setView((current) => ({ ...current, range }))
  }
  const refit = () => setView((current) => ({ ...current, fitKey: current.fitKey + 1 }))

  // The slider stays responsive while the map and list catch up.
  const { range, fitKey } = useDeferredValue(view)
  const visits = useMemo(() => selectVisits(timeline, range), [timeline, range])
  const moves = useMemo(() => selectMoves(timeline, range, modes), [timeline, range, modes])
  const places = useMemo(() => groupPlaces(visits), [visits])
  const playback = usePlayback(moves)
  const days = useMemo(() => groupDays([...visits, ...moves], range), [visits, moves, range])
  const meters = useMemo(() => moves.reduce((sum, move) => sum + move.meters, 0), [moves])

  return (
    <ExplorerLayout
      map={
        <TimelineMap
          basemap={basemap}
          visits={visits}
          places={places}
          moves={moves}
          playback={playback}
          selected={selected}
          fitKey={fitKey}
          onOverview={refit}
        />
      }
      range={
        <RangeBar
          bounds={bounds}
          range={view.range}
          bins={bins}
          onChange={setRange}
          onCommit={refit}
          playback={playback}
          onPlay={() => setSelected(null)}
        />
      }
      sidebar={
        <Sidebar
          meters={meters}
          placeCount={places.length}
          days={days}
          trips={timeline.trips}
          range={range}
          modes={modes}
          selectedId={selected?.id ?? null}
          basemap={basemap}
          onBasemapChange={setBasemap}
          onModesChange={setModes}
          onTripSelect={(next) => {
            setRange(next)
            refit()
          }}
          onEntrySelect={setSelected}
          onFile={onFile}
        />
      }
    />
  )
}
