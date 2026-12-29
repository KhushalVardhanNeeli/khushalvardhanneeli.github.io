# AGENTS.md - Khushal's portfolio

This file is the standing brief for every Codex session on this project.
Read it fully before you touch anything. Where a task prompt conflicts with
the "Locked" section, stop and ask instead of guessing.

Owner: Khushal Vardhan Neeli, final-year student at BITS Pilani (Hyderabad).
The site is a personal portfolio. It must feel confident, playful and
precise, never generic, never templated.

---

## 1. Scope and files

- Work only in `Desktop\Web\Portfolio`.
- Ignore these completely, they are old attempts and must not be read from,
  copied from or edited:
  - `Desktop\Web\Fieldwork`
  - `Directions`
  - `Portrait Preview`
  - `Documents\ChatGPT\Website Build`
- `Background`, `Documents` and `Photos` in `Desktop\Web` hold source
  material. Use them only when a task names them. Never move or rename them.
- The live site is https://khushalvardhanneeli.github.io, served from a public
  repo of the same name through GitHub Pages.
- The game Bug Hop lives in its own repo, `bug-hop`, served at
  https://khushalvardhanneeli.github.io/bug-hop/. It has its own AGENTS.md. A
  portfolio task must never edit that repo. If the game has a problem, describe
  it in the report and stop.
- Name history of the game: Sky Hop, then Lantern Leap, now Bug Hop (final).
  The old repo name was `endless-runner`.
- Hosting is static. No server code, no database, no API keys in the
  front end, no build step that needs a server.
- Keep to the stack that already exists in the Portfolio folder. Do not
  migrate frameworks, rename files or restructure folders unless asked.
- Add no dependency, library, plugin or web font without a clear need.
  If you add one, say what it is, why, and what it costs in kilobytes.
- Never commit secrets. A Nano Banana Pro key exists locally for image
  generation. It must never appear in a file inside the Portfolio folder.

### Files that must never be deleted or changed
- `google6a53d77f672d0316.html` in the site root. Google Search Console uses it
  to keep the site verified. Never edit, rename, move or delete it, and never
  block it in a cleanup script, test, sitemap or robots rule.
- Never delete or change `public/google6a53d77f672d0316.html` because Google uses it to keep the site verified.
- `robots.txt` and `sitemap.xml` in the site root. Edit them only for a search
  task (section 18).
- `endless-runner/index.html`, the redirect page that keeps old game links alive
  by sending visitors to `/bug-hop/`. Leave it in place.

---

## 2. Working agreement

### Pace
- One goal at a time. Do not "helpfully" start the next stage.
- Khushal works in approved stages. Finish the stage, report, and stop,
  unless the goal says to continue on its own.
- If a task is large, break it into steps and tell him the steps first.

### Editing
- Read the relevant files before editing them.
- Make the smallest change that fully solves the task.
- Do not reformat, rename or reorganise code you were not asked to touch.
- Do not delete working code unless the task says to or you can show it is
  dead. If you remove something, say what and why.
- Prefer editing the existing structure over adding parallel files.

### Honesty
- Never claim a check passed unless you ran it in this session.
- If you could not run something (a physical device, Lighthouse, an external
  tester), say so plainly. Never estimate a score.
- Never invent facts, dates, numbers, awards, project details or quotes
  about Khushal. If a fact is missing, leave a clearly marked placeholder and
  ask.
- If something he asked for is a bad idea, say so briefly and then do what
  he decides.

---

## 3. Locked decisions

These are approved. Change them only when the task explicitly says so.

### 3.1 Global
- Desktop look and feel are approved. Mobile work must not alter how the
  desktop version looks, moves or loads.
- One continuous page. The address bar never changes while moving between
  sections (no hash updates, no pushState). An old link with a hash still
  scrolls to its section, then clears the hash once.
- Section order: Hero, About, Experience, Games, Work (Selected work),
  Contact. Hero first and Contact last never change.
- The main nav keeps four links (About, Experience, Work, Contact). Work
  lands at the start of the Games block. Do not add a fifth link unless all
  links still fit on a 360 px phone with 16 px between them.
- Browser default cursor everywhere. A custom cursor was tried and removed.
  Do not bring it back in any form.
- External links (GitHub, LinkedIn, Instagram and any other) open in a
  new tab with `rel="noopener noreferrer"`.
