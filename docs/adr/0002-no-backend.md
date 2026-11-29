# 2. No backend; presets stored locally with JSON export/import

Date: 2026-11-28
Status: Accepted

## Decision
No server and no accounts. Presets persist in browser storage. Moving presets between devices is done via JSON export/import.

## Consequences
- Zero hosting beyond static files.
- No automatic sync between phone and desktop.
- The preset JSON is a public format: version it from day one.
