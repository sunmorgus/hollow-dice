# Floor timing and pet cooldowns

The baseline covered 64 runs and 835 successful floor clears. Each of four classes played seeds 1–8 with no gear and again with class-specific Legendary +10 gear and both mastery paths maxed. No pet skills were trained. The simulation used 60 ticks per game second, automatic rolls, and automatic workshop purchases. Runs ended on defeat or after clearing floor 24. Timing includes walking, combat and looting. It excludes unsuccessful floors, pauses, shop countdowns and rendering overhead. Real time at 1.5× assumes the device sustains that speed.

| Floor group | Clears | Median game seconds | Seconds at 1.5× |
|---|---:|---:|---:|
| 1–5 | 316 | 47.0 | 31.3 |
| 7–11 | 161 | 71.8 | 47.9 |
| 13–23 excluding 18 | 240 | 82.0 | 54.7 |
| Boss floors 6, 12, 18 and 24 | 118 | 16.7 | 11.1 |

Later floors largely represent fully geared survivors. For floors 1–5 the unarmed median was 49.3 seconds and the fully geared median was 44.9 seconds.

## Rank 3 pet tests

The same 64 runs were repeated for each trained companion. Values below are mean casts per cleared floor with maxed gear and mastery. Gary’s second dose counts as part of the original cast.

| Pet | Game seconds | Floors 1–5 | Floors 7–11 | Later regular floors | Boss floors |
|---|---:|---:|---:|---:|---:|
| Thteve | 24 | 1.6 | 2.4 | 2.9 | 0.5 |
| Hummer | 20 | 1.8 | 2.9 | 3.3 | 0.5 |
| Lord Gary | 18 | 2.1 | 3.1 | 3.7 | 1.0 |

Thteve has the longest cooldown to limit shield accumulation. Boss floors can end before a skill is ready. Dogs still need a non-boss enemy in range. With empty gear slots, first-boss clears out of 32 changed from 28 to 29 for Thteve, 23 to 19 for Hummer and 22 to 27 for Gary versus v131. Treat these small samples as directional.

## Reproduce

Run `node tests/floor-timing.mjs 8 none` and repeat with husky, beagle and demon in place of none. Each line records one attempted floor. Filter for clear=true and group by floor and build. To reproduce the earlier first-boss results, use the v131 game modules (e995dde) with the same script and the bare scenario, counting successful floor 6 clears only.
