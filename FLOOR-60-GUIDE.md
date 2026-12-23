# A build for clearing floor 60

## Recommended target: Amazon

This exact setup cleared floor 60 and entered floor 61 in **100/100 fresh-seed runs** (100.0%; Wilson 95% interval 96.3%–100.0%). It also cleared all 12 screening seeds. This demonstrates a viable build under the conditions below; it does not guarantee every run or prove it is the strongest possible build.

**Every piece is Super Legendary and enhanced to +10.**

| Slot | Item |
| --- | --- |
| Weapon | Eye of the Storm +10 |
| Chest | Last Citadel +10 |
| Helm | Starwatch +10 |
| Ring | Hourglass of Eternity +10 |
| Quiver | Hydra’s Fang +10 |

- **Mastery:** Split shot rank 3 and Wildfire rank 3, with Decoy unlocked.
- **Pet:** Lord Gary, rank 3.
- **Controls:** Auto Roll and Auto Potion on; use the game’s automatic workshop purchases.
- **Starting supplies:** No prepared potions. Chest tonics and naturally found potions remain enabled.

Eye of the Storm and Hydra’s Fang provide multishot and damage, Last Citadel supplies HP and shield, Starwatch adds accuracy and critical bonuses, and Hourglass of Eternity adds speed and attack. Multishot helps clear groups; its extra arrow requires a second target and does not double attacks against the lone Hollow God.

### Getting the equipment

All five Amazon pieces have a forge path:

| Legendary design, enhanced to +10 | Super Legendary result |
| --- | --- |
| Storm Recurve | Eye of the Storm |
| Viper Quiver | Hydra’s Fang |
| Bastion Plate | Last Citadel |
| Hawk Mask | Starwatch |
| Ring of Haste | Hourglass of Eternity |

Each ascension requires forge rank 5 (120 forge XP), a Legendary +10 copy, **100,000 gold and 2,500 scrap**. The five ascensions total **500,000 gold and 12,500 scrap**, excluding the cost of obtaining and enhancing the Legendary pieces. The resulting Super Legendaries retain their enhancements. K.A.R.L. is not needed for this recommendation.

## Alternative: Barbarian with two K.A.R.L.s

This setup cleared floor 60 in **100/100 fresh-seed runs** (100.0%; Wilson 95% interval 96.3%–100.0%).

| Slot | Item |
| --- | --- |
| Weapon | K.A.R.L. +10 |
| Chest | Last Citadel +10 |
| Helm | Starwatch +10 |
| Ring | Hourglass of Eternity +10 |
| Off-hand | K.A.R.L. +10 |

Use War cry rank 3, Echo rank 3, Whirlwind unlocked, and rank 3 Lord Gary. The controls, workshop policy and starting supplies match the Amazon test. **Two owned copies of K.A.R.L. are required.** K.A.R.L. has no forge path and must drop, making this a harder collection target.

## Validation results

The two candidates were chosen after the small screening batch: a fully forgeable Amazon and a promising double-K.A.R.L. alternative. Their gear and training were held fixed during validation. Validation uses 100 different seeds per build (20001–20100), with no overlap with screening (10001–10012).

| Build | Cleared floor 60 | Reached floor 60 | Mean simulated minutes to clear, successes only |
| --- | ---: | ---: | ---: |
| amazon-storm | 100/100 | 100/100 | 60.0 |
| barbarian-double-karl | 100/100 | 100/100 | 65.8 |

The simulation runs from **floor 1** at 60 ticks per second and stops at defeat or entry to floor 61. There is no region skip or artificial HP/damage boost. The profile begins with the stated equipment, +10 enhancements, both mastery branches at rank 3, the advanced skill unlocked, and the selected pet at rank 3. Natural rewards are enabled, but equipment drops are not equipped mid-run and rewards do not carry between seeds. Workshop purchases use the game’s `workshopPlan` function at every shop. Mean clear time is simulated game time, not benchmark execution time or a guarantee of wall-clock play time.

These results measure a floor-60 clear, not survival throughout Nightmare after floor 60. The earlier [Rare/Epic guide](BUILD-GUIDE.md) stopped well below this target; its floor-capped rankings should not be used as floor-60 evidence.

## Screening results

Each candidate used 12 seeds (10001–10012). These small samples identify candidates for further testing, not reliable rankings between builds that all cleared.

| Candidate | Class | Pet, rank 3 | Floor 60 clears | Equipment, Weapon / Chest / Helm / Ring / Secondary |
| --- | --- | --- | ---: | --- |
| amazon-frost | amazon | Lord Gary | 12/12 | Eye of the Storm / Last Citadel / Starwatch / Hourglass of Eternity / Glacier Quiver |
| amazon-karl | amazon | Lord Gary | 12/12 | K.A.R.L. / Last Citadel / Starwatch / Hourglass of Eternity / Hydra’s Fang |
| amazon-storm-guard | amazon | Thteve | 12/12 | Eye of the Storm / Last Citadel / Starwatch / Hourglass of Eternity / Hydra’s Fang |
| amazon-storm | amazon | Lord Gary | 12/12 | Eye of the Storm / Last Citadel / Starwatch / Hourglass of Eternity / Hydra’s Fang |
| barbarian-double-karl | barbarian | Lord Gary | 12/12 | K.A.R.L. / Last Citadel / Starwatch / Hourglass of Eternity / K.A.R.L. |
| barbarian-karl | barbarian | Lord Gary | 12/12 | K.A.R.L. / Last Citadel / Starwatch / Hourglass of Eternity / Worldbreaker |
| barbarian-wolf | barbarian | Lord Gary | 11/12 | Fenrir’s Maw / Last Citadel / Starwatch / Hourglass of Eternity / Worldbreaker |
| druid-karl | druid | Lord Gary | 8/12 | K.A.R.L. / Last Citadel / Starwatch / Hourglass of Eternity / Cinder Focus |
| knight-sun | knight | Lord Gary | 11/12 | Sunfall / Last Citadel / Starwatch / Hourglass of Eternity / Winterhold |
| necromancer-soul | necromancer | Lord Gary | 12/12 | Soulfire / Last Citadel / Starwatch / Hourglass of Eternity / Book of Endless Winter |

Screening equipment is +10 throughout. All listed pieces are Super Legendary except Glacier Quiver and Cinder Focus, which are Legendary. These substitutions have no Super Legendary version.

## Sources and reproduction

The measured game source is [2358304](https://github.com/sunmorgus/hollow-dice/commit/2358304551e9e5039b86fb9304d644b130040812). [Raw screening and validation results](tests/benchmarks/floor-60/) include every seed, outcome, final HP, timing, configuration and SHA-256 source hashes. The report generator checks these hashes against the recorded engine revision, verifies loadouts and outcomes, and checks that validation seeds do not overlap screening.

With the recorded game source and these benchmark scripts, run:

```sh
node tests/floor-60-builds.mjs amazon-storm 100 20001 > tests/benchmarks/floor-60/validation-amazon-storm.json
node tests/floor-60-builds.mjs barbarian-double-karl 100 20001 > tests/benchmarks/floor-60/validation-barbarian-double-karl.json
node tests/floor-60-report.mjs
```

To reproduce an individual screening file, run `node tests/floor-60-builds.mjs <candidate> 12 10001` and redirect stdout to `tests/benchmarks/floor-60/screen-<candidate>.json` for each candidate above. `all` runs all candidates in one combined report for exploration; the report generator expects the individual files. Rebenchmark substitutions and weaker training rather than assuming these success rates transfer.
