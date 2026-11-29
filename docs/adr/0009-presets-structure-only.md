# 9. Presets hold structure only; presentation is app-wide

Date: 2026-11-29
Status: Accepted

## Decision
A Preset stores only session structure (Sections, Rounds, Steps, Ramping, Safety caps, Lead-in). Indicator style, cues, volume, countdown visibility, theme, text size and accessibility options are app-wide Settings.

## Consequences
- Simpler preset schema and editor; exported presets look right on any device's own settings.
- Per-preset overrides can be added later as optional fields without breaking v1 files.