- Themes: white and charcoal/obsidian, with a playful toggle.
- Hyderabad, India clock fixed at the bottom right.
- Custom scrollbar on the right.
- No credit bar at the bottom of the page.

### 3.2 Top bar
- Fixed.
- Hides when scrolling down, returns when scrolling up, and also returns
  when the mouse goes to the top edge.
- When visible it has a solid background that matches the current theme
  (dark in dark, white in light). Never transparent over content.
- No orange square beside the nav links.
- Nav clicks use one short, brand-aligned transition. The old flipping-text
  hover is replaced, not extended.
- The hero header uses #CB3E00 for hover and keyboard focus, to reach 4.5:1
  contrast on the cream hero. The white header uses #D74100.

### 3.3 Hero
- Approved as it stands.
- No polar-study or flower shape. It was removed on purpose.
- No "Open to internships" line and no copyable email in the hero. The email
  lives only in Contact.
- The name has playful distortion effects and a fixed text style that is
  both formal and playful. Do not change the name's animation or timing.
- Parked, not to be done unless asked: loosen name tracking from -0.045em to
  about -0.03em and tighten the V / "a" kerning in "Vardhan" so the letters
  stop touching.

### 3.4 About
- Opens with the line: "Just an ordinary guy on the internet."
- Two tiers: about 60 words visible, about 200 after "Read more". Each short
  part grows in place into its longer version.
- One continuous paragraph or two at most, tight line spacing.
- Written about hobbies and college, in Khushal's own voice, not about
  projects. No "modest background" line.
- Uses the photo `DSC_02759.JPG`.
- Small, minimal moving background in the ice-blue accent.
- No skills grid and no "click to explore" element.
- Do not rewrite the About text. If it needs changing, ask for his words.

### 3.5 Work
- Stays black/obsidian in every theme. It never turns white.
- Tag filter list on the left with an "All" option. It behaves like a list,
  with no table outline.
- Filter column stays put. It must not shift while the page scrolls.
- Selected tag shows the animated full orange selection bar.
- Project cards are squares on the right, with List and Grid views.
- A project can have several tags (for example finance, AR/VR, academics)
  plus an "Interactive" tag for playable ones.
- No teammate names in any project description.
- No self-scrolling horizontal thumbnail ticker.
- The Work index and the Games block read from separate lists. Changing one
  must not change the other. A game may appear in both.
- Bug Hop has an entry in the Work index with tags Game and Interactive.
  It behaves the way the Hazard Grid entry behaves and reuses the existing
  preview images. Never add a new card style for it.
- The intro line under "Selected work." must stay accurate as the list
  changes (for example, how many projects can be played).

### 3.6 Games (the Featured Games block)
- The background motif changes per project. It must not stay on one motif.
- No dotted particles in the green Featured strip.
- Game name: Bug Hop (Sky Hop, then Lantern Leap before it). The live URL and
  repo name are `/bug-hop/`. Use the name Bug Hop in all visible text, aria
  labels, alt text and notes. Internal names stay as they are:
  `data-sky-hop-ready`, the `sky` motif id and the `sky-*.webp` file names.
- The Bug Hop preview images show the game's own title screen. When the
  game's title or look changes, regenerate them from the live game, at the
  same size and about the same weight.
- This block is the Games section. Its small label reads "Games". The look,
  the carousel and the overlay stay as they are. Add a game by adding an
  entry, not by redesigning the block.
- Games: Bug Hop first, Hazard Grid second. Both use the existing
  Featured motif and overlay system.
- Keep `data-sky-hop-ready` on `#featured`. Without it, Bug Hop shows as a
  link only.
- Bug Hop's Play opens the same dialog as Play the grid. Only then does the
  dialog create and focus an iframe pointing to the live game URL with
  `?embed=1`. Nothing from the game downloads before Play.
- Escape or Close removes the iframe, stops play and audio, and returns focus
  to Play.
- If the game frame fails to load or has no canvas, the overlay shows a short
  message, removes the iframe and focuses "Open full game" (see section 11).
- Standalone links to the game open the live URL in a new tab with
  `rel="noopener noreferrer"`.
- Bug Hop uses only code-generated art and sound and loads nothing from other
  sites. Keep it that way.

Use the game's `docs/PORTFOLIO.md` for Bug Hop's description, tags and
palette. Keep the `sky` motif and `sky-*.webp` names. Refresh both previews
from the live title screen at 480 × 270 when the game changes.

