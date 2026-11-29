interface Props {
  onAccept: () => void
  onCancel: () => void
}

export function SafetyNotice({ onAccept, onCancel }: Props) {
  return (
    <div className="notice" role="dialog" aria-modal="true" aria-labelledby="safety-title">
      <div className="notice-card">
        <h2 id="safety-title">Before you start</h2>
        <p>
          Fast breathing followed by breath holds can make you light-headed or faint. Never practise it in or near
          water, while driving, or standing up. Sit or lie down somewhere safe, and stop if you feel unwell.
        </p>
        <div className="notice-actions">
          <button onClick={onCancel}>Cancel</button>
          <button className="primary" onClick={onAccept} autoFocus>
            I understand
          </button>
        </div>
      </div>
    </div>
  )
}
