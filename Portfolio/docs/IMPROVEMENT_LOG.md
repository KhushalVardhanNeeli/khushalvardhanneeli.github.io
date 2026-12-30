# Portfolio improvement log

## Baseline at 3983d87

Frozen before the first experiment. Git author and email matched the last five commits. Pages publishes the Vite production build from main. The follow-up workflow downloads the deployed artifact and runs the link, colour and motion scripts with advisory failures. Inspect each step. The navigation assertion lives in tools/verify_navigation.py.

Lighthouse 13.9.1 used three fresh Chrome runs per preset and per origin. Count HTTP transfers only. Bytes include response headers. Game requests include the runner and Hazard Grid runtime. The local comparison uses the production build served with gzip on loopback. Public and local timings have different delivery conditions. Each width has three consecutive 4× CPU Hero-to-Contact measurements followed by two confirmations for section 10. Peak and renderer durations come from Chrome RunTask events on the main thread. The last column is the original in-page Long Tasks observer. Screenshots, raw JSON, logs and test sources are in the local screenshots/quality-loop directory.


### public0

| Preset and run | Perf | A11y | BP | SEO | LCP ms | TBT ms | CLS | Transfer B | Requests | JS B | CSS B | Fonts B | Games |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| mobile 1 | 86 | 100 | 100 | 100 | 2204.316 | 15.5 | 0.039498 | 128635 | 11 | 15959 | 9717 | 54260 | 0 |
| mobile 2 | 100 | 100 | 100 | 100 | 841 | 0 | 0 | 128895 | 11 | 15922 | 9864 | 54277 | 0 |
| mobile 3 | 82 | 100 | 100 | 100 | 1890.689 | 427 | 0.039319 | 128927 | 11 | 16053 | 9671 | 54344 | 0 |
| mobile median | 86 | 100 | 100 | 100 | 1890.689 | 15.5 | 0.039319 | 128895 | 11 | 15959 | 9717 | 54277 | 0 |
| desktop 1 | 93 | 100 | 100 | 100 | 519.82 | 0 | 0.000363 | 211384 | 25 | 93098 | 10007 | 54386 | 0 |
| desktop 2 | 99 | 100 | 100 | 100 | 237.976 | 0 | 0.000363 | 211431 | 25 | 93017 | 9993 | 54284 | 0 |
| desktop 3 | 92 | 100 | 100 | 100 | 504.232 | 0 | 0.000363 | 211660 | 25 | 93379 | 10021 | 54400 | 0 |
| desktop median | 93 | 100 | 100 | 100 | 504.232 | 0 | 0.000363 | 211431 | 25 | 93098 | 10007 | 54386 | 0 |

