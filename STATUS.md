# Status

A guided breathwork web app (Wim Hof, Buteyko and mixed sessions) with visual and audio cues, a floating PiP window, and offline install.

Updated: 2026-12-28 · State: working · Stage: trial
Done when: A real session runs from the phone-installed app, with every screen working.

## Where I left off
- Bar is the default indicator. Built-ins are now five Buteyko exercises plus Lengthening exhale and Wim Hof, each with a how-to on Home; Box and 4-7-8 are gone.
- Pushed (`2d31a04`) and deployed to https://liang-victor.github.io/breathing/; 38 tests pass.
- The live site is installed on the phone, and Many small breath holds and Breathe slow 4-6 worked there (recorded 2026-12-27, no notes on the pacing). The other presets aren't recorded as tried. A browser with saved settings may still show the circle (Settings → Indicator).
- What's left of the finish line is "every screen working". Never checked: History, import/export, and the Dark and High-contrast theme settings.

## Next
- [ ] Try (phone): In the installed app, check History, import/export, and the Dark and High-contrast themes.
- [ ] Adjust preset paces and hold lengths from how they feel (`src/presets/builtins.ts`).

## Recent
- 2026-12-27: Installed the app on the phone and ran Many small breath holds, then Breathe slow 4-6: worked.
- 2026-12-13: Made the bar the default and replaced the generic presets with Buteyko ones.
- 2026-11-29: Built the app end to end from the spec and deployed to GitHub Pages.
