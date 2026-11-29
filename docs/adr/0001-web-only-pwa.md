# 1. Web-only PWA for v1; desktop overlay deferred

Date: 2026-11-28
Status: Accepted

## Context
The spec weighs browser PiP (video only) against an installable desktop overlay. The **Document Picture-in-Picture API** (Chrome/Edge 116+) changes that trade-off: it opens a real always-on-top window that can host arbitrary HTML, including buttons. Firefox and Safari support only video PiP.

## Decision
v1 is a web app, installable as a PWA (offline support, Screen Wake Lock during sessions).
- Chromium: Document PiP with live HTML.
- Safari/iOS/Firefox: the indicator is drawn to a canvas and streamed via `captureStream()` into a `<video>` for native video PiP.
- Everywhere: an in-page Compact mode.

No desktop companion app (Electron/Tauri) for now.

## Consequences
- Covers most "overlay while working" needs without installation.
- The indicator needs a canvas renderer as well as the DOM one (for video PiP).
- If Document PiP proves insufficient, revisit a Tauri overlay.

## Implementation notes (2026-11-29)
- Firefox has no script-triggered PiP API at all (only its own video overlay toggle), so the Float button is hidden there; Compact mode is the fallback.
- While PiP is open the page is usually hidden, so animation frames stop and timers are throttled. A dedicated worker ticks the clock (and redraws the video-PiP canvas) every 50 ms instead; Document PiP also uses the PiP window's own animation frames.
- The session does not auto-pause while PiP is open (see ADR 6).