| Width | Run | Peak ms | All renderer tasks over 50 ms | Page observer over 50 ms |
|---|---:|---:|---|---|
| 390 | 1 | 178.021 | 108.37, 56.54, 51.34, 71.05, 52.11, 50.69, 82.65, 178.02, 79.2, 65.88 | 51, 71, 52, 82, 178, 79, 65 |
| 390 | 2 | 164.521 | 164.52, 91.1, 80.41, 61.94, 70.11, 93.3, 103.96, 83.9, 51.16 | 80, 61, 70, 93, 104, 84, 51 |
| 390 | 3 | 434.249 | 434.25, 171.61, 141.07, 132.72, 140.42, 78.38, 70.57, 119.85, 103.0, 93.15, 92.9 | 141, 133, 140, 78, 70, 120, 105, 93, 93 |
| 390 | 4 | 96.517 | 96.52, 51.75, 54.87, 59.69, 57.16, 82.25, 65.36 | 55, 59, 57, 84, 65 |
| 390 | 5 | 170.866 | 170.87, 60.56, 90.53, 123.77, 107.12 | 90, 123, 107 |
| 768 | 1 | 436.9 | 436.9, 111.13, 131.39, 103.48, 114.91, 140.05, 92.94, 185.14, 100.58, 57.68, 78.36, 76.35, 122.0, 54.01, 57.75, 51.2 | 131, 103, 114, 140, 92, 188, 100, 57, 78, 76, 122, 54, 58, 51 |
| 768 | 2 | 340.516 | 297.19, 119.58, 176.77, 125.96, 103.57, 279.18, 340.52, 51.95, 59.51, 59.2, 50.4, 289.49, 55.66, 114.53 | 178, 126, 103, 279, 341, 52, 59, 59, 289, 55, 114 |
| 768 | 3 | 264.608 | 264.61, 78.27, 127.22, 130.02, 152.9, 120.23, 184.98, 75.53, 59.86, 112.67 | 127, 131, 153, 120, 185, 75, 59, 112 |
| 768 | 4 | 337.732 | 299.56, 147.32, 57.75, 179.15, 197.0, 312.59, 337.73, 157.99, 205.38, 131.21, 80.08 | 179, 197, 313, 340, 158, 205, 131 |
| 768 | 5 | 421.994 | 421.99, 248.37, 54.6, 223.38, 93.38, 206.74, 269.69, 284.7, 88.61, 65.26, 115.3, 196.64, 129.82, 86.34, 63.53 | 223, 93, 206, 269, 296, 88, 65, 115, 196, 129, 86, 66 |
| 1440 | 1 | 438.279 | 438.28, 166.21, 61.41, 321.91, 123.72, 237.38, 379.56, 61.2, 116.57, 94.82, 110.56, 75.37, 174.91 | 322, 124, 237, 382, 64, 116, 94, 111, 75, 175 |
| 1440 | 2 | 271.934 | 114.97, 73.08, 98.49, 165.68, 158.28, 213.57, 271.93, 51.91, 57.49, 58.64, 73.18, 68.47, 84.5, 148.03, 90.33 | 98, 166, 158, 213, 278, 51, 57, 58, 73, 68, 84, 148, 90 |
| 1440 | 3 | 888.102 | 418.87, 173.42, 53.84, 91.95, 286.08, 400.77, 888.1, 185.17, 191.83, 58.88, 81.35, 51.3, 65.84, 58.01 | 92, 286, 401, 889, 185, 198, 59, 81, 51, 65 |
| 1440 | 4 | 316.625 | 287.95, 64.15, 77.69, 167.05, 266.81, 316.62, 139.7, 89.0, 97.13, 163.87, 147.75, 70.27, 89.78, 73.42 | 77, 167, 267, 319, 140, 89, 97, 163, 147, 70, 89, 73 |
| 1440 | 5 | 475.53 | 475.53, 69.34, 110.37, 173.34, 173.55, 262.77, 270.58, 58.02, 72.15, 88.88, 101.9, 137.95, 70.71, 68.19, 100.83, 70.15 | 110, 173, 173, 264, 273, 58, 72, 89, 101, 139, 70, 68, 104, 70 |
### base

| Preset and run | Perf | A11y | BP | SEO | LCP ms | TBT ms | CLS | Transfer B | Requests | JS B | CSS B | Fonts B | Games |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| mobile 1 | 76 | 100 | 100 | 100 | 743.24575 | 1197.5 | 0 | 127912 | 11 | 15649 | 9563 | 54273 | 0 |
| mobile 2 | 92 | 100 | 100 | 100 | 900.255 | 336.0 | 0.039498 | 127912 | 11 | 15649 | 9563 | 54273 | 0 |
| mobile 3 | 96 | 100 | 100 | 100 | 836.27615 | 210.5 | 0 | 127912 | 11 | 15649 | 9563 | 54273 | 0 |
| mobile median | 92 | 100 | 100 | 100 | 836.27615 | 336.0 | 0 | 127912 | 11 | 15649 | 9563 | 54273 | 0 |
| desktop 1 | 99 | 100 | 100 | 100 | 239.814 | 0 | 0.000363 | 209399 | 25 | 91650 | 9854 | 54273 | 0 |
| desktop 2 | 100 | 100 | 100 | 100 | 205.803625 | 0 | 0.000363 | 209399 | 25 | 91650 | 9854 | 54273 | 0 |
| desktop 3 | 100 | 100 | 100 | 100 | 240.528 | 0 | 0.000363 | 209399 | 25 | 91650 | 9854 | 54273 | 0 |
| desktop median | 100 | 100 | 100 | 100 | 239.814 | 0 | 0.000363 | 209399 | 25 | 91650 | 9854 | 54273 | 0 |

