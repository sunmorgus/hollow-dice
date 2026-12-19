# Hollow Dice progression — issues #10 and #11

## Method

The first 512 runs use seeds 1–16 for each class and scenario. Another 256 use seeds 17–48 for the two Legendary class builds with and without mastery. One tick lasts 1/60 second. Auto Roll handles combat. The default workshop uses workshopPlan. Guard buys health, defense and attack once each when affordable. The cap is arrival on 19, so a median of 19 is a lower bound. No simulation timed out. The game uses a seeded stream, so changing player actions can change later rolls.

```sh
for c in knight amazon barbarian necromancer; do
  for s in bare epic mid high max offense guard master; do
    node tests/depth.mjs "$c" "$s" 16 1
  done
  for s in max master; do
    node tests/depth.mjs "$c" "$s" 32 17
  done
done
```

Bare has empty slots. Epic, mid and high use Epic class gear at +0, +5 and +10. Max, offense, guard and master use Legendary +10. Offense swaps the class loadout for a basic class weapon (Dawn for Knight), Silk, Hawk and Might. Master adds both rank 3 branches to max. Exact item IDs are in the script.

## Matched sample

Each boss column shows the percentage of all 16 runs arriving / clearing. Clearing requires reaching the next floor. Cap counts runs reaching 19. Gold excludes salvage proceeds. Scrap is the potential if every drop were salvaged.

| Class | Scenario | Median | 12 arrive / clear | 18 arrive / clear | Cap | Mean gold | Mean scrap |
|---|---|---:|---:|---:|---:|---:|---:|
| amazon | bare | 6 | 0.0% / 0.0% | 0.0% / 0.0% | 0 | 287.9 | 6.3 |
| amazon | epic | 10 | 0.0% / 0.0% | 0.0% / 0.0% | 0 | 575.1 | 14.9 |
| amazon | mid | 12 | 50.0% / 50.0% | 0.0% / 0.0% | 0 | 846.8 | 18.6 |
| amazon | high | 18 | 100.0% / 100.0% | 50.0% / 50.0% | 8 | 1311.2 | 29.3 |
| amazon | max | 19 | 100.0% / 100.0% | 68.8% / 68.8% | 11 | 1913.5 | 30.8 |
| amazon | offense | 17 | 100.0% / 100.0% | 43.8% / 43.8% | 7 | 1833.2 | 30.1 |
| amazon | guard | 19 | 100.0% / 100.0% | 56.2% / 56.2% | 9 | 1868.6 | 30.2 |
| amazon | master | 19 | 100.0% / 100.0% | 87.5% / 87.5% | 14 | 1996.0 | 36.8 |
| barbarian | bare | 6 | 0.0% / 0.0% | 0.0% / 0.0% | 0 | 300.1 | 6.8 |
| barbarian | epic | 10 | 0.0% / 0.0% | 0.0% / 0.0% | 0 | 556.5 | 15.1 |
| barbarian | mid | 11 | 37.5% / 37.5% | 0.0% / 0.0% | 0 | 772.8 | 17.5 |
| barbarian | high | 16.5 | 100.0% / 100.0% | 31.2% / 31.2% | 5 | 1278.1 | 32.5 |
| barbarian | max | 19 | 100.0% / 100.0% | 56.2% / 56.2% | 9 | 1913.2 | 34.8 |
| barbarian | offense | 16.5 | 100.0% / 100.0% | 37.5% / 31.2% | 5 | 1805.9 | 31.6 |
| barbarian | guard | 19 | 100.0% / 100.0% | 62.5% / 56.2% | 9 | 1923.4 | 30.6 |
| barbarian | master | 19 | 100.0% / 100.0% | 87.5% / 87.5% | 14 | 1987.1 | 36.8 |
| knight | bare | 7 | 0.0% / 0.0% | 0.0% / 0.0% | 0 | 322.9 | 8.5 |
| knight | epic | 11 | 25.0% / 18.8% | 0.0% / 0.0% | 0 | 722.1 | 17.6 |
| knight | mid | 14 | 87.5% / 87.5% | 0.0% / 0.0% | 0 | 1025.6 | 26.9 |
| knight | high | 19 | 100.0% / 100.0% | 75.0% / 75.0% | 12 | 1412.4 | 29.3 |
| knight | max | 19 | 100.0% / 100.0% | 93.8% / 93.8% | 15 | 1998.4 | 30.9 |
| knight | offense | 17.5 | 100.0% / 100.0% | 50.0% / 43.8% | 7 | 1845.2 | 31.0 |
| knight | guard | 19 | 100.0% / 100.0% | 75.0% / 75.0% | 12 | 1980.9 | 32.1 |
| knight | master | 19 | 100.0% / 100.0% | 93.8% / 93.8% | 15 | 2012.0 | 30.9 |
| necromancer | bare | 7 | 0.0% / 0.0% | 0.0% / 0.0% | 0 | 328.7 | 10.4 |
| necromancer | epic | 9.5 | 0.0% / 0.0% | 0.0% / 0.0% | 0 | 539.9 | 13.5 |
| necromancer | mid | 11 | 37.5% / 37.5% | 0.0% / 0.0% | 0 | 759.4 | 17.1 |
| necromancer | high | 16.5 | 100.0% / 100.0% | 43.8% / 43.8% | 7 | 1302.6 | 28.1 |
| necromancer | max | 18 | 100.0% / 100.0% | 50.0% / 50.0% | 8 | 1898.7 | 28.8 |
| necromancer | offense | 19 | 100.0% / 100.0% | 62.5% / 62.5% | 10 | 1935.2 | 31.6 |
| necromancer | guard | 17 | 100.0% / 100.0% | 31.2% / 31.2% | 5 | 1812.1 | 29.1 |
| necromancer | master | 19 | 100.0% / 100.0% | 87.5% / 87.5% | 14 | 1986.0 | 32.6 |