### 3.7 Experience
- Full-width section, not half of About.
- Holds only education and internships:
  - BITS Pilani and school
  - Bluestock, IGCAR (ended Jul 2025), IIT Delhi
- No project rows and no campus rows.
- Timeline project chips, where they exist, jump to and highlight the
  matching project in Work.

### 3.8 Contact
- Last section.
- Holds the email (the only place it appears) and the resume link.
- Resume link defaults to the Core edition.
- Small, minimal moving background in the ice-blue accent.

### 3.9 Overlays
- "Play the grid" and Bug Hop open as an in-page overlay, not a separate box
  with its own scrollbar. They must run smoothly.
- A game starts only when opened and stops fully when closed. Space and
  arrow keys must not scroll the page behind the overlay.
- The overlay reserves its full size from the first frame, so nothing moves
  while the game loads.

### 3.10 Removed on purpose
Do not re-add any of these:
- Polar/flower hero shape
- Self-scrolling thumbnail ticker
- Skills grid with "click to explore"
- Orange square beside nav links
- Credit bar
- Teammates' names in project text
- Custom desktop cursor
- Hero "Open to internships" line and copyable hero email
- Muted palettes (Terrain green, Slate blue, Coral and charcoal previews).
  They were not vibrant enough.

---

## 4. Look and feel

- Orange accent. Ice-blue accent for the small backgrounds in About and
  Contact.
- Saturated, full-bleed sections in the spirit of elsalaz.xyz: red, blue,
  green, coral, with a dot texture.
- Section colour changes animate slowly and settle into a static state.
- The dot grid is fixed to the page, so it scrolls with it. Dots push away
  from the cursor. They are never generated at the cursor.
- One fixed text style that reads formal and playful at once. Do not mix in
  extra typefaces.
- References, for taste only, never to copy:
  - slsh.studio: pointer-reactive dot grid
  - propaganda.studio: scroll reveals, strike hover
  - Studio Blunt: project list
  - Jan Decker, elsalaz.xyz, kevinfonseca.co
- Avoid anything that reads as a stock template.

---

## 5. Copy and voice

- All visible text sounds like a person, not a model.
- Plain wording. Short sentences. Specific over vague.
- Do not use: "passionate about", "leveraging", "seamless", "cutting-edge",
  "journey", "delve", "tapestry", or lists of three adjectives.
- Do not repeat a line or an idea already used elsewhere on the page.
- Do not pad. If a section reads fine shorter, keep it short.
- Never fill gaps with invented achievements. Placeholders like
  `[NEEDS KHUSHAL: what he did at X]` are for notes and reports only. Never
  publish one on the live site. If a fact is missing, keep the current
  sentence and ask in the report.
- The About text is locked (see 3.4). A rewrite of it can only be proposed
  in a separate file for Khushal to approve. Never apply it.
- When improving copy: use only facts already on the site, in the repos or
  in his resumes. Lead with what was built or done, not with how he feels
  about it. Keep each project description to one or two short sentences.
  Keep new text about as long as the old, so layouts do not shift.
- Keep a list of every text change (before, after) in the report.
- Dates and names must match his resumes (Core and IT editions). If they
  conflict, ask.
- Meta description, social preview text, image alt text and page content must
  agree with each other and with what is currently on the page.

---

## 6. Motion principles

Every animation must earn its place. It should do at least one of:
1. Show state (hover, selected, open, loading).
2. Guide attention (reveal order, focus).
3. Carry brand personality (orange, playful, precise).

If it does none, cut it.

- Fewer, better animations beat many average ones.
- Motion is never required to understand or use the page.
- Motion never blocks scrolling, typing or tapping.
- Motion must settle. Nothing should loop forever unless it is a quiet
  background, and even then it must pause off screen.
- Text colour must not flip rapidly during a section colour change. If a
  text colour has to change, do it once, smoothly, with the background.
- No highlight boxes may appear behind text when switching themes, or behind
  the orange full stops.
- Text reveals must finish before scrolling stops. Current section reveals
  are about 210 to 560 ms. Do not slow them down again.
- Timing feels deliberate: quick for feedback, slower for scenes.

### Durations (guide)
- Feedback (hover, press, toggle): 120 to 200 ms
- Element reveal: 200 to 700 ms
- Section colour change: 700 to 1100 ms, slow on purpose
- Overlay open and close: 250 to 400 ms
- Anything over 1200 ms needs a reason.

---

## 7. Motion implementation rules