| Width | Run | Peak ms | All renderer tasks over 50 ms | Page observer over 50 ms |
|---|---:|---:|---|---|
| 390 | 1 | 315.19 | 243.82, 111.59, 143.03, 74.53, 93.43, 109.31, 103.98, 315.19, 134.94, 86.17, 60.62, 122.81, 67.54 | 143, 74, 93, 109, 104, 325, 137, 86, 61, 124, 67 |
| 390 | 2 | 445.646 | 410.01, 219.62, 110.08, 95.89, 162.88, 217.68, 445.65, 106.87, 181.11, 69.96, 67.87, 63.16 | 110, 95, 164, 217, 447, 107, 181, 70, 67, 63 |
| 390 | 3 | 250.852 | 250.85, 128.94, 53.83, 70.26, 92.95, 131.46, 155.72, 109.51, 74.02, 79.2, 196.96, 124.85, 97.68, 75.0 | 93, 132, 155, 109, 74, 79, 207, 127, 97, 75 |
| 390 | 4 | 161.132 | 161.13, 64.75, 59.46, 57.0, 87.51, 56.27, 68.7, 90.52, 89.15, 50.86 | 59, 57, 97, 56, 69, 90, 89, 51 |
| 390 | 5 | 463.391 | 463.39, 214.04, 55.15, 126.88, 50.96, 53.18, 107.26, 350.73, 368.18, 88.64, 151.79, 52.87, 52.74 | 56, 133, 51, 53, 107, 356, 372, 88, 151, 53, 52 |
| 768 | 1 | 386.702 | 386.7, 106.89, 251.42, 250.17, 265.8, 142.88, 77.42, 84.66, 67.99, 130.96, 69.61, 166.96, 55.62 | 251, 250, 266, 158, 77, 84, 68, 131, 70, 166, 55 |
| 768 | 2 | 263.553 | 192.69, 64.18, 110.11, 67.95, 113.53, 83.57, 139.39, 203.36, 263.55, 59.03, 50.45, 140.41, 100.83, 168.69, 108.5, 60.56, 63.84, 58.83 | 110, 68, 113, 83, 139, 203, 272, 59, 140, 100, 168, 108, 60, 63, 59 |
| 768 | 3 | 274.898 | 125.22, 274.9, 159.51, 149.95, 235.25, 153.91, 55.55, 57.26, 59.14, 71.98, 88.65, 56.15, 52.29 | 275, 159, 150, 236, 154, 55, 57, 59, 72, 88, 56, 52 |
| 768 | 4 | 105.048 | 105.05, 100.35, 56.31, 79.36, 53.67, 81.52, 99.3, 93.65, 68.85, 61.75, 51.71, 57.92, 51.57 | 100, 56, 79, 53, 81, 99, 95, 68, 61, 51, 57, 51 |
| 768 | 5 | 523.077 | 523.08, 150.83, 53.56, 361.17, 299.42, 451.17, 150.61, 302.63, 81.48, 63.62 | 54, 361, 300, 452, 151, 303, 81, 63 |
| 1440 | 1 | 526.974 | 153.65, 169.06, 171.18, 314.99, 526.97, 375.54, 285.57, 113.89, 104.25, 58.7 | 171, 315, 534, 375, 286, 114, 104, 58 |
| 1440 | 2 | 443.055 | 443.06, 131.61, 54.58, 139.93, 242.01, 312.35, 192.22, 51.5, 86.2, 140.49, 143.71, 144.47, 264.95, 99.94, 117.63, 69.38, 77.34, 87.31, 121.85 | 140, 242, 312, 196, 51, 87, 141, 143, 145, 265, 100, 125, 72, 77, 89, 123 |
| 1440 | 3 | 565.5 | 565.5, 201.66, 76.98, 212.45, 274.57, 334.67, 360.4, 120.45, 76.71, 172.77, 61.27, 87.17 | 80, 212, 274, 336, 360, 121, 76, 172, 61, 87 |
| 1440 | 4 | 363.226 | 363.23, 76.99, 106.17, 182.66, 360.19, 227.2, 58.25, 118.88, 64.44, 124.94, 113.91 | 106, 182, 360, 228, 58, 119, 64, 125, 114 |
| 1440 | 5 | 230.248 | 143.46, 73.83, 72.8, 230.25, 121.74, 193.93, 206.65, 81.87, 75.07, 90.11, 77.45, 189.48, 128.0, 65.35, 80.21, 62.54, 66.3 | 73, 72, 230, 121, 194, 206, 82, 76, 90, 77, 189, 128, 65, 83, 74, 66 |
## Findings and ranked hypotheses

