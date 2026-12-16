## Windows desktop mouse and startup

- [x] Reproduce the cursor and hidden-navigation issues at Windows display scales of 100% and 150% in headed Chrome.
- [x] Use one desktop arrow across the page, and keep text and scrollbar-thumb cursors for their controls.
- [x] Restore hidden navigation on mouse movement within 24 CSS px of the top edge.
- [x] Split the HTTP runtime and stage startup layout. Keep the static and file-preview routes working.
- [x] Pass local color, motion, link, and full browser checks.
- [x] Deploy, repeat the headed Windows tests, and record live task peaks at normal and throttled CPU speeds.

[Pages run #24](https://github.com/KhushalVardhanNeeli/khushalvardhanneeli.github.io/actions/runs/49710493919) passed. The live color, motion, links, and phone gates passed. At normal CPU speed, the longest live tasks were 22.99 ms at 100%, 27.95 ms at 150%, and 22.15 ms on the phone profile. The 4× cold-start stress limit remains open. See the [final check](../screenshots/final-check/FINAL-CHECK.md) for both sets of measurements.

## Navigation marker, clean address, and desktop cursor

- [x] Step 1. Remove the markers beside the nav links and wordmark on desktop and phone. Verify that aria-current still follows the section.
- [x] Step 2. Verify that navigation, the wordmark, scrollbar markers, project chips, and the skip link preserve the address. Verify focus, the legacy #projects link, and browser Back.
- [x] Step 3. Verify the desktop cursor across all six sections in both themes, including links, buttons, text, scrollbar drag, and the game. Verify that touch retains its normal behavior.
- [x] Step 4. Confirm that the design changes are confined to the requested marker and cursor plus the approved Hero contrast adjustment. Verify that test changes cover these behaviors.
- [x] Step 5. Pass local color, motion, link, and phone checks, publish by fast-forward, and repeat the checks on the live site.

On the cream Hero, light-theme navigation hover and focus use #CB3E00 (4.51:1). On the solid white header they use #D74100 (4.52:1). The browser gate passed seven viewport sizes in both themes.

[Pages run #22](https://github.com/KhushalVardhanNeeli/khushalvardhanneeli.github.io/actions/runs/49595377849) published the changes. Color, motion, links, and the phone targets passed on the live URL. The local [final check](../screenshots/final-check/FINAL-CHECK.md) includes the measurements and screenshots.

# Phone profile

- [x] Measure the published baseline with three Lighthouse runs per form factor and collect 390 × 844 cold-network scroll and idle traces.
- [x] Stop continuous phone work and verify the settled dots, canvases and Featured motifs.
- [x] Wrap Work filters, use one Featured image, place the clock and motion controls in Contact, and add the keyboard skip link.
- [x] Measure the split phone delivery and compare the desktop and tablet layouts.
- [x] Pass the local color, motion, link, browser and Slow 4G gates.

The before-and-after measurements, traces and screenshot comparison are recorded in the local final check. Chrome touch emulation covers the phone profile for this release.

# Published portfolio update

- [x] Step 0 - Confirm the color and motion baseline on published main.
- [x] Step 1 - Remove the credit bar and verify Contact clearance.
- [x] Step 2 - Verify new-tab behavior and accessible names for every external link.
- [x] Step 3 - Verify the IGCAR date and unchanged résumé.
- [x] Step 4 - Implement and verify route navigation in both themes and with all input modes.
- [x] Step 5 - Verify static Featured and Work content, overlay, metadata, heading and Actions.
- [x] Step 6 - Run the local release gate, publish by fast-forward, and verify Pages and the live site.

[Pages run #18](https://github.com/KhushalVardhanNeeli/khushalvardhanneeli.github.io/actions/runs/49117278234) published c570a50. The local browser gate and live color, motion and link checks passed. Mobile Lighthouse scored 100 in both themes. The updated arrival check also passed against the deployed site at both sizes in both themes.

The cold-start 50 ms target at 4× CPU remains open. Navigation and gameplay stayed within the 50 ms target. The required light hover orange measures 4.11:1 over the cream Hero and 4.52:1 over the white header.

# Pattern and motion restoration

- [x] Step 1. Implement the motion verifier and run the baseline in both themes at 390×844 and 1440×900.
- [x] Step 2. Compare historical builds and screenshots, and bisect the regression.
- [x] Step 3. Restore About, Featured and Contact motion over the flat backdrop.
- [x] Step 4. Pass the motion and color checks, including entrance input modes, three times in succession.
- [x] Step 5. Pass the quality gate, theme and text checks, Lighthouse and 4× CPU check.
- [x] Step 6. Publish by fast-forward, check Pages, verify live motion and color, and provide captures.

Motion release c197758 passed both verifiers on the public site. Pages and the non-blocking artifact check completed successfully. [Pages run](https://github.com/KhushalVardhanNeeli/khushalvardhanneeli.github.io/actions/runs/48672450820) · [Color and motion artifacts](https://github.com/KhushalVardhanNeeli/khushalvardhanneeli.github.io/actions/runs/48672543671)

# Section color transitions

- [x] Reproduce the bands with a five-by-thirty pixel grid in both directions, themes and viewport sizes.
- [x] Verify the historical regression with a pixel bisect.
- [x] Replace spatial blending with a single flat backdrop.
- [x] Pass the full color matrix three consecutive times.
- [x] Verify wheel, touch, keyboard, navigation, scrollbar, reversal, resize, theme, history and anchors.
- [x] Pass existing quality, theme, Lighthouse and throttled-scroll checks.
- [x] Publish by fast-forward and rerun the pixel check on Pages.

# Pages, responsive images, and portfolio quality

- [x] Read the original Pages failures for runs #2, #5, and #6 and build the affected commit from a clean clone with the CI toolchain.
- [x] Confirm the hardened workflow and final release build from a fresh clone.
- [x] Verify the tighter Experience layout, approved About copy, new portrait, and credit bar.
- [x] Inventory the original images and measure the previous release on mobile Lighthouse.
- [x] Validate responsive images, Slow 4G, closed overlays and Lighthouse.
- [ ] Keep each task under 50 ms during the separate 4x CPU stress test. Final peaks were 162 ms light and 104 ms dark.
- [x] Pass browser checks and the adapted verifier at seven sizes in both themes.
- [x] Fast-forward main to 6171649, confirm Pages run #11 is green, and verify the live release.
- [x] Document historical evidence and create a verified local bundle, backup branch and backup tag in the release clone.
- [x] Rebuild the 35 approved stages after confirmation, verify both dates and the identical tree, publish e04e595 with lease, and verify the unchanged live site after Pages run 48538945444. See [Release review](../screenshots/final-check/RELEASE-REVIEW.md).

# Scroll contrast and branch cleanup

- [x] Reproduce and fix disappearing text during scroll transitions in both themes.
- [x] Verify the scroll fix, scrollbar contrast, layout, theme switch, game, and mobile Lighthouse. See [Scroll verification](../screenshots/scroll-legibility/FINAL-CHECK.md).
- [x] Publish the new work to B at dec65d4, confirm public main still points to e663387, and remove the extra public branch while retaining its backup tag.
- [x] Recheck the dated evidence from December 2 and preserve the existing dates.

# About copy and credit bar

- [x] Step 1 - Verify the current AGENTS.md About copy, expansion, and Education. Revised opener committed in 4b1a40e.
- [x] Step 2 - Verify the credit bar and fixed-label clearance.
- [x] Credit bar palette revision - Match Contact in both themes on B at c99f74e. The build and all 14 browser checks passed.
- [x] Step 3 - Pass the current local quality gate at 4b1a40e. Cold mobile Lighthouse scored 89 in both themes. See [Final check](../screenshots/final-check/FINAL-CHECK.md).
- [x] Step 3 - Publish 4b1a40e by fast-forward and verify GitHub Pages run 48439380558.
- [x] Step 4 - Inventory dated evidence, propose history, and back up original history.
- [x] Step 4 - Rebuild the approved history after confirmation, verify the identical file tree, force-push with lease, and verify GitHub Pages run 48439832326. See [Release review](../screenshots/final-check/RELEASE-REVIEW.md).

# Portfolio small restructure

- [x] Step 1 - Verify the three internships, route, hover bar, Bluestock chip and desktop sizing
- [x] Step 2 - Verify About Education copy, alignment, expansion, mobile stacking and desktop fit
- [x] Step 3 - Pass browser, color, theme and Lighthouse checks, scan dist and capture comparisons
- [x] Step 4 - Commit with the real date, push to main and verify Pages

Commit c077e6e is live via the Pages workflow repaired in 3eda44d. [The restructure check](../screenshots/restructure/FINAL-CHECK.md) records the comparison screenshots and deployment checks.

# Portfolio final polish

- [x] Step 1 - Verify five Experience entries, approved copy, Bluestock chip, route line and desktop fit
- [x] Step 2 - Verify the shared animated Work filter bar and normal-flow alignment
- [x] Step 3 - Verify 10px phone labels and control clearance in Experience and Work
- [x] Step 4 - Run the browser, color, theme and Lighthouse gates, scan dist, and show before and after
- [x] Step 5 - Commit with the real date, deploy to main and verify the live site

Commit 81cbffb is live. [The final polish report](../screenshots/final-polish/FINAL-POLISH.md) records the 16 comparison screenshots and release checks.

# Portfolio final goal

- [x] Step 1 - Text contrast and circular theme reveal
- [x] Step 2 - Work filter alignment
- [x] Step 3 - Five approved Experience rows and copy audit
- [x] Step 4 - Full-site evaluation and SEO
- [x] Step 5 - Audit candidate files, back up history and prepare the local review branch
- [x] Step 6 - Final check report and screenshots

## Published release

Commit 447f3c3 is live at https://khushalvardhanneeli.github.io/. The five-row Experience section fits at 1440x900. The final report includes the 14 browser configurations, deployment checks, Lighthouse and screenshots. See the [final check](../screenshots/final-check/FINAL-CHECK.md).

# Portfolio fifth stage

- [x] Step 1 — Reproduce and verify the filter, preview, selection and dot regressions in both themes.
- [x] Step 2 — Add Experience, rename Projects, trim the timeline and sample five boundaries.
- [x] Step 3 — Rebuild the Projects filter and rows and repeat regression checks.
- [x] Step 4 — Deploy with GitHub Actions and verify the live Pages site.

## Fifth-stage verification

The final combined verify_portfolio.py run exited 0 at 390�844, 844�390 and 1440�900, in both themes. Maximum measured warm game open at 4� CPU was 85.8 ms, with zero long play tasks. All five color boundaries and their reversals passed. See the [50 ms sampling report](../screenshots/fifth-stage/COLOR-SAMPLING.md).

Chrome measured a 156.2 px filter drift, selected row text after switching views, and persistent energized dot pixels on pointer exit in both original themes. Hover alone already produced a 125 � 82 px preview. Row activation could open the dialog. The final index keeps the thumbnail inline, links rows to their repositories, and reserves the game overlay for the Featured action. Rechecks recorded zero filter drift, empty selection, and restoration of the original dot pixels.

The [color measurements](../screenshots/fifth-stage/color-sampling.json) cover 30 sequences across five boundaries. The six section captures and chip jumps are in [fifth-stage screenshots](../screenshots/fifth-stage/). All seven rows matched the current instruction file. Both titles and intro lines were approved in chat.

The workflow is in .github/workflows/pages.yml. The requested destination is the public KhushalVardhanNeeli/portfolio repository. The public main branch deployed in 29 seconds in [Actions run 48101395258](https://github.com/KhushalVardhanNeeli/portfolio/actions/runs/48101395258). The [live page](https://khushalvardhanneeli.github.io/portfolio/), game bundle, social image and r�sum� returned HTTP 200. The live HTML contains the absolute social image URL.

# Portfolio final stage

- [x] Step 1 — Remove teammate names and verify the production build and source.
- [x] Step 2 — Restore the color morph and verify both directions, both themes, fast scrolling, and label positioning.
- [x] Step 3 — Add the seven Timeline rows and verify project chip interactions.
- [x] Step 4 — Audit, fix, verify, and prepare the production build for publishing.

## Verification complete

Steps 1, 2, and 3 passed. Step 1 built production and scanned source, assets, tools
and dist. Step 2 passed all 24 Chrome sequences at 50 ms intervals with local
contrast backings approved by the user. See
[sampling data](../screenshots/final-stage/color-sampling.json).

Step 3 compared every Timeline row with AGENTS.md and verified all three chip
jumps at 390×844, 844×390, and 1440×900 in both themes. The audit, screenshots,
Lighthouse reports, marker contrast, and link results are in
[final-stage screenshots](../screenshots/final-stage/). LinkedIn redirected
to its sign-in wall. Its indexed regional profile confirms the name and slug.


Step 4 passed the production build, verify_portfolio.py, and the additional
844×390 browser interaction checks in both themes. Final game verification at
4× CPU throttling recorded a maximum warm open of 84.0 ms and no play tasks
over 50 ms. Final morph verification recorded a maximum 5.60 percentage-point
lightness step, minimum contrast 4.55:1, zero section text color flips, and
zero label drift. The mobile Lighthouse scores were 60, 100, and 100.
The phone number ending 6225 appears on page 1 of the unchanged résumé PDF.
