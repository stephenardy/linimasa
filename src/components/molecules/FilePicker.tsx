import { useRef } from 'react'
import { Upload } from 'lucide-react'
import { Button } from '../atoms/Button'

interface Props {
  label: string
  variant?: 'solid' | 'quiet'
  onFile: (file: File) => void
}

export function FilePicker({ label, variant, onFile }: Props) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button variant={variant} onClick={() => input.current?.click()}>
        <Upload size={16} aria-hidden />
        {label}
      </Button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) onFile(file)
        }}
      />
    </>
  )
}
