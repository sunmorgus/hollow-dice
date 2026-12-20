# Room entrances and combat balance · #22

The old entry path suppressed a ready shot until the hero finished walking or took damage. A ranged hero can now stop up to 0.48 tiles early (six simulation ticks), at least 1.5 tiles inside the room, with a ready weapon and a selected target in that room. The tonic detour, attack priority, retaliation, cooldown, range, and pre-existing pursuit rules still apply.

A 1.6-tile trial raised the unequipped Amazon from 23 to 43 first-boss clears on seeds 1–48. That was too much. The shorter adjustment produced 32 clears. The additional 144 seeds below check that decision independently.

## What to tune next

- Check the Knight with multiple same-tier builds before changing its base stats. In the eight deep seeds the Legendary Knight averaged floor 23.5, compared with 37.1 for Necromancer, 47 for Amazon and 47.5 for Barbarian. This comparison confounds class and item choice.
- Use a higher cap or time-to-clear next time. All 64 full Super Legendary runs in the deep pass reached 49, with and without K.A.R.L. This measures a minimum depth, not the limit or the weapon’s marginal benefit.
- Keep the pets distinct. In the Common pairs, rank 3 Thteve had the highest mean floor in each class (tied with Gary for Barbarian). Hummer raised pooled gold per simulated minute from 70.5 to 84.9. Gary cast most often but trailed Thteve overall. Check poison ticks lost to fast kills before increasing damage.
- Revisit early progression if Common off-hands are meant to leave the first boss challenging. The equipped Common pairs cleared it in 63 of 64 control runs even without mastery or trained pets. Gear, mastery and pet values are unchanged by #22.

## Matched runs

Each cell shows old → new. All rows use the default weapon and no other gear except the named Common off-hand, with no mastery or pet training. Damage counts actual HP and shield lost to hits through floor 6, including partial runs. It is sensitive to survival time. Delay is the median across room approaches with a shot, from first in-room standing target in range with clear sight to first launch, in seconds. Boss clears require reaching the following floor.

| Class | Off-hand | Seeds | Delay (s) | Damage | Median floor | Boss 6 clears | Mean floor |
| --- | --- | --- | --- | --- | --- | --- | --- |
| knight | none | 1–48 | — | 124.1 → 124.1 | 7.0 → 7.0 | 34 → 34 | 6.65 → 6.65 |
| knight | shield-rime | 1–48 | — | 129.4 → 129.4 | 7.0 → 7.0 | 38 → 38 | 6.81 → 6.81 |
| barbarian | none | 1–48 | — | 159.2 → 159.2 | 7.0 → 7.0 | 25 → 25 | 6.29 → 6.29 |
| barbarian | roar | 1–48 | — | 115.7 → 115.7 | 7.0 → 7.0 | 46 → 46 | 7.33 → 7.33 |
| amazon | none | 1–48 | 0.75 → 0.65 | 98.4 → 89.7 | 6.0 → 7.0 | 23 → 32 | 6.29 → 6.54 |
| amazon | venom | 1–48 | 0.75 → 0.65 | 84.1 → 77.3 | 7.0 → 7.0 | 38 → 42 | 6.81 → 7.06 |
| amazon | freeze | 1–48 | 0.75 → 0.65 | 63.6 → 61.3 | 8.0 → 8.0 | 47 → 46 | 7.69 → 7.75 |
| amazon | ignite | 1–48 | 0.75 → 0.65 | 70.2 → 63.4 | 7.0 → 7.0 | 44 → 46 | 7.1 → 7.29 |
| amazon | blast | 1–48 | 0.75 → 0.65 | 91.3 → 87.3 | 7.0 → 7.0 | 31 → 37 | 6.54 → 6.75 |
| amazon | none | 49–192 | 0.75 → 0.65 | 96.6 → 95.0 | 7.0 → 7.0 | 78 → 105 | 6.26 → 6.62 |
| necromancer | none | 1–48 | 0.88 → 0.78 | 81.0 → 77.5 | 7.0 → 7.0 | 40 → 42 | 6.83 → 6.94 |
| necromancer | venom | 1–48 | 0.88 → 0.78 | 65.5 → 57.6 | 7.0 → 7.0 | 46 → 45 | 7.23 → 7.23 |
| necromancer | freeze | 1–48 | 0.88 → 0.78 | 54.6 → 48.3 | 7.5 → 8.0 | 46 → 47 | 7.6 → 7.96 |
| necromancer | ignite | 1–48 | 0.88 → 0.78 | 54.6 → 47.7 | 8.0 → 8.0 | 47 → 48 | 7.56 → 7.88 |
| necromancer | blast | 1–48 | 0.88 → 0.78 | 76.2 → 66.2 | 7.0 → 7.0 | 45 → 45 | 7.06 → 7.12 |
| necromancer | none | 49–192 | 0.88 → 0.78 | 81.5 → 76.8 | 7.0 → 7.0 | 111 → 125 | 6.74 → 6.9 |

