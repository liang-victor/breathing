import { useRef, useState } from 'react'

interface Props {
  onExport: () => void
  /** Returns a message describing what happened. */
  onImport: (text: string) => string
}

/** Export / import buttons for presets and history. */
export function DataTransfer({ onExport, onImport }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)
  return (
    <fieldset className="sound-settings">
      <legend>Your data</legend>
      <p className="data-note">Presets and history live in this browser. Export them to keep a copy or move them to another device.</p>
      <div className="settings-row">
        <button onClick={onExport}>Export…</button>
        <button onClick={() => fileInput.current?.click()}>Import…</button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = '' // allow picking the same file again
            if (!file) return
            setMessage(onImport(await file.text()))
          }}
        />
      </div>
      {message && (
        <p className="data-message" role="status">
          {message}
        </p>
      )}
    </fieldset>
  )
}