All 48 local browser configurations passed across Chromium, Firefox and WebKit, including eight landscape retries after an interruption. Screenshots cover the hero, both games and both Work views. Independent inputs tested reduced motion, game focus and Escape, touch, audio teardown and iframe removal. Zero game runtime requests before Play. The 83 link checks cover the page, dialogs, fallback and 404. External destinations responded except LinkedIn (HTTP 999). Metadata, heading order, game name, description, tags and URLs agreed with their sources. No rename indicated.

Firefox reported early layout at the embedded game URL and an advisory about scroll-linked positioning on the page. The isolated standalone URL and normal Chromium/WebKit interaction produced zero console messages. Treat a Firefox warning as a real failed zero-warning gate. The eight original network/timeouts are retained in the raw logs. The retry used the same test.

1. Correct the bold fallback font metrics. At 412 px the fallback puts the second word of the hero on a different line. A delayed-font probe registered 0.0330 CLS there. Target the line change and verify the final typography.
2. Protect focus when a game frame loads without a canvas. A controlled failure leaves focus inside an empty frame. Target a reachable standalone link and visible status in the failed state.
3. Profile layout and painting during hero-to-Contact navigation. Five-run traces show slow frames in both builds. Attribute the work before changing animation code.
4. Inspect Firefox’s embedded layout warning at the host focus handoff. It appeared when opening the game from the portfolio and was absent on the standalone URL.
5. Increase the effective hit areas for Work view controls. Their 38 px height is below the 44 px brief. Preserve spacing and measure actual hit testing before editing.
6. Measure the fixed clock’s startup footprint. Desktop Lighthouse attributed a small layout shift to the location label.

## Cycle 1 — hero fallback

Hypothesis: matching the width of the bold fallback to Bricolage avoids the second word moving lines at 412 px. Compare before/after word positions under delayed loading and settled screenshots. Files: src/style.css and src/phone-critical.css. Change only the bold fallback descriptors, retaining their effective vertical metrics. Gates include zero median TBT, zero console errors and warnings, preserved screenshots, nondecreasing category scores and CLS no higher than the local baseline.


### c1 result — reverted

Median TBT was 0 ms mobile and 0 ms desktop. Browser checks recorded 9 cases with warnings. The release requires zero for both. The 412 px heading’s second word was 0 px below the first before the font loaded and 0 px below it afterwards. Browser cases passed/failed: (48, 0). The unchanged baseline had 12 warning cases before landscape retries. See the measured rows below.

### c1

| Preset and run | Perf | A11y | BP | SEO | LCP ms | TBT ms | CLS | Transfer B | Requests | JS B | CSS B | Fonts B | Games |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| mobile 1 | 100 | 100 | 100 | 100 | 658.73555 | 0 | 0 | 127949 | 11 | 15653 | 9576 | 54275 | 0 |
| mobile 2 | 100 | 100 | 100 | 100 | 631.2249 | 0 | 0 | 127949 | 11 | 15653 | 9576 | 54275 | 0 |
| mobile 3 | 100 | 100 | 100 | 100 | 653.54595 | 0 | 0 | 127949 | 11 | 15653 | 9576 | 54275 | 0 |
| mobile median | 100 | 100 | 100 | 100 | 653.54595 | 0 | 0 | 127949 | 11 | 15653 | 9576 | 54275 | 0 |
| desktop 1 | 100 | 100 | 100 | 100 | 189.341475 | 0 | 0.000363 | 209449 | 25 | 91667 | 9866 | 54275 | 0 |
| desktop 2 | 100 | 100 | 100 | 100 | 187.699075 | 0 | 0.000363 | 209449 | 25 | 91667 | 9866 | 54275 | 0 |
| desktop 3 | 100 | 100 | 100 | 100 | 189.7383 | 0 | 0.000363 | 209449 | 25 | 91667 | 9866 | 54275 | 0 |
| desktop median | 100 | 100 | 100 | 100 | 189.341475 | 0 | 0.000363 | 209449 | 25 | 91667 | 9866 | 54275 | 0 |