On seed 1, floor 1, room 2, both unequipped ranged heroes first had a clear target at (47.06, 11.50) on tick 175. Both previously fired at (52.04, 10.25) on tick 240. Both now fire at (51.64, 10.35) on tick 234. The approach, not cooldown, held the shot. Timing is recorded at the combat decision after enemy movement.

The 144 unseen seeds moved the Amazon closer to the Necromancer. Median floor remained 7 for both. The first boss is already close to guaranteed for some Common elemental items, particularly freeze and fire. The change improves the default-weapon baseline more than those builds. Melee controls were identical on every seed.

The doorway regression checks open entry, archer fire, melee retaliation, cooldown, range, seated targets, reloads, an obstructed corner, and a one-tile hall with idle and pursuing enemies. The arena tonic suite checks all four entrance directions. The simulation rejects shots from outside rooms at idle enemies. These checks cannot rule out every possible layout.

## Pets and mastery

Each row pools 16 seeds per class (64 runs). All wear two Common items. Knight uses Dawnblade and Tower Shield, Barbarian Wolfbite and Thunderhead, Amazon Storm Recurve and Viper Quiver, Necromancer Hexfire Staff and Glacier Tome. Only the named upgrade is active. Skills count successful corpse rolls. Gold and casts are per run and depend on longevity.

| Upgrade | Knight mean | Barbarian mean | Amazon mean | Necro mean | Boss 6 /64 | Casts | Skills | Gold | Gold/min |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Control | 7.25 | 7.81 | 7.5 | 8.12 | 63 | 0 | 7.55 | 412.64 | 70.5 |
| Thteve 1 | 7.44 | 8.06 | 8.06 | 8.56 | 64 | 13.5 | 8.05 | 440.36 | 70.3 |
| Thteve 2 | 7.62 | 8.06 | 8.31 | 8.94 | 64 | 14.19 | 8.48 | 459.22 | 69.9 |
| Thteve 3 | 7.62 | 8.25 | 8.62 | 9.06 | 64 | 14.64 | 8.83 | 473.92 | 69.7 |
| Hummer 1 | 7.12 | 7.88 | 8.06 | 8.56 | 63 | 15.36 | 8.22 | 462.38 | 75.0 |
| Hummer 2 | 7.12 | 7.88 | 8.06 | 8.56 | 63 | 15.36 | 8.22 | 493.09 | 79.9 |
| Hummer 3 | 7.12 | 7.88 | 8.06 | 8.56 | 63 | 15.36 | 8.22 | 523.81 | 84.9 |
| Gary 1 | 7.19 | 8.25 | 7.81 | 8.19 | 64 | 17.12 | 8.19 | 430.61 | 71.3 |
| Gary 2 | 7.25 | 8.31 | 7.81 | 8.19 | 64 | 17.14 | 8.08 | 435.5 | 72.0 |
| Gary 3 | 7.31 | 8.25 | 7.88 | 8.5 | 64 | 17.52 | 8.2 | 440.47 | 71.8 |
| Mastery 30 | 7.25 | 8.06 | 7.69 | 8.56 | 64 | 0 | 8.22 | 432.42 | 70.7 |
| Mastery 03 | 7.31 | 7.94 | 7.62 | 8.19 | 64 | 0 | 8.02 | 422.28 | 71.0 |
| Mastery 33 | 7.5 | 8.44 | 7.75 | 9 | 64 | 0 | 8.34 | 452.56 | 71.0 |

Mastery digits give the ranks of the two class branches in menu order. Small differences over 16 seeds can reflect dice rolls and encounter order.

## Endgame

The same weapons plus Bastion Plate, Hawk Mask and Ring of Haste at the specified rarity, both mastery branches maxed and rank 3 Gary. Rare is unenhanced. Legendary and Super Legendary are +10. K.A.R.L. replaces the Super Legendary primary. The deeper pass replays the first eight seeds to reveal differences hidden by the floor 25 cap.

