# Issue #17 — mobile usability QA (Web 165)

## Changes

- Camp has one persistent footer: Change class / Choose region on the hub, Back to camp in every destination. Run gear, workshop, region selection, game menu and camp menu use the same bottom action position.
- Hero portrait and equipment are compact; slot labels reflow with enlarged text. Filters have separate rows for sort/salvage. The shared inventory renders at most 30 selectable tiles per page, including forge tabs. The run gear preview shows up to 30 items with the full count.
- Reduced-motion CSS disables decorative animations and smooth scrolling; the dungeon already passes the preference to its renderer.

## Executed browser checks

Cloud Chromium, portrait iframe viewports, isolated local preview origin. Seeded all 1,918 catalogue IDs with two copies, gold and scrap (not a real player's save). Tested class selection from camp, ring filter and equip, next/previous page, enhancement, salvage confirmation, Hummer selection, region start, expanded dungeon gear preview, and game menu. Navigation checks included viewport bounds, center hit testing, 44px targets, and horizontal overflow at camp/gear. Visual review found broken Weapon/Quiver labels at enlarged text; fixed responsive slot width and secondary-slot layout and rechecked.

| Viewport | Root font | Hero tent click/render CPU | Dungeon tick + draw p95 | Result |
|---|---:|---:|---:|---|
| 320×568 | 16px | 27.7 ms | 0.2 ms | Pass |
| 390×844 | 22px | 33.4 ms | 0.2 ms | Pass |
| 430×932 | 16px | 25.0 ms | 12.5 ms | Pass; synthetic 12 ms busy work each sample |

Each isolated draw sample ran a fixed tick and Canvas draw on a seeded floor-1 Amazon. 120 measured iterations after 10 warmups. Canvas calls can defer painting; measured times are **JavaScript submission cost, not compositor/display frame time**. 0 samples exceeded 33.4 ms. The last row adds artificial work; it is not hardware throttling. The 390px draw passes reducedMotion=true; OS-level reduced-motion media emulation was not available in the cloud browser.

## Reproduce

- On an isolated local preview origin, copy `tests/mobile-qa.html` to `dist/qa-mobile.html`; visit it, then remove the copied file. This resets the local preview save. Never ship the fixture.
- Optional: with Playwright and installed Chromium, run `node tests/mobile-qa.cjs http://127.0.0.1:4173/`. The script uses mobile viewports, enlarged text, actual reduced-motion emulation, and 4× CDP CPU throttling; captures RAF intervals from a running dungeon. This script could not execute here because the local Chromium binary was unavailable.
- Remaining: validate actual Safari Home Screen on a slower physical iPhone, OS text scaling and Reduce Motion, and measure displayed frame time. Issue remains open for those checks.

## Regression suite

Camp/save and 30 other non-report regressions passed. Existing unrelated failures: progression.mjs expects 1,698 gear entries (current catalogue 1,918), shop.mjs expects 380 (actual 381). Neither catalogue nor game simulation was changed by this issue. Balance report generators were not run.

## Web 167 follow-up — single-scroll inventory

Both Hero & Gear and Aiden's forge now use the camp content as their sole scrolling surface. Paging controls stay in the footer. Tapping an item opens a native modal containing its stats and actions; closing it restores focus and keeps the same inventory scroll position. On the three portrait sizes above, the browser fixture confirmed no nested stock scrolling, visible paging/back controls after scrolling, opening/closing the item detail from the last tile, restored scroll position, and equip/enhance/salvage/pet workflows with 1,918 unique items. The camp/save regression also passed. Physical iPhone testing remains outstanding.
