# Hollow Dice campaign and movement tests

## Player builds

Mean floor reached with automatic dice and shop purchases. All ten items were +10.

| Build | Previous game, seeds 101–108 | New game, same seeds | New game, seeds 301–316 | Fresh range |
|---|---:|---:|---:|---:|
| Amazon | 43.1 | 23.6 | 24.5 | 19–32 |
| Barbarian | 75.8 | 29.9 | 27.8 | 20–39 |

The Amazon had Epic Falcon Crest, Emberstring, Spider Silk and Glacier Quiver, a Legendary Amber Seal, rank 1 Thteve and no mastery. The Barbarian had Epic Hawk Mask, Spider Silk and Siege Cleaver, Legendary Bloodied Axe and Amber Seal, rank 2 Lord Gary, War Cry 1 and Echo 1. The previous Barbarian test stopped at 100 for one seed. These are small samples. A floor reached includes a defeat on that floor.

## Fresh seeds

Each row uses one representative set per class across 16 seeds. The first two rows use unenhanced equipment, no mastery and rank 1 Thteve. The rest use +10 equipment, both skills at rank 3 and rank 3 Lord Gary. Targets are approximate progression goals. The simulation stops on reaching floor 67 so deep averages are lower bounds.

| Equipment | Target | Knight | Amazon | Barbarian | Necromancer | Mean |
|---|---:|---:|---:|---:|---:|---:|
| Common | 6–9 | 8.8 | 9.0 | 8.6 | 9.2 | 8.9 |
| Uncommon | 9–12 | 8.9 | 9.8 | 8.6 | 8.8 | 9.0 |
| Common +10 | 6–9 | 10.6 | 11.1 | 10.4 | 11.4 | 10.9 |
| Uncommon +10 | 9–12 | 11.5 | 12.4 | 11.9 | 12.6 | 12.1 |
| Rare +10 | 12–18 | 14.2 | 17.6 | 15.1 | 18.1 | 16.2 |
| Epic +10 | 18–24 | 18.2 | 26.9 | 25.9 | 23.9 | 23.7 |
| Legendary +10 | 24–36 | 24.2 | 32.8 | 32.6 | 28.2 | 29.5 |
| Super Legendary +10 | 42–60+ | 59.4 | 65.4 | 60.5 | 61.2 | 61.6 |

Of the 64 Super Legendary runs, 47 cleared the Hollow God and 11 reached the test limit. The Amazon led in this sample. Epic Amazon and Barbarian sets ran beyond the target, and the Knight trailed both. Early Common and Uncommon sets overlapped. More loadouts and seeds would help separate class strength from individual equipment effects.

## Movement

In a controlled 20-second melee duel with extra HP on both sides, the Knight and Barbarian each moved five times, avoided four swings and took 13 hits. The Amazon and Necromancer each moved six times, avoided five swings and took 11 hits. Every class avoided a test projectile while ready and took damage on cooldown. These counts describe this duel only.

Run from the repository root with Node.js. Each campaign command prints JSON lines. The simulator uses 60 ticks per second and fails if any floor exceeds ten simulated minutes.

```sh
node tests/campaign.mjs 101 8 player
node tests/campaign.mjs 301 16
node tests/campaign.mjs 301 16 early
node tests/footwork.mjs
node tests/depths.mjs
```