### Properties
- Animate `transform` and `opacity` only.
- Never animate width, height, top, left, right, bottom, margin, padding,
  border width or box-shadow. They force layout or paint on every frame.
- For a shadow or glow change, fade a pseudo-element's opacity instead.
- Use `will-change` only on an element that is animating right now. Add it
  just before, remove it just after. Never leave it in a stylesheet.
- Avoid animating `filter: blur()` on large areas. It is costly on phones.
- Text distortion effects must work on small spans, not whole sections.

### Tokens
Keep timing in one place as CSS variables. No one-off numbers per element.

```css
:root {
  --dur-fast: 160ms;
  --dur-base: 500ms;
  --dur-scene: 900ms;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-in: cubic-bezier(0.64, 0, 0.78, 0);
  --ease-io: cubic-bezier(0.65, 0, 0.35, 1);
}
```

If a duration or easing is missing from the tokens, add a token. Do not
hard-code it at the point of use.

### Scroll reveals
- Use IntersectionObserver. No scroll listeners that read layout
  (`getBoundingClientRect`, `offsetTop`) on every event.
- Reveals play once, then the element stays in its final state.
- Unobserve the element after it plays.
- Stagger with a small, capped delay (for example index * 60 ms, max 360 ms)
  so long lists do not feel slow.

### One loop
- Anything continuous (dot grid, ambient backgrounds, text distortion) runs
  from one shared `requestAnimationFrame` loop, not one loop each.
- The loop stops when the tab is hidden (`visibilitychange`) and when the
  element is off screen (IntersectionObserver).
- Cap work per frame. If a frame takes too long, skip effects, not input.

### Theme and section colour changes
- Animate the change slowly (see durations).
- Switch text colour with the background, once, not repeatedly.
- No flash of unstyled or mismatched colours on first paint. Set the theme
  before first render.
- Do not leave text selection or highlight boxes behind the change.

---

## 8. Desktop and mobile tiers

Decide by capability, not just screen width.

```css
@media (hover: hover) and (pointer: fine) { /* desktop effects */ }
@media (hover: none), (pointer: coarse)    { /* touch tier   */ }
@media (prefers-reduced-motion: reduce)    { /* minimal tier */ }
```

### Desktop (fine pointer)
- Hover, pointer-reactive dots, text distortion and parallax are allowed.
- Keep what Khushal already approved exactly as it is.
- Hover states must also have a keyboard focus equivalent.

### Mobile (touch)
- No effect may depend on hover. Fewer, lighter effects with shorter travel
  (12 to 24 px instead of 40 to 80 px).
- Tap feedback is instant, under 100 ms, with a clear pressed state.
- Heavy continuous backgrounds become static or low frame rate (about
  24 to 30 fps) and pause off screen. Cap canvas resolution at 1 to 1.5.
- The name's distortion becomes a one-time intro or tap response, not constant.
- Avoid large blur, big shadow animation and full-screen repaints.
- Scrolling must stay at 60 fps on a mid-range Android phone. Smoothness
  beats spectacle. Respect safe areas and both orientations.

### Reduced motion
- Replace movement with a short fade or nothing.
- Stop ambient loops. Keep the static look.
- Content, layout and meaning stay identical.

---

## 9. Animation audit

Done. Redo only when asked. If asked, deliver an inventory first and do not
edit code until it is delivered. For each animation record: name and place
(file and selector or function), trigger, properties animated, duration and
easing, cost (cheap, moderate or heavy, and why), desktop, mobile and
reduced-motion behaviour, and a verdict (keep, fix or cut, with one line of
reasoning).

Fix in this order: jank or layout-property animation, heavy mobile effects,
inconsistent timing, no clear purpose, missing reduced-motion handling.

Also look for multiple loops at once, listeners never removed, animations
running off screen or in a hidden tab, layout shift when an animation starts
or ends, text flicker on colour change, and highlight boxes on theme switch.

---

## 10. Performance budget

Never trust a number written in this file. At the start of any performance
task, measure the live site (mobile Lighthouse, median of 3, plus first-load
transfer weight) and record it as "before". Those measured numbers are the
floor for that task: a change that makes any of them worse needs a reason or
gets reverted. Compare like with like: a local build and the public site
score differently (one run measured 92 local against 86 public), so never
mix them in one comparison.

