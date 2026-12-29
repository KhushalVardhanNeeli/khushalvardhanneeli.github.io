## Featured Games

Name history: Sky Hop, Lantern Leap, Bug Hop.

Keep Bug Hop first and Hazard Grid second. Both use the existing Featured
motif and overlay system. Keep the Work index independent. Bug Hop is live at
https://khushalvardhanneeli.github.io/bug-hop/. Keep `data-sky-hop-ready`
on `#featured`. Play opens the same dialog as Play the grid. Only then does
the dialog create and focus the iframe with `?embed=1`. Escape or Close
removes the frame, stops play and audio, and returns focus to Play. Standalone
links open the live URL in a new tab with `rel="noopener noreferrer"`.

Use the game's `docs/PORTFOLIO.md` for Bug Hop's description, tags and
palette. Keep the `sky` motif and `sky-*.webp` names. Refresh both previews
from the live title screen at 480 × 270 when the game changes.

## Quality Budgets & Lessons Learned

Use three cold Lighthouse runs per preset. The December 2026 baseline scored 100 for Accessibility, Best Practices and SEO on mobile and desktop. Keep embedded game runtime requests at zero before Play. Report the origin, transfer bytes and each run when timing gates affect a release.

At 412 px, delaying the display font exposed a hero word changing lines. Capture the word positions as well as CLS. For navigation, capture all 4× CPU tasks over 50 ms across consecutive runs. The browser’s renderer trace and the page Long Tasks observer measure different intervals.

Record Firefox warnings alongside interactions even when the controls pass. Verify audio destruction and focus return, and test a loaded frame with no canvas. Consult `docs/IMPROVEMENT_LOG.md` before repeating either rejected experiment.

## 17. Quality budgets and lessons learned

- On 29 December 2026 the delayed-font test recorded zero CLS at 390 and 412 px with the adjusted bold fallback. Check word positions before and after font load. The clock can still shift separately.
- Test both empty documents and aborted game requests. Firefox and WebKit left an aborted frame without a load event. The 15-second fallback recovered focus in both. Also test Close before load.
- Compare Firefox warnings by message and source against the baseline in docs/IMPROVEMENT_LOG.md. Existing game layout and page scroll-linked warnings do not block release. Investigate new messages.
- Never delete or change `public/google6a53d77f672d0316.html` because Google uses it to keep the site verified.
