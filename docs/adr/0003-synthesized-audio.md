# 3. Audio cues synthesized with Web Audio

Date: 2026-11-28
Status: Accepted

## Decision
All cue sounds are generated at runtime with the Web Audio API (oscillators + envelopes) rather than shipped as audio files. Cues are scheduled ahead on the AudioContext clock so they stay in sync with the visuals.

## Consequences
- No audio assets; pitch, timbre, and volume are parameters.
- Richer ambient beds (§4.2 of the spec) may later need samples — a separate decision.
- Mobile browsers require the AudioContext to be unlocked by a user gesture (the Start button).