### Targets (mobile Lighthouse, median of 3)
- Performance 90 or higher, LCP 2.5 s or less, CLS 0.1 or less (aim for 0),
  TBT 200 ms or less (aim for 0), INP under 200 ms.
- Longest main-thread task under 100 ms at 4x CPU throttle. This test is
  noisy: the same build has measured from 33 to 194 ms across runs. One
  slow run is a warning, not a failure. Run it at least 5 times against the
  previous live build under the same conditions. It fails only if the new
  build is consistently worse than the old build's own spread.
- After entrances finish, main-thread busy time under 10% over 5 idle
  seconds, in every section.
- Median scroll frame time 20 ms or less on an emulated phone.

### Images
- Use AVIF or WebP, with a fallback only if needed.
- Serve correct sizes with `srcset` and `sizes`. A phone must not download a
  desktop-sized photo.
- Set explicit `width` and `height` to prevent layout shift.
- Eager-load only the first visible image. Lazy-load the rest with
  `loading="lazy"` and `decoding="async"`.
- Check the weight of every image over 150 KB and justify it.

### Fonts, JavaScript and CSS
- Subset fonts, `font-display: swap`, preload only the one or two used above
  the fold, and no fonts beyond what the design already uses.
- The fallback font must match the web font's metrics closely enough that
  headings wrap the same way before and after the font loads (see section 17).
- Defer non-critical scripts. Nothing render-blocking except critical CSS.
- Keep desktop-only code (pointer effects, text distortion) out of the phone
  download. Remove unused CSS and JS.
- Split or defer any main-thread task over 50 ms where it can be done
  without changing how the page looks.

### Heavy sections and games
- "Play the grid" and Bug Hop load and run only when opened, and release
  everything when closed. Opening and closing five times must not grow
  memory or leave timers, listeners or audio running.
- Zero requests to the game URL before Play is clicked.
- Backgrounds and canvases start when near the viewport and stop when away.
- Featured motifs load lazily per project.

---

## 11. Accessibility

- Everything interactive works by keyboard, with a visible focus state.
- A keyboard skip link ("Skip to content") jumps to the main content.
- Body text contrast is at least 4.5:1 in both themes. Do not use orange for
  small text on white without checking.
- The overlay traps focus while open, returns it on close and closes on Escape.
- Decorative backgrounds are hidden from assistive tech. Touch targets are at
  least 44 by 44 px.
- If a game frame fails to load or has no canvas, the overlay shows a short
  status message, removes the unusable iframe and moves focus to the
  "Open full game" link. A silent dead frame is a bug.

---

## 12. Compatibility

The site should work for any normal visitor, not just on Khushal's own
browser. Support the current and previous major versions of Chrome, Edge,
Firefox and Safari, plus Chrome on Android and Safari on iOS.

- Test with Playwright in Chromium, Firefox and WebKit at 390, 768 and
  1440 px, in both themes, with reduced motion on and off.
- Every newer CSS or JavaScript feature (for example `dvh`, `inert`,
  `<dialog>`, view transitions, `color-mix`, `@property`, AVIF) must either
  have support in all the browsers above or fall back to a plain version
  that still looks right and works. List each feature used, and the
  fallback.
- A browser that cannot do an effect shows the static version. Content,
  navigation, filters, themes and games must still work.
- Bug Hop inside the dialog: keyboard works after the iframe gets focus,
  touch jump works, sound starts only after the first input, the game pauses
  when the tab is hidden, and it fits both portrait and landscape phones.
- Blocked or unavailable storage (private browsing) must not break the page
  or the game.
- External testers (PageSpeed Insights, WebPageTest) are a second opinion.
  If one cannot be reached, say so. Do not fill the gap with an estimate.
- Real-device checks on iOS Safari and Android Chrome stay "unverified"
  until Khushal runs them by hand.
- Auth-walled links (LinkedIn) are "unverified", not "failed".

---

## 13. Testing checklist

Run these before saying a task is done. Report which ones you ran.

### Viewports and states
- 390 px, 768 px and 1440 px wide, plus phone landscape
- Light and dark theme, reduced motion on and off
- CPU throttled 4x, and slow 4G for load checks
- Top bar hidden and shown, Work filter (All and two tags), About collapsed
  and expanded, Play the grid and Bug Hop open and closed

### Behaviour
- No console errors you caused, no layout shift from animations
- Console warnings: compare with the recorded baseline. A warning that
  already exists in the baseline (for example Firefox's early-layout message
  attributed to the embedded game) is not a regression and never a reason
  to revert a change. A new warning is.
