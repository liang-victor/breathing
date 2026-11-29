# 5. Phases can be fixed or open-ended

Date: 2026-11-29
Status: Accepted

## Context
Wim Hof retention holds and Buteyko control pauses last "until the urge to breathe", not a set time.

## Decision
Every Phase is either **fixed** (duration, counts down, may ramp) or **open-ended** (counts up; ends on user input or a Safety cap). The timing engine can't be a pure function of elapsed time alone; it's a function of elapsed time **plus a log of user events** (end-hold, pause, resume, restart round).

## Consequences
- Total session length can't be known in advance if it has open-ended phases.
- In video PiP (iOS) the user must return to the app to end an open-ended hold, unless the Safety cap ends it.
