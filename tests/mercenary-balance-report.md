# Mercenary Nightmare scaling — web 191

Goal: make Nathan a late-game power boost capable of helping highly equipped heroes enter Nightmare 2 (floor 121) without trivializing the first region.

Run: `node tests/mercenary-balance.mjs 3 109 127` (seeds 10001–10003). Two hero builds with +10 Super Legendary gear, max mastery and rank-3 Lord Gary, plus +10 Epic mercenary gear, an initial token, 5,000 gold and normal automated hiring and workshops. No supplied crafted potions. Each run ends at defeat, floor 127, or 900 simulated seconds. Small paired smoke test, not a win-rate estimate. Floor reached is not necessarily floor cleared.

| Hero | Aura | v190 floors | v191 floors | v190 merc uptime | v191 merc uptime |
|---|---|---|---|---|---|
| Amazon | None | 111, 116, 110 | 111, 116, 110 | — | — |
| Amazon | Attack | 113, 117, 112 | 122, 122, 122 | 12%, 6%, 24% | 100%, 100%, 100% |
| Amazon | Defense | 113, 117, 112 | 122, 122, 122 | 12%, 6%, 18% | 100%, 100%, 100% |
| Knight | None | 111, 109, 110 | 111, 109, 110 | — | — |
| Knight | Attack | 111, 109, 111 | 116, 121, 121 | 6%, 24%, 14% | 63%, 100%, 96% |
| Knight | Defense | 111, 110, 111 | 116, 121, 113 | 6%, 19%, 14% | 61%, 100%, 59% |

All six v191 Amazon contract runs stopped at the time cap; two Knight attack runs and one Knight defense run reached the time cap. Other runs were defeated. Three seeds per condition. Baseline without mercenary was unchanged. Uptime is proportion of simulation steps with an active actor, including workshop steps.

Changes: stats and aura rates are unchanged through floor 12, then increase with absolute floor; HP and attack continue increasing beyond Nightmare 1. Beneficial aura rates reach 22% attack, 35% HP, 30% damage reduction and 35% slow by Nightmare 2. Damage auras continue scaling. Dungeon tonics and workshops recover up to 25% mercenary HP, but never revive a dead mercenary. Wounded saved actors retain their HP percentage when scaling changes. Hiring cost, token mechanics and Epic equipment cap unchanged.

All seven regression suites passed, including mercenary scaling and old wound-preserving save migration.
