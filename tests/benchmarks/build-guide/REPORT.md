# Equipment build benchmark report

Game source revision: [c0683a5](https://github.com/sunmorgus/hollow-dice/commit/c0683a575b89dd9430c11d7ddc84ef4434da9ebb). Every recorded game-module hash is checked against that commit; later working-tree changes are not part of these measurements.

Each candidate uses 100 seeds (1001–1100) per stage, starting on floor 1 at 60 simulation ticks per second. All five equipment slots are filled. Auto Roll, Auto Potion and the game’s automatic workshop plan are enabled. No potions are supplied at entry; naturally found potions, tonics, puzzle rewards and other run rewards remain enabled. Dropped equipment is not equipped during a run. Each seed starts from a fresh profile, so no XP, gold or other rewards carry between runs.

| Stage | Gear | Mastery | Pet | Stop condition |
| --- | --- | --- | --- | --- |
| Rare | All Rare, +0 | Both branches rank 0; no advanced skill | Untrained Thteve | Defeat or entry to floor 19 |
| Epic | All Epic, +10 | Both branches rank 3; advanced skill unlocked | Rank 1 Thteve | Defeat or entry to floor 37 |

Mean floor reached counts a death on that floor; it does not mean that floor was cleared. A boss clear means reaching the following floor, including any deaths before the boss in the denominator. Runs stopped at the floor cap contribute the cap to the mean, making capped means lower bounds on unrestricted depth. Comparisons use the same initial seeds, but gear changes how random events unfold; they do not force identical combat rolls. Clear-time averages, where reported, include only successful runs.

## Reading the comparisons

There are four preselected candidates per class: the original guide’s two builds plus two alternatives. All four are evaluated on every seed, with no equipment tuning after viewing these results. Selection uses observed mean floor reached, with the two stage winners retained; if one build wins both stages, its Epic runner-up supplies the second recommendation. Rankings and intervals are descriptive results on this sample, not independent validation of an optimized build. No gameplay balance was changed.

Clear rates show Wilson 95% intervals. Mean-floor intervals use mean ± 1.96 standard errors of the capped observations. Intervals are not adjusted for comparing multiple candidates, and small gaps should not be treated as reliable wins. The seed lists and individual outcomes are included in the JSON files.

## Knight

| Build | Weapon | Chest | Helm | Ring | Shield |
| --- | --- | --- | --- | --- | --- |
| Prayer sustain | Mercy’s Edge | Chapel Guard | Sentinel’s Visor | Band of Grace | Sun Disc |
| Fast attacker | Thorn Rapier | Spider Silk | Scout’s Hood | Ring of Haste | Iron Buckler |
| Balanced offense | Dawnblade | Bastion Plate | Hawk Mask | Ring of Haste | Tower Shield |
| Recovery fighter | Thorn Rapier | Bastion Plate | Reliquary Helm | Ring of Haste | Mirror Guard |

### Rare

| Build | Mean floor (95% interval) | Floor 6 clear | Floor 12 clear (95% interval) | At cap | Mean seconds to clear floor 12, successes only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fast attacker | 12.49 (12.13–12.85) | 100% | 57% (47%–66%) | 1/100 | 647.5 |
| Recovery fighter | 12.07 (11.73–12.41) | 100% | 48% (38%–58%) | 0/100 | 665.2 |
| Balanced offense | 10.36 (10.22–10.50) | 100% | 2% (1%–7%) | 0/100 | 659.5 |
| Prayer sustain | 9.75 (9.59–9.91) | 100% | 1% (0%–5%) | 0/100 | 732.9 |

Observed leader versus runner-up: **Fast attacker** versus **Recovery fighter**, paired mean-floor difference **0.42** (approximate 95% interval 0.13–0.71). This unadjusted interval excludes zero; the comparison still needs confirmation on fresh seeds.

[Individual runs and source hashes](knight-rare.json).

### Epic

| Build | Mean floor (95% interval) | Floor 6 clear | Floor 24 clear (95% interval) | At cap | Mean seconds to clear floor 24, successes only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fast attacker | 29.79 (28.82–30.76) | 100% | 83% (74%–89%) | 17/100 | 1475.4 |
| Recovery fighter | 27.67 (26.85–28.49) | 100% | 80% (71%–87%) | 5/100 | 1506.4 |
| Balanced offense | 21.23 (20.76–21.70) | 100% | 9% (5%–16%) | 0/100 | 1514.6 |
| Prayer sustain | 20.49 (20.00–20.98) | 100% | 7% (3%–14%) | 0/100 | 1599.4 |

Observed leader versus runner-up: **Fast attacker** versus **Recovery fighter**, paired mean-floor difference **2.12** (approximate 95% interval 1.34–2.90). This unadjusted interval excludes zero; the comparison still needs confirmation on fresh seeds.

[Individual runs and source hashes](knight-epic.json).

## Amazon

| Build | Weapon | Chest | Helm | Ring | Quiver |
| --- | --- | --- | --- | --- | --- |
| Multishot explosions | Storm Recurve | Spider Silk | Hawk Mask | Ring of Haste | Rupture Split Quiver |
| Fire arrows | Ashfall | Wildfire Hide | Cinder Hood | Sparkcoil | Cinder Quiver |
| Armored frost archer | Storm Recurve | Bastion Plate | Falcon Crest | Ring of Haste | Glacier Quiver |
| Tonic frost archer | Windrunner | Spider Silk | Falcon Crest | Amber Seal | Glacier Quiver |

### Rare

| Build | Mean floor (95% interval) | Floor 6 clear | Floor 12 clear (95% interval) | At cap | Mean seconds to clear floor 12, successes only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Armored frost archer | 14.37 (13.98–14.76) | 100% | 87% (79%–92%) | 4/100 | 646.0 |
| Tonic frost archer | 12.05 (11.70–12.40) | 100% | 45% (36%–55%) | 0/100 | 647.5 |
| Multishot explosions | 11.79 (11.48–12.10) | 100% | 39% (30%–49%) | 0/100 | 631.7 |
| Fire arrows | 9.88 (9.69–10.07) | 100% | 3% (1%–8%) | 0/100 | 661.1 |

Observed leader versus runner-up: **Armored frost archer** versus **Tonic frost archer**, paired mean-floor difference **2.32** (approximate 95% interval 1.92–2.72). This unadjusted interval excludes zero; the comparison still needs confirmation on fresh seeds.

[Individual runs and source hashes](amazon-rare.json).

### Epic

| Build | Mean floor (95% interval) | Floor 6 clear | Floor 24 clear (95% interval) | At cap | Mean seconds to clear floor 24, successes only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Armored frost archer | 37.00 (37.00–37.00) | 100% | 100% (96%–100%) | 100/100 | 1406.9 |
| Multishot explosions | 36.94 (36.82–37.00) | 100% | 100% (96%–100%) | 99/100 | 1373.3 |
| Tonic frost archer | 36.83 (36.61–37.00) | 100% | 100% (96%–100%) | 97/100 | 1437.4 |
| Fire arrows | 22.25 (21.55–22.95) | 100% | 30% (22%–40%) | 0/100 | 1410.3 |

Observed leader versus runner-up: **Armored frost archer** versus **Multishot explosions**, paired mean-floor difference **0.06** (approximate 95% interval -0.06–0.18). This interval includes zero; the sample does not clearly separate them.

[Individual runs and source hashes](amazon-epic.json).

## Barbarian

| Build | Weapon | Chest | Helm | Ring | Off-hand |
| --- | --- | --- | --- | --- | --- |
| Accurate dual wield | Wolfbite | Ranger’s Coat | Scout’s Hood | Ring of Haste | Hook Axe |
| Extended Shout | Thunderhead | Bear Mantle | Tusk Mask | Fury Knot | Storm Hatchet |
| Balanced dual wield | Wolfbite | Bastion Plate | Hawk Mask | Ring of Haste | Thunderhead |
| Tonic dual wield | Bloodied Axe | Spider Silk | Hawk Mask | Amber Seal | Siege Cleaver |

### Rare

| Build | Mean floor (95% interval) | Floor 6 clear | Floor 12 clear (95% interval) | At cap | Mean seconds to clear floor 12, successes only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Accurate dual wield | 12.28 (11.92–12.64) | 100% | 46% (37%–56%) | 1/100 | 627.7 |
| Balanced dual wield | 10.19 (9.96–10.42) | 100% | 5% (2%–11%) | 0/100 | 657.5 |
| Tonic dual wield | 10.18 (9.91–10.45) | 100% | 6% (3%–12%) | 0/100 | 672.7 |
| Extended Shout | 9.59 (9.39–9.79) | 100% | 0% (0%–4%) | 0/100 | — |

Observed leader versus runner-up: **Accurate dual wield** versus **Balanced dual wield**, paired mean-floor difference **2.09** (approximate 95% interval 1.80–2.38). This unadjusted interval excludes zero; the comparison still needs confirmation on fresh seeds.

[Individual runs and source hashes](barbarian-rare.json).

### Epic

| Build | Mean floor (95% interval) | Floor 6 clear | Floor 24 clear (95% interval) | At cap | Mean seconds to clear floor 24, successes only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Accurate dual wield | 35.53 (34.96–36.10) | 100% | 100% (96%–100%) | 73/100 | 1485.8 |
| Tonic dual wield | 29.17 (28.18–30.16) | 100% | 83% (74%–89%) | 18/100 | 1524.4 |
| Balanced dual wield | 28.46 (27.51–29.41) | 100% | 78% (69%–85%) | 9/100 | 1524.9 |
| Extended Shout | 28.34 (27.37–29.31) | 100% | 81% (72%–87%) | 13/100 | 1513.6 |

Observed leader versus runner-up: **Accurate dual wield** versus **Tonic dual wield**, paired mean-floor difference **6.36** (approximate 95% interval 5.50–7.22). This unadjusted interval excludes zero; the comparison still needs confirmation on fresh seeds.

[Individual runs and source hashes](barbarian-epic.json).

## Necromancer

| Build | Weapon | Chest | Helm | Ring | Tome |
| --- | --- | --- | --- | --- | --- |
| Minion commander | Marrow Wand | Grave Shroud | Lich’s Cowl | Pact Seal | Glacier Tome |
| Direct-damage caster | Hexfire Staff | Spider Silk | Hawk Mask | Ring of Haste | Cinder Tome |
| Armored minion hybrid | Hexfire Staff | Bastion Plate | Lich’s Cowl | Pact Seal | Glacier Tome |
| Tonic caster | Hexfire Staff | Bastion Plate | Hawk Mask | Amber Seal | Cinder Tome |

### Rare

| Build | Mean floor (95% interval) | Floor 6 clear | Floor 12 clear (95% interval) | At cap | Mean seconds to clear floor 12, successes only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Direct-damage caster | 10.47 (10.34–10.60) | 100% | 3% (1%–8%) | 0/100 | 641.3 |
| Armored minion hybrid | 10.44 (10.20–10.68) | 100% | 11% (6%–19%) | 0/100 | 679.4 |
| Tonic caster | 10.38 (10.21–10.55) | 100% | 4% (2%–10%) | 0/100 | 641.4 |
| Minion commander | 10.12 (9.91–10.33) | 100% | 4% (2%–10%) | 0/100 | 667.8 |

Observed leader versus runner-up: **Direct-damage caster** versus **Armored minion hybrid**, paired mean-floor difference **0.03** (approximate 95% interval -0.19–0.25). This interval includes zero; the sample does not clearly separate them.

[Individual runs and source hashes](necromancer-rare.json).

### Epic

| Build | Mean floor (95% interval) | Floor 6 clear | Floor 24 clear (95% interval) | At cap | Mean seconds to clear floor 24, successes only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Direct-damage caster | 27.12 (26.37–27.87) | 100% | 79% (70%–86%) | 3/100 | 1405.6 |
| Minion commander | 26.41 (25.64–27.18) | 100% | 75% (66%–82%) | 2/100 | 1456.4 |
| Armored minion hybrid | 26.37 (25.54–27.20) | 100% | 68% (58%–76%) | 1/100 | 1458.5 |
| Tonic caster | 25.89 (25.03–26.75) | 100% | 61% (51%–70%) | 5/100 | 1438.4 |

Observed leader versus runner-up: **Direct-damage caster** versus **Minion commander**, paired mean-floor difference **0.71** (approximate 95% interval -0.15–1.57). This interval includes zero; the sample does not clearly separate them.

[Individual runs and source hashes](necromancer-epic.json).

## Druid

| Build | Weapon | Chest | Helm | Ring | Focus |
| --- | --- | --- | --- | --- | --- |
| Howl shield stacker | Wildwood | Living Leafmail | Pelt of the Stag | Groveheart Band | Glacier Focus |
| Fast nature caster | Sunbranch | Spider Silk | Mossweaver Hood | Ring of Haste | Cinder Wildstone |
| Howl and fire hybrid | Rootcaller | Living Leafmail | Pelt of the Stag | Ring of Haste | Cinder Focus |
| Tonic frost caster | Sunbranch | Bastion Plate | Hawk Mask | Amber Seal | Glacier Focus |

### Rare

| Build | Mean floor (95% interval) | Floor 6 clear | Floor 12 clear (95% interval) | At cap | Mean seconds to clear floor 12, successes only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fast nature caster | 11.85 (11.55–12.15) | 100% | 41% (32%–51%) | 0/100 | 641.3 |
| Tonic frost caster | 11.38 (11.07–11.69) | 100% | 28% (20%–37%) | 0/100 | 700.2 |
| Howl shield stacker | 10.29 (10.06–10.52) | 100% | 7% (3%–14%) | 0/100 | 699.4 |
| Howl and fire hybrid | 10.15 (10.03–10.27) | 100% | 1% (0%–5%) | 0/100 | 688.6 |

Observed leader versus runner-up: **Fast nature caster** versus **Tonic frost caster**, paired mean-floor difference **0.47** (approximate 95% interval 0.15–0.79). This unadjusted interval excludes zero; the comparison still needs confirmation on fresh seeds.

[Individual runs and source hashes](druid-rare.json).

### Epic

| Build | Mean floor (95% interval) | Floor 6 clear | Floor 24 clear (95% interval) | At cap | Mean seconds to clear floor 24, successes only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tonic frost caster | 31.34 (30.46–32.22) | 100% | 93% (86%–97%) | 25/100 | 1516.1 |
| Fast nature caster | 28.63 (27.70–29.56) | 100% | 83% (74%–89%) | 9/100 | 1444.9 |
| Howl shield stacker | 26.37 (25.56–27.18) | 100% | 72% (63%–80%) | 1/100 | 1558.0 |
| Howl and fire hybrid | 22.40 (21.77–23.03) | 100% | 27% (19%–36%) | 0/100 | 1476.8 |

Observed leader versus runner-up: **Tonic frost caster** versus **Fast nature caster**, paired mean-floor difference **2.71** (approximate 95% interval 1.65–3.77). This unadjusted interval excludes zero; the comparison still needs confirmation on fresh seeds.

[Individual runs and source hashes](druid-epic.json).

## Reproduce

From the repository root, run the following for each class: `knight`, `amazon`, `barbarian`, `necromancer`, `druid`.

```sh
node tests/build-guide-benchmark.mjs knight rare 100 1001 > tests/benchmarks/build-guide/knight-rare.json
node tests/build-guide-benchmark.mjs knight epic 100 1001 > tests/benchmarks/build-guide/knight-epic.json
```

After all ten JSON files have been regenerated:

```sh
node tests/build-guide-report.mjs
```

The runner validates class and slot restrictions, requires five equipped pieces, and fails if a floor exceeds ten simulated minutes. Each JSON records SHA-256 hashes of the benchmark runner and all game JavaScript modules. The report generator checks matching source hashes, the recorded engine revision, sample sizes, unique sequential seeds and aggregate results before writing the documentation. To reproduce this archived report, use the recorded game source revision with these benchmark scripts. When intentionally benchmarking a newer engine, update the report generator’s engine revision after rerunning every case.