## Mastery check, seeds 1–48

Each pair shows arrivals / clears out of 48. Floor 18 clears are also cap hits.

| Class | 12 baseline | 12 trained | 18 baseline | 18 trained |
|---|---:|---:|---:|---:|
| Knight | 48 / 48 | 48 / 48 | 44 / 44 | 46 / 45 |
| Amazon | 48 / 48 | 48 / 48 | 32 / 32 | 44 / 44 |
| Barbarian | 48 / 48 | 48 / 48 | 29 / 29 | 40 / 40 |
| Necromancer | 47 / 47 | 48 / 48 | 26 / 26 | 40 / 40 |

The main pressure is getting to 18. Almost everyone who reaches that boss beats it. Knight has little headroom. Recheck beyond 19 before increasing its defenses. Defensive workshop shopping hurt the Knight and Necromancer in the smaller sample. Offense helped Necromancer but cost the other three classes clears.

## Enhancement pace

Costs are cumulative from +0. Estimates use pooled means across the four classes for each fixed loadout. Assume a player salvages half the drop value, spends all combat gold on enhancements and already owns the gear. Each cell gives runs for one item / four items, rounding up the slower resource. This excludes rarity costs, salvage gold, luck and equipment kept for other builds.

| Milestone | Gold / scrap per item | Gold / scrap for four | Bare earnings | Epic +0 earnings | Epic +5 earnings | Epic +10 earnings |
|---|---:|---:|---:|---:|---:|---:|
| +3 | 255 / 4 | 1020 / 16 | 1 / 4 | 1 / 3 | 1 / 2 | 1 / 2 |
| +6 | 735 / 12 | 2940 / 48 | 3 / 12 | 2 / 7 | 2 / 5 | 1 / 4 |
| +10 | 1725 / 30 | 6900 / 120 | 8 / 30 | 4 / 16 | 3 / 12 | 3 / 9 |

Scrap limits these scenarios. Clearing 12 with Epic +5 varies from 6/16 to 14/16. At Epic +10 every class cleared it on every sampled seed. The resulting higher drop income accelerates the remaining upgrades. A separate class currency avoids competing for scrap. Award 1 XP per cleared floor starting with 10, settled on defeat. At a repeated floor 15 defeat, the first rank takes two runs and all six ranks take 34 runs (10 + 25 + 50 per path). A floor 18 defeat pays 8 XP. Class XP stays with that hero. Forfeits pay nothing.

