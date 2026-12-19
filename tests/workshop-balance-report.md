# Workshop cadence follow-up (Dec 19, 2026)

Compared Sites commits `6ad0457` (v122: fourth-floor shops) and `924b0f7` (v123: shops after floors 3 and 5 of each six-floor cycle). Both use the same boss health and damage rules. Each paired scenario uses seeds 1–16 and Auto Roll with that version’s workshopPlan. The depth script uses the same class-specific equipment and enhancement levels as progression-report.md. The first 640 executions cap at floor 19; 384 additional executions repeat bare builds for first-boss statistics and extend max/master builds to floor 25. No timeouts.

## First boss, empty equipment slots

| Class | Arrived before → after | Cleared before → after |
|---|---:|---:|
| Knight | 16 → 16 | 11 → 11 |
| Amazon | 11 → 13 | 3 → 8 |
| Barbarian | 13 → 14 | 5 → 11 |
| Necromancer | 14 → 15 | 12 → 13 |
| **All** | **54 → 58** | **31 → 43** |

## Geared runs through floor 18

Each cell contains clears out of 16, before → after. The cap is floor 19.

| Class | Build | Floor 12 | Floor 18 | Median floor |
|---|---|---:|---:|---:|
| Knight | mid | 14 → 15 | 0 → 0 | 14 → 15 |
| Knight | high | 16 → 16 | 12 → 12 | 19 → 19 |
| Knight | max | 16 → 16 | 15 → 14 | 19 → 19 |
| Knight | master | 16 → 16 | 15 → 15 | 19 → 19 |
| Amazon | mid | 8 → 8 | 0 → 0 | 12 → 12 |
| Amazon | high | 16 → 16 | 8 → 3 | 18 → 17 |
| Amazon | max | 16 → 16 | 11 → 9 | 19 → 19 |
| Amazon | master | 16 → 16 | 14 → 14 | 19 → 19 |
| Barbarian | mid | 6 → 5 | 0 → 0 | 11 → 11 |
| Barbarian | high | 16 → 16 | 5 → 5 | 16.5 → 17 |
| Barbarian | max | 16 → 16 | 9 → 10 | 19 → 19 |
| Barbarian | master | 16 → 16 | 14 → 11 | 19 → 19 |
| Necromancer | mid | 6 → 7 | 0 → 0 | 11 → 11 |
| Necromancer | high | 16 → 16 | 7 → 5 | 16.5 → 16.5 |
| Necromancer | max | 16 → 16 | 8 → 8 | 18 → 18 |
| Necromancer | master | 16 → 16 | 14 → 15 | 19 → 19 |

## Extended maxed runs through floor 24

Max is Legendary +10; master also equips both mastery paths at rank 3. Arrivals equaled clears at bosses 12, 18 and 24 for every max/master sample in both versions.

| Class | Build | Floor 18 cleared | Floor 24 cleared | Median floor (cap 25) |
|---|---|---:|---:|---:|
| Knight | max | 15 → 14 | 4 → 2 | 21 → 20 |
| Knight | master | 15 → 15 | 5 → 3 | 22 → 22 |
| Amazon | max | 11 → 9 | 0 → 0 | 19 → 19 |
| Amazon | master | 14 → 14 | 5 → 2 | 21.5 → 21 |
| Barbarian | max | 9 → 10 | 0 → 0 | 19 → 19 |
| Barbarian | master | 14 → 11 | 1 → 1 | 20 → 20 |
| Necromancer | max | 8 → 8 | 0 → 0 | 18.5 → 18 |
| Necromancer | master | 14 → 15 | 0 → 2 | 20 → 20.5 |

## Conclusions

- Keep the requested cadence. The first-boss clear rate improves from 48.4% to 67.2% (31 to 43 of 64).
- All 64 maxed builds clear floor 12. Floor 18 clears change from 43 to 41 out of 64; with mastery, from 57 to 55. Floor 24 clears change from 4 to 2 without mastery and 11 to 8 with mastery.
- Amazon Epic +10 loses five floor-18 clears (8 to 3). This is a small sample, not a justification by itself for a global nerf.
- In the max/master extended runs, every hero that reached bosses 18 or 24 cleared them. Investigate regular-floor attrition (13–17 and 19–23), especially Amazon and Barbarian, before modifying boss HP. Compare a candidate against additional held-out seeds.
- Boss HP currently scales 80, 98, 136, 173, 211 at floors 6, 12, 18, 24, 30. The expanded regression test verifies these values across 20 seeds.
- No additional gameplay tuning was applied in this verification pass.

## Reproduce

Run the following on each revision, using the updated depth.mjs reporter on both (the reporter only affects output and simulation cap):

```sh
for c in knight amazon barbarian necromancer; do
  for s in bare mid high max master; do
    node tests/depth.mjs "$c" "$s" 16 1
  done
  node tests/depth.mjs "$c" bare 16 1 19
  for s in max master; do
    node tests/depth.mjs "$c" "$s" 16 1 25
  done
done
```
