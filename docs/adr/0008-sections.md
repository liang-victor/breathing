# 8. Sessions are made of Sections

Date: 2026-11-29
Status: Accepted

## Context
The original videos mixed styles in one sitting (e.g. Buteyko breathing then Wim Hof rounds). A single round recipe repeated N times can't express that.

## Decision
Session = ordered list of Sections. Section = { steps, rounds, ramping }. A simple preset is one Section; the editor hides the Section level until a second is added.

## Consequences
- The engine walks Section → Round → Step → (Cycle repeat) → Phase.
- Preset JSON v1 includes `sections` from the start, so no migration is needed later.
