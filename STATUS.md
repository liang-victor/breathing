# Status

A guided breathwork web app (Wim Hof, Buteyko and mixed sessions) with visual and audio cues, a floating PiP window, and offline install.

Updated: 2026-12-13 · State: working · Stage: trial
Done when: A real session runs from the phone-installed app, with every screen working.

## Where I left off
- Bar is the default indicator. Built-ins are now five Buteyko exercises plus Lengthening exhale and Wim Hof, each with a how-to on Home; Box and 4-7-8 are gone.
- Pushed (`2d31a04`) and deployed to https://liang-victor.github.io/breathing/; 38 tests pass.
- No full session has been sat through, so the new presets' pacing is untried. A browser with saved settings may still show the circle (Settings → Indicator).
- Never checked in a browser: History, import/export, and the Dark and High-contrast theme settings.

## Next
- [ ] Try (phone): Install the live site on the phone and run Many small breath holds, then Breathe slow 4-6.
- [ ] Check History, export and the themes while there.
- [ ] Adjust preset paces and hold lengths from how they feel (`src/presets/builtins.ts`).

## Recent
- 2026-12-13: Made the bar the default and replaced the generic presets with Buteyko ones.
- 2026-11-29: Built the app end to end from the spec and deployed to GitHub Pages.