- No text flicker or highlight boxes on section or theme change
- Address bar unchanged, external links open in a new tab
- Smooth scroll, no double scrollbars
- Wheel, keyboard and touch all work. Native cursors show.

### Metrics
- Lighthouse mobile before and after (median of 3), with the target numbers
- Total transferred weight on first load

---

## 14. Git and deploy

- Small, clearly named commits, one concern each. Never rewrite published
  history.
- Push only when the goal says to publish. When it does: commit per concern,
  push once at the end, wait for the deploy to go green, then verify the live
  site. If a live check fails, revert the push and report. Never patch live.
- Do not change the repo name, branch or Pages settings. Hosting stays on
  GitHub Pages. Never change git identity settings.
- Changing any GitHub setting (repo About box, website field, topics,
  visibility) needs explicit authorisation in the goal. Without it, write the
  exact steps in the report and leave it to Khushal.
- Pages can take a minute or two to update after a push.
- A rollback needs a repeatable failure. Before reverting for a timing
  result, repeat the test as described in section 10. Revert at once for
  broken behavior, console errors, layout shift or a clearly worse score.
- Keep or revert an experiment by comparing it with the baseline measured the
  same way in the same session. Keep it when the target metric or defect
  improves and no guardrail gets worse.
- When a label or text changes, update every test and check that asserts the
  old wording, in the same commit.

---

## 15. Report format

End every task with this, in plain words:
1. What changed (files, in short).
2. What I deliberately left alone.
3. What to check by hand, and on which device or width.
4. Numbers: Lighthouse and weight before and after, if relevant.
5. Anything I was unsure about, as a question.

Keep it short and human. No victory lap, no long summaries.

---

## 16. Game contract and handoff

The portfolio relies on these from the Bug Hop repo. Verify them, never edit
that repo:
- `?embed=1` shows only the canvas.
- It scales to any frame size, portrait and landscape, and keeps the pixel look.
- It takes keyboard focus on start or click. Arrow keys and Space never
  scroll the parent page.
- It pauses when hidden. Sound starts only after the first input.
- It frees timers, listeners and audio when the iframe is removed.
- It does not block being framed.

If one fails, add a "Message for the game chat" block to the report: what
failed, how to reproduce it, and the expected behaviour. Khushal passes it on.

---

## 17. Quality budgets and lessons learned

Keep this section short. Update it with verified facts only.

### Improvement log
- `docs/IMPROVEMENT_LOG.md` holds baselines, every experiment (kept and
  rejected, with before and after numbers) and the ranked ideas left over.
  Read it first and never retry a rejected experiment without a new reason.

### Verified findings
- Mobile Lighthouse: the public site scored 86 performance (median blocking
  time 15.5 ms) while the local build scored 92 (336 ms blocking time). After
  the optimisation loop the live site measured 100 performance. Treat local
  and public numbers as separate series.
- The hero heading shift (CLS about 0.039) came from the fallback font wrapping
  "Vardhan" onto a second line at 412 px. The fallback-font fix is kept. The
  line jump is gone, a tiny horizontal shift of about 0.0005 remains live.
- An unavailable or empty game frame now shows a recovery message, removes the
  iframe and focuses "Open full game". A 15-second timeout covers a stalled
  frame. Kept.
- Firefox logs an early-layout warning attributed to the embedded game. It is
  in the baseline. Check it with and without polling the frame during load
  before blaming the portfolio.
- The 4x CPU long-task numbers vary a lot between runs (33 to 194 ms). Judge a
  change by repeated runs against the old build, never by one run.
- Known, not yet checked: a green background at the Games-to-Work boundary in
  landscape. Reproduce it first, and say whether it is a bug or intended.

### Recorded checks and release results

Use three cold Lighthouse runs per preset. The December 2026 baseline scored 100 for Accessibility, Best Practices and SEO on mobile and desktop. Keep embedded game runtime requests at zero before Play. Report the origin, transfer bytes and each run when timing gates affect a release.

At 412 px, delaying the display font exposed a hero word changing lines. Capture the word positions as well as CLS. For navigation, capture all 4× CPU tasks over 50 ms across consecutive runs. The browser’s renderer trace and the page Long Tasks observer measure different intervals.

Record Firefox warnings alongside interactions even when the controls pass. Verify audio destruction and focus return, and test a loaded frame with no canvas. Consult `docs/IMPROVEMENT_LOG.md` before repeating either rejected experiment.

