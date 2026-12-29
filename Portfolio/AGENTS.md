## Featured Games

Keep Lantern Leap first and Hazard Grid second. Both use the existing Featured
motif and overlay system. Keep the Work index independent. Lantern Leap is live at
https://khushalvardhanneeli.github.io/endless-runner/. Keep `data-sky-hop-ready`
on `#featured`. Play opens the same dialog as Play the grid. Only then does
the dialog create and focus the iframe with `?embed=1`. Escape or Close
removes the frame, stops play and audio, and returns focus to Play. Standalone
links open the live URL in a new tab with `rel="noopener noreferrer"`.

Use the game's `docs/PORTFOLIO.md` for Lantern Leap's description, tags and
palette. Keep the `sky` motif and `sky-*.webp` names. Refresh both previews
from the live title screen and gameplay at 480 × 270 when the game changes.

## Quality Budgets & Lessons Learned

Use three cold Lighthouse runs per preset. The December 2026 baseline scored 100 for Accessibility, Best Practices and SEO on mobile and desktop. Keep embedded game runtime requests at zero before Play. Report the origin, transfer bytes and each run when timing gates affect a release.

At 412 px, delaying the display font exposed a hero word changing lines. Capture the word positions as well as CLS. For navigation, capture all 4× CPU tasks over 50 ms across consecutive runs. The browser’s renderer trace and the page Long Tasks observer measure different intervals.

Record Firefox warnings alongside interactions even when the controls pass. Verify audio destruction and focus return, and test a loaded frame with no canvas. Consult `docs/IMPROVEMENT_LOG.md` before repeating either rejected experiment.
