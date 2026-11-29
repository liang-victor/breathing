# 4. React + TypeScript + Vite, framework-free timing engine

Date: 2026-11-28
Status: Accepted

## Decision
Start fresh (the old README is from an abandoned attempt) with React + TypeScript + Vite + Vitest. The timing engine is a pure TypeScript module with no React dependency: given a Session config and elapsed time, it returns the current Round, Step, Phase, and progress.

## Consequences
- The engine can be unit-tested deterministically.
- The DOM view, canvas (video-PiP) view, and audio scheduler all consume the same engine output.
