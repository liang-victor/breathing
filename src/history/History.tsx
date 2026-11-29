import { formatClock } from '../app/display'
import type { HistoryEntry } from './store'

interface Props {
  entries: HistoryEntry[]
  onRemove: (id: string) => void
  onBack: () => void
}

const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

/** Past sessions, newest first, grouped by day. */
export function History({ entries, onRemove, onBack }: Props) {
  const newestFirst = [...entries].reverse()
  const days = new Map<string, HistoryEntry[]>()
  for (const e of newestFirst) {
    const day = dayFormat.format(e.startedAt)
    days.set(day, [...(days.get(day) ?? []), e])
  }

  return (
    <main className="history">
      <header className="editor-header">
        <button onClick={onBack}>Back</button>
        <h1>History</h1>
        <span />
      </header>
      {entries.length === 0 && <p className="empty">Sessions you finish (or end early) will show up here.</p>}
      {[...days].map(([day, list]) => (
        <section key={day}>
          <h2 className="history-day">{day}</h2>
          <ul className="history-list">
            {list.map((e) => (
              <li key={e.id} className="history-entry">
                <div className="history-main">
                  <div>
                    <span className="name">{e.presetName}</span>
                    <span className="history-meta">
                      {' '}
                      · {timeFormat.format(e.startedAt)} · {formatClock(e.endedAt - e.startedAt)}
                      {e.endedEarly && ' · ended early'}
                    </span>
                  </div>
                  {e.holds.length > 0 && (
                    <div className="history-holds">
                      {e.holds.map((h, i) => (
                        <span key={i} title={h.endedBy === 'safetyCap' ? 'Reached the safety limit' : undefined}>
                          {formatClock(h.ms)}
                          {h.endedBy === 'safetyCap' && '*'}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  aria-label={`Remove ${e.presetName} at ${timeFormat.format(e.startedAt)}`}
                  onClick={() => window.confirm('Remove this session from history?') && onRemove(e.id)}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {entries.some((e) => e.holds.some((h) => h.endedBy === 'safetyCap')) && (
        <p className="empty footnote">* reached the safety limit</p>
      )}
    </main>
  )
}