| Width | Run | Peak ms | All renderer tasks over 50 ms | Page observer over 50 ms |
|---|---:|---:|---|---|
| 390 | 1 | 52.811 | 52.81 | — |
| 390 | 2 | 37.001 | — | — |
| 390 | 3 | 39.359 | — | — |
| 390 | 4 | 37.156 | — | — |
| 390 | 5 | 36.573 | — | — |
| 768 | 1 | 46.643 | — | — |
| 768 | 2 | 38.592 | — | — |
| 768 | 3 | 78.744 | 78.74, 68.06, 52.73 | 70, 53 |
| 768 | 4 | 50.938 | 50.94 | — |
| 768 | 5 | 66.293 | 66.29 | — |
| 1440 | 1 | 39.743 | — | — |
| 1440 | 2 | 45.797 | — | — |
| 1440 | 3 | 50.649 | 50.65 | — |
| 1440 | 4 | 42.99 | — | — |
| 1440 | 5 | 41.752 | — | — |

## Cycle 2 — failed embedded game

Hypothesis: detecting a missing canvas in the frame load handler can explain the failure and give keyboard users a working destination. Target a visible status and focus on the standalone link when the frame loads an unusable document. File: src/project-index.ts. Keep successful game input and audio teardown working across all configurations.

### c2 result — reverted

Median TBT was 0 ms mobile and 0 ms desktop. Browser checks recorded 8 cases with warnings. The release requires zero for both. The 412 px heading’s second word was 48 px below the first before the font loaded and 0 px below it afterwards. Browser cases passed/failed: (48, 0). The unchanged baseline had 12 warning cases before landscape retries. See the measured rows below.

Failed frame status and active element: {'focus': 'A', 'status': 'The game could not load here. Try opening the full game.', 'body': 'Close\nBug Hop.\n\nThe game could not load here. Try opening the full game.\n\nOpen full game ↗', 'frame': False, 'clean': True}.

### c2

| Preset and run | Perf | A11y | BP | SEO | LCP ms | TBT ms | CLS | Transfer B | Requests | JS B | CSS B | Fonts B | Games |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| mobile 1 | 100 | 100 | 100 | 100 | 654.8163 | 0 | 0 | 128014 | 11 | 15740 | 9564 | 54275 | 0 |
| mobile 2 | 100 | 100 | 100 | 100 | 604.64315 | 0 | 0 | 128014 | 11 | 15740 | 9564 | 54275 | 0 |
| mobile 3 | 100 | 100 | 100 | 100 | 604.1213 | 0 | 0 | 128014 | 11 | 15740 | 9564 | 54275 | 0 |
| mobile median | 100 | 100 | 100 | 100 | 604.64315 | 0 | 0 | 128014 | 11 | 15740 | 9564 | 54275 | 0 |
| desktop 1 | 100 | 100 | 100 | 100 | 190.6301 | 0 | 0.000363 | 209514 | 25 | 91753 | 9855 | 54275 | 0 |
| desktop 2 | 100 | 100 | 100 | 100 | 188.4174 | 0 | 0.000363 | 209514 | 25 | 91753 | 9855 | 54275 | 0 |
| desktop 3 | 100 | 100 | 100 | 100 | 189.115375 | 0 | 0.000363 | 209514 | 25 | 91753 | 9855 | 54275 | 0 |
| desktop median | 100 | 100 | 100 | 100 | 189.115375 | 0 | 0.000363 | 209514 | 25 | 91753 | 9855 | 54275 | 0 |

| Width | Run | Peak ms | All renderer tasks over 50 ms | Page observer over 50 ms |
|---|---:|---:|---|---|
| 390 | 1 | 37.238 | — | — |
| 390 | 2 | 34.821 | — | — |
| 390 | 3 | 43.458 | — | — |
| 390 | 4 | 38.683 | — | — |
| 390 | 5 | 35.022 | — | — |
| 768 | 1 | 40.085 | — | — |
| 768 | 2 | 51.33 | 51.33 | — |
| 768 | 3 | 41.347 | — | — |
| 768 | 4 | 31.904 | — | — |
| 768 | 5 | 34.896 | — | — |
| 1440 | 1 | 37.291 | — | — |
| 1440 | 2 | 40.175 | — | — |
| 1440 | 3 | 36.915 | — | — |
| 1440 | 4 | 54.924 | 54.92 | 54 |
| 1440 | 5 | 45.632 | — | — |