The following delayed-font result was measured locally. The separate live
measurement at 412 px went from 0.033029 to 0.000453 CLS.

- On 29 December 2026 the delayed-font test recorded zero CLS at 390 and 412 px with the adjusted bold fallback. Check word positions before and after font load. The clock can still shift separately.
- Test both empty documents and aborted game requests. Firefox and WebKit left an aborted frame without a load event. The 15-second fallback recovered focus in both. Also test Close before load.
- Compare Firefox warnings by message and source against the baseline in docs/IMPROVEMENT_LOG.md. Existing game layout and page scroll-linked warnings do not block release. Investigate new messages.

- The 844 × 390 reduced-motion check reproduced the green boundary in both
  themes on the old and new builds. This supersedes the unchecked status above. The cause and
  design review remain open. See the local release report for 06b2e49.
- The Bug Hop release (bf8e937) passed 48 browser cases. Its live mobile
  Lighthouse median was 100 performance, 808 ms LCP, 0 ms TBT and 0.000578 CLS.
  The first load transferred 129,936 bytes in 11 requests.
- The search release (7e941c4) passed 48 browser cases. Live mobile performance
  went from 97 to 99, with median CLS at zero before and after. The new median
  was 867 ms LCP, 60.5 ms TBT and 129,875 bytes in the same 11 requests.
  Both releases scored 100 for accessibility, best practices and SEO.

### Working budget
- Run the targeted check for a change after each experiment. Run the full
  browser matrix once at the end, not per experiment. Full matrices per cycle
  exhausted a session before.

---

## 18. Search and discoverability

Goal: searching "Khushal Vardhan Neeli" should find this site.

### What is in place (keep it)
- Google Search Console property `https://khushalvardhanneeli.github.io/` is
  verified with the HTML file method (see section 1, never remove the file).
- `sitemap.xml` lists the home page and `/bug-hop/` and was submitted in Search
  Console. `robots.txt` allows everything and points to the sitemap.
- Indexing was requested for the home page and the game page.
- Title and meta description lead with the full name. A canonical link, social
  preview text and JSON-LD (Person and WebSite, with GitHub, LinkedIn and
  Instagram as `sameAs`) are on the page. Exactly one h1 holds the name.
- `docs/SEARCH.md` has the manual steps for Khushal.

### Rules for any future change
- Title, description, canonical, h1, structured data and sitemap must keep
  agreeing with the visible page. If a fact changes, update all of them in the
  same commit.
- When the game's URL or name changes, update `sitemap.xml`, the redirect page
  and the structured data in the same commit.
- Never add a script, font or request on first load for SEO reasons.
- Do not make claims in structured data that the site does not show.

### Owner to-do list (do later, through Codex or by hand)
Links from profiles Google already trusts help most. Tick them off as they are
done. Codex may do an item only when the goal says so and names the item.

- [ ] LinkedIn: add https://khushalvardhanneeli.github.io/ to the Contact info
      website field and the Featured section. Owner only, it is behind a login.
- [ ] Instagram: put the site in the bio link. Owner only.
- [ ] GitHub profile: add the site to the profile's website field and, if a
      profile README repo exists, link the site and the game there. Owner by
      hand, or Codex with explicit authorisation in the goal.
- [ ] GitHub repo About box for `khushalvardhanneeli.github.io`: website,
      one-line description and topics (for example `portfolio`, `javascript`).
      This is a GitHub setting, so it needs explicit authorisation.
- [ ] GitHub repo About box for `bug-hop`: website is the live game URL, a
      one-line description and topics (`game`, `pixel-art`, `canvas`,
      `javascript`). Same rule as above.
- [ ] Résumé (Core and IT editions): add the portfolio URL to the header. Needs
      the source files. If Codex does it, it uses only the existing text and
      layout and keeps the file name. The site's résumé link must then point to
      the new file.
- [ ] Bing Webmaster Tools: import the site from Search Console and submit the
      sitemap. Owner only.
- [ ] After about three weeks, open Search Console, then Pages, and read the
      reason for any page that is not indexed. Fix what it names.
- [ ] Optional: check the social preview (the image shown when the link is
      shared) on a messaging app and fix it if it looks wrong.
- [ ] Optional: submit the game to places that link back (for example a
      personal itch.io page), only with Khushal's approval, since it creates a
      new account.