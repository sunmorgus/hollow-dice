# Advanced skill initial balance (web v163)

Run `node tests/advanced-balance.mjs 24` for this paired sample. Each class uses the same rare four-slot equipment and 3/3 + 3/3 mastery in both arms. Only the advanced-skill perk differs. Both start at floor 13 with prepared region stats, auto-roll and automatic workshop purchases. Seeds 1000–1023; 192 total runs, capped at floor 31 / 900 simulated seconds.

| Class | Baseline mean deepest floor | With special | Delta | Casts/run | Better / worse seeds |
|---|---:|---:|---:|---:|---:|
| Knight | 14.21 | 14.54 | +0.33 | 3.79 | 10 / 3 |
| Amazon | 14.08 | 14.88 | +0.79 | 5.38 | 15 / 1 |
| Barbarian | 13.67 | 14.04 | +0.38 | 3.33 | 9 / 0 |
| Necromancer | 13.50 | 13.71 | +0.21 | 2.04 | 7 / 3 |

All four capstones improve average survival in this sample; Decoy has the greatest improvement. Whirlwind was increased to eight 80%-ATK pulses and Poison Nova now has a damage tick on wave contact plus two delayed ticks. These are starting balance values, not proof of late-game parity. Further player feedback and higher-tier gear/region simulations are needed, particularly for the Necromancer. Targeted regression tests separately verify damage timing, range, class-specific locks, mid-skill backups, and the mastery tree.