## Resumed optimisation loop, 29 December 2026

The release tree was clean at 747e929. Four local documentation commits followed public main 3983d87. The earlier warning gate rejected both fixes for messages already present in Firefox. This run compares warning text and origin against the baseline. A new warning or error still blocks release.

### Live before, mobile Lighthouse 13.9.1


| Preset and run | Perf | A11y | BP | SEO | LCP ms | TBT ms | CLS | Transfer B | Requests | JS B | CSS B | Fonts B | Games |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| mobile 1 | 99 | 100 | 100 | 100 | 1178.434 | 12 | 0.039319 | 128598 | 11 | 15765 | 9671 | 54406 | 0 |
| mobile 2 | 100 | 100 | 100 | 100 | 784.855 | 42 | 0 | 128563 | 11 | 15804 | 9668 | 54404 | 0 |
| mobile 3 | 100 | 100 | 100 | 100 | 787.509 | 0 | 0 | 128564 | 11 | 15852 | 9668 | 54208 | 0 |
| mobile median | 100 | 100 | 100 | 100 | 787.509 | 12 | 0 | 128564 | 11 | 15804 | 9668 | 54404 | 0 |


### 1. Hero fallback kept in 360af8d

Changed only the bold fallback in src/style.css and src/phone-critical.css. With Bricolage delayed 550 ms at 412 px, the recorded baseline had a 48 px word drop and 0.03303 CLS. The new drop is 0 px before and after loading. CLS was zero at both 390 and 412. The small shifts at 768 and 1440 (0.00043 and 0.00014) came from the clock. The settled name and timing are unchanged. Browsers ignoring font metric overrides retain the local font.

### 2. Failed frame recovery kept in a56427d

In src/project-index.ts an empty document previously kept focus in the frame with no message. The only new copy is “The game could not load here. Try opening the full game.” The frame is removed and Open full game receives focus. Closing during a pending load returned focus to Play. Handling load alone missed aborted requests in Firefox and WebKit, so the dialog also recovers after 15 seconds without a load event. Loading or closing clears the timer. Empty and aborted frames recovered in all three engines at 390 px.

### 3. Name, introduction and social metadata

No edit. In Chromium at 412 px with 4× CPU and a slow 4G profile, the rendered page had one visible h1 and one visible introduction with JavaScript enabled and disabled. Without scripts the DOM contains two h1 elements because noscript supplies the visible one and hides the normal hero. Removing that fallback would lose the accessible heading. Title and description matched their Open Graph and Twitter equivalents. The social image and alt attributes matched across previews and the image measured 1200 × 630.

### 4. Experience and Work

No edit. In all three engines at 390 px, #projects landed on Work and the hash cleared. The sole Experience chip focused and highlighted funds without changing the URL.

### 5. Hero to Contact at 4× CPU

No navigation edit. Five runs per width on each local production build, served with gzip. The old build exceeded 50 ms twice. The candidate stayed below 50 ms on all 15 runs. This does not establish a speedup from either fix.

#### Local 3983d87 application code

| Width | Run | Peak ms | All renderer tasks over 50 ms | Page observer over 50 ms |
|---|---:|---:|---|---|
| 390 | 1 | 31.439 | — | — |
| 390 | 2 | 33.494 | — | — |
| 390 | 3 | 39.319 | — | — |
| 390 | 4 | 31.967 | — | — |
| 390 | 5 | 36.929 | — | — |
| 768 | 1 | 25.751 | — | — |
| 768 | 2 | 27.974 | — | — |
| 768 | 3 | 55.827 | 55.83 | 55 |
| 768 | 4 | 42.102 | — | — |
| 768 | 5 | 30.584 | — | — |
| 1440 | 1 | 28.305 | — | — |
| 1440 | 2 | 33.239 | — | — |
| 1440 | 3 | 30.171 | — | — |
| 1440 | 4 | 50.282 | 50.28 | — |
| 1440 | 5 | 39.215 | — | — |

