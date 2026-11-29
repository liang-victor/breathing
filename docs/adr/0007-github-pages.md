# 7. Host on GitHub Pages, deployed by GitHub Actions

Date: 2026-11-29
Status: Accepted

## Decision
Static build deployed to GitHub Pages by a GitHub Actions workflow on every push to `main`.

## Consequences
- Free hosting with HTTPS (required for a PWA, Wake Lock, and Document PiP).
- Vite `base` must match the repo path unless a custom domain is used.
