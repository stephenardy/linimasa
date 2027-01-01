import { useState } from 'react'
import { FilePicker } from '../molecules/FilePicker'
import styles from './WelcomePanel.module.css'

interface Props {
  loading: boolean
  error?: string
  onFile: (file: File) => void
}

export function WelcomePanel({ loading, error, onFile }: Props) {
  const [over, setOver] = useState(false)
  return (
    <main
      className={styles.panel}
      data-over={over || undefined}
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setOver(false)
        const file = event.dataTransfer.files[0]
        if (file) onFile(file)
      }}
    >
      <div className={styles.content}>
        <h1>Linimasa</h1>
        {loading ? (
          <p role="status">Reading your timeline…</p>
        ) : (
          <>
            <p>See where you have been, on a map, for any dates you choose.</p>
            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}
            <FilePicker label="Open timeline file" variant="solid" onFile={onFile} />
            <p className={styles.note}>
              Use the JSON file exported from Google Maps Timeline, or drop it here. It is read in
              this browser and never uploaded.
            </p>
          </>
        )}
      </div>
    </main>
  )
}