#### Local a56427d

| Width | Run | Peak ms | All renderer tasks over 50 ms | Page observer over 50 ms |
|---|---:|---:|---|---|
| 390 | 1 | 36.976 | — | — |
| 390 | 2 | 27.362 | — | — |
| 390 | 3 | 31.622 | — | — |
| 390 | 4 | 36.193 | — | — |
| 390 | 5 | 36.756 | — | — |
| 768 | 1 | 49.81 | — | — |
| 768 | 2 | 32.787 | — | — |
| 768 | 3 | 32.884 | — | — |
| 768 | 4 | 25.894 | — | — |
| 768 | 5 | 29.076 | — | — |
| 1440 | 1 | 26.692 | — | — |
| 1440 | 2 | 29.164 | — | — |
| 1440 | 3 | 27.868 | — | — |
| 1440 | 4 | 29.05 | — | — |
| 1440 | 5 | 25.744 | — | — |

### Release checks

The production build passed. All 48 local Playwright combinations passed across Chromium, Firefox and WebKit at 390, 768, 1440 and 844 px landscape in light and dark with motion on and off. Both overlays, keyboard and touch, focus, About, Work filters and views, clean URLs and zero runner requests before Play were checked. 9 cases reported only known Firefox messages. With no frame polling Firefox also logged early layout in the embed. It was silent standalone.

Across 15 Chromium opens per build, all 15 audio contexts closed and each close left one document, 837 nodes and 173 listeners. After warmup the final collected heaps measured 3,408,296 B before and 3,409,260 B after. The recovery code adds 110 B to the gzip-compressed project module. Raw evidence is local under screenshots/quality-loop/resumeBefore and resume. Post-deploy figures belong in the release report because this is a single push. Physical Android and iOS remain unverified.

## 30 December 2026 · Mobile and desktop audit

### Live before · f5f563a

Three cold mobile Lighthouse 13.9.1 runs at https://khushalvardhanneeli.github.io/. Transfer includes headers. All three runs scored 100 for accessibility, best practices and SEO. Each made 11 HTTP requests, none for either game runtime.

| Run | Performance | LCP (ms) | TBT (ms) | CLS | Transfer (bytes) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 100 | 1230.706 | 3.5 | 0 | 129830 |
| 2 | 100 | 888.95 | 0 | 0.000542 | 129796 |
| 3 | 100 | 979 | 3.5 | 0 | 129985 |
| Median | 100 | 979 | 3.5 | 0 | 129830 |

The measured Lighthouse targets passed. A navigation run does not establish field INP. No performance experiments were opened. Live results after the single push go in the release report.

### Checks and fixes

- Five GitHub project URLs returned 301 then 200. Use the final repository names directly in Work and the Hazard Grid overlay. LinkedIn returned 999 and remains unverified.
- The h1 already had the full name as its accessible label. Chromium also exposed a second reading of the letters. Hiding the animated word spans from assistive technology leaves one heading named “Khushal Vardhan Neeli”. The HTML text still joins into the name with its final full stop.
- Experience was hidden on phones. All four links now fit at 360 px with 16 px between labels. Hit testing measured at least 44 × 44 px per header control. Work view buttons went from 38 to 44 px high and Hazard Grid controls from 42 to 44 px.
- Touch swipes previously left Games on the same card. Both directions now work at 360, 390, 768 and 844 × 390. Restricting native panning to the vertical axis over Games keeps a horizontal swipe from navigating back. Pinch zoom remains enabled.
- At 844 × 390 both overlays cleared simulated 44 px side insets and a 24 px bottom inset. Both trapped keyboard focus and returned it on Escape. Physical phones remain unverified.
- Six settled 1440 × 900 Chromium captures with reduced motion and the clock fixed matched the live baseline pixel for pixel. The local evidence is under screenshots/audit30.
- All 48 final production-build cases passed in Chromium, Firefox and WebKit across two themes and both motion settings. Earlier runs encountered intermittent embed connection failures. Only the baseline Firefox warnings appeared on the final run. All 83 link checks passed, including dialogs, the script-free fallback and 404.
- The heading label works independently of the animated spans. The carousel retains buttons when touch events are unavailable. Existing overlay padding remains the fallback for unsupported safe-area rules.