| Class | Kit | Cap | Runs | Median | Mean | Boss 12 | Boss 18 | Boss 24 | Boss 30 | Boss 36 | Boss 42 | Boss 48 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| knight | Rare | 25 | 16 | 10.0 | 10.31 | 1 | 0 | 0 | — | — | — | — |
| knight | Legendary | 25 | 16 | 21.0 | 21.69 | 16 | 15 | 6 | — | — | — | — |
| knight | Legendary | 49 | 8 | 25.0 | 23.5 | 8 | 8 | 5 | 0 | 0 | 0 | 0 |
| knight | Super | 25 | 16 | 25.0 | 25 | 16 | 16 | 16 | — | — | — | — |
| knight | Super | 49 | 8 | 49.0 | 49 | 8 | 8 | 8 | 8 | 8 | 8 | 8 |
| knight | K.A.R.L. | 25 | 16 | 25.0 | 25 | 16 | 16 | 16 | — | — | — | — |
| knight | K.A.R.L. | 49 | 8 | 49.0 | 49 | 8 | 8 | 8 | 8 | 8 | 8 | 8 |
| barbarian | Rare | 25 | 16 | 12.0 | 12.19 | 8 | 0 | 0 | — | — | — | — |
| barbarian | Legendary | 25 | 16 | 25.0 | 25 | 16 | 16 | 16 | — | — | — | — |
| barbarian | Legendary | 49 | 8 | 49.0 | 47.5 | 8 | 8 | 8 | 8 | 8 | 7 | 6 |
| barbarian | Super | 25 | 16 | 25.0 | 25 | 16 | 16 | 16 | — | — | — | — |
| barbarian | Super | 49 | 8 | 49.0 | 49 | 8 | 8 | 8 | 8 | 8 | 8 | 8 |
| barbarian | K.A.R.L. | 25 | 16 | 25.0 | 25 | 16 | 16 | 16 | — | — | — | — |
| barbarian | K.A.R.L. | 49 | 8 | 49.0 | 49 | 8 | 8 | 8 | 8 | 8 | 8 | 8 |
| amazon | Rare | 25 | 16 | 12.0 | 12.56 | 8 | 0 | 0 | — | — | — | — |
| amazon | Legendary | 25 | 16 | 25.0 | 25 | 16 | 16 | 16 | — | — | — | — |
| amazon | Legendary | 49 | 8 | 48.5 | 47 | 8 | 8 | 8 | 8 | 8 | 8 | 4 |
| amazon | Super | 25 | 16 | 25.0 | 25 | 16 | 16 | 16 | — | — | — | — |
| amazon | Super | 49 | 8 | 49.0 | 49 | 8 | 8 | 8 | 8 | 8 | 8 | 8 |
| amazon | K.A.R.L. | 25 | 16 | 25.0 | 25 | 16 | 16 | 16 | — | — | — | — |
| amazon | K.A.R.L. | 49 | 8 | 49.0 | 49 | 8 | 8 | 8 | 8 | 8 | 8 | 8 |
| necromancer | Rare | 25 | 16 | 13.0 | 12.38 | 9 | 0 | 0 | — | — | — | — |
| necromancer | Legendary | 25 | 16 | 25.0 | 25 | 16 | 16 | 16 | — | — | — | — |
| necromancer | Legendary | 49 | 8 | 36.0 | 37.12 | 8 | 8 | 8 | 7 | 4 | 2 | 0 |
| necromancer | Super | 25 | 16 | 25.0 | 25 | 16 | 16 | 16 | — | — | — | — |
| necromancer | Super | 49 | 8 | 49.0 | 49 | 8 | 8 | 8 | 8 | 8 | 8 | 8 |
| necromancer | K.A.R.L. | 25 | 16 | 25.0 | 25 | 16 | 16 | 16 | — | — | — | — |
| necromancer | K.A.R.L. | 49 | 8 | 49.0 | 49 | 8 | 8 | 8 | 8 | 8 | 8 | 8 |

## Common weapon coverage

Four seeds per legal class and hand, without other purchases outside the dungeon. The default primary remains when testing an off-hand. This is a coverage check, too small to rank individual items.

| Class | Hand | Designs | Runs | Mean floor | Boss 6 clears |
| --- | --- | --- | --- | --- | --- |
| knight | Main | 32 | 128 | 7.02 | 109 |
| knight | Off | 8 | 32 | 6.97 | 23 |
| barbarian | Main | 40 | 160 | 6.43 | 101 |
| barbarian | Off | 40 | 160 | 7.14 | 140 |
| amazon | Main | 32 | 128 | 6.75 | 91 |
| amazon | Off | 8 | 32 | 7.03 | 28 |
| necromancer | Main | 32 | 128 | 7.16 | 114 |
| necromancer | Off | 8 | 32 | 7.28 | 30 |

## Reproduction

Node 24, fixed 60 Hz, automatic dice and workshop plan. Every case starts fresh with identical seed numbers. The baseline disables only the new early stop. Runs stop at defeat or floor 13 unless a higher cap is listed. A capped floor is a lower bound. The field harness logs one JSON object per run including first-shot traces for the doorway comparisons. The suite covers representative combinations, not every possible loadout.

```sh
node tests/doorway.mjs
node tests/arena-tonic.mjs
node tests/field.mjs before 48 > before.jsonl
node tests/field.mjs after 48 > after.jsonl
node tests/field.mjs holdout-old 144 > holdout-old.jsonl
node tests/field.mjs holdout-new 144 > holdout-new.jsonl
node tests/field.mjs builds 16 > builds.jsonl
node tests/field.mjs weapons 4 > weapons.jsonl
node tests/field.mjs deep 8 > deep.jsonl
```

Completed 3904 simulations including the deeper replays, excluding the rejected trial.
