# Breathing — Domain Context

A guided breathwork tool with clear visual and audio cues, usable while working at a computer or on a phone. It replaces a set of YouTube breathing videos that covered Wim Hof–style retention breathing, Buteyko-style slow/reduced breathing, and mixes of both — so the model must be versatile enough for all three.

## Glossary

- **Session** — one run of guided breathing from start to finish. An ordered list of one or more Sections.
- **Section** — a Round recipe (list of Steps) run for N Rounds, with its own Ramping. Lets one Session mix styles (e.g. Buteyko then Wim Hof). The editor hides Sections when there's only one.
- **Round** — one run through a Section's Steps. Rounds within a Section differ only via Ramping.
- **Step** — one entry in a Round. Either a single Phase, or a Cycle repeated N times.
- **Cycle** — a short ordered list of Phases repeated as a unit (e.g. 30 × [inhale 1.5 s, exhale 1.5 s]). Cycles do not nest.
- **Phase** — the atomic unit of timing. Kinds:
  - **Inhale**
  - **Exhale**
  - **Hold (full)** — breath held after an inhale
  - **Hold (empty)** — breath held after an exhale
- **Fixed phase** — has a set duration; shows a Countdown.
- **Open-ended phase** — no set duration; shows a count-up **Stopwatch** and ends when the user taps/presses a key, or at its **Safety cap**. Used for Wim Hof retention holds and Buteyko control pauses.
- **Ramping** — per fixed Phase: add X seconds (may be negative) each Round, with an optional max (or min). Open-ended phases don't ramp.
- **Lead-in** — a "get ready" countdown before the first Round (default 3 s, can be turned off). Its Start tap also unlocks audio.
- **Pause** — freezes the Session mid-Phase; resume continues exactly where it stopped.
- **Restart round** — jumps to the start of the current Round, keeping that Round's ramped durations.
- **Indicator** — the main visual. v1 styles: **Bar** (default; fills on inhale, empties on exhale) and **Circle** (expands/shrinks).
- **Preset** — a named, saved Session *structure* only (Sections, Rounds, Steps, Ramping, Safety caps, Lead-in). Everything else is an app-wide **Setting**. **Built-in presets** (Control pause check, Many small breath holds, Breathe slow 4-6, Breathe light, Unblock your nose, Lengthening exhale, Wim Hof) are read-only, each with a short how-to on Home; duplicate to edit.
- **Safety cap** — max length of an Open-ended phase (default 3 min, set per phase). Reaching it plays a soft chime and the Session moves on.
- **Hold log** — the recorded length of every Open-ended phase, kept on the device, shown in the post-session **Summary** and a simple **History**; included in JSON export.
- **Breath counter** — replaces the Countdown during fast Cycles (many repeats of short <~3 s phases): "17 / 30".
- **Cue** — a short synthesized sound at a phase transition: rising tone (inhale), falling tone (exhale), low bell (hold start), double chime (hold end). Each can be turned off on its own. Optional soft once-per-second **Tick** during holds.
- **Countdown** — large remaining-time numbers shown during a Phase (typically long holds); can be hidden.
- **Compact mode** — a small in-page layout of the indicator, for a narrow browser window.
- **PiP mode** — the Indicator in a floating always-on-top window, showing phase label, Indicator, Countdown/Stopwatch and round counter (e.g. "2/4").
  - **Document PiP** (Chromium): also pause/resume and end-hold buttons.
  - **Video PiP** (Safari/iOS/Firefox): canvas→video; the native play/pause pauses the Session; nothing else is interactive.

- **Setting** — app-wide, not per Preset: Indicator style, Cues and volume, Countdown visibility, theme (Light / Dark / High-contrast, defaulting to the OS), text size (S/M/L/XL), accessibility overrides.
- **Ended early** — a Session the user ended before it finished. Its completed Hold log entries are still saved.

## Screens
- **Home** — preset list, Start, edit/duplicate, import/export.
- **Session** — full-screen Indicator, phase label, number, round counter. Controls (pause, restart round, end, compact/PiP) fade out after a few seconds; come back on tap or mouse move.
- **Summary** — hold times, Done.
- **Editor** — one scrolling form: Sections → Steps → Phases (kind, fixed/open-ended, duration or Safety cap, ramp). Reorder with up/down buttons. Live total ("≈ 14 min", or "≥ 9 min + holds").
- **Settings**, **History** — secondary.

## Keyboard
- Space: end Open-ended phase; otherwise pause/resume.
- R: restart round. Esc: end session (confirm). P: toggle PiP.

## Behaviour rules
- Timing runs off the real clock, so it never drifts.
- Screen Wake Lock is held during a Session.
- If the page becomes hidden (tab switched, phone locked) the Session **auto-pauses**, unless PiP mode is active.
- End an Open-ended phase: tap the main area or press Space.
- Before the first breath-retention preset is run, a one-time **Safety notice**: never in water or while driving; sit or lie down.

## Accessibility rules
- Follow OS `prefers-reduced-motion`, `prefers-contrast` and colour scheme by default; in-app overrides available.
- Phase is never conveyed by colour alone: always a text label plus Indicator movement. Palette is colour-blind safe.
- Reduced motion: the Indicator steps once per second instead of animating smoothly.

## Decisions

See `docs/adr/`.
