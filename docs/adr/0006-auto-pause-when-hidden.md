# 6. Auto-pause when the page is hidden (except in PiP)

Date: 2026-11-29
Status: Accepted

## Context
Mobile browsers slow down or suspend timers and audio in hidden tabs and on locked screens. A session that silently carries on, or drifts, breaks the "predictable" principle.

## Decision
Timing is computed from the real clock (never by counting timer ticks). Screen Wake Lock is held during a session. When `document.visibilityState` becomes `hidden` and no PiP window is open, the session auto-pauses. While PiP is active, the session keeps running even though the main page is hidden.

## Consequences
- On a phone, locking the screen pauses; unlocking shows a paused session ready to resume.
- Audio cues during PiP depend on the browser allowing background audio, which needs verifying per platform.
