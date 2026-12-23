# Hollow Dice equipment builds

For a build tested through the Hollow God, see the [floor-60 clear guide](FLOOR-60-GUIDE.md).

Equipment recommendations based on **4000 simulated runs**, comparing four complete loadouts per class at two progression stages. The two builds below are selected by observed mean floor reached: the Rare and Epic winners, or the Epic runner-up when the same build wins both stages. These are the best observed choices among the tested candidates, not an exhaustive search of the armory.

Small differences can be sampling noise. The [full benchmark report](tests/benchmarks/build-guide/REPORT.md) includes every candidate, confidence intervals, floor caps and reproduction commands. Results apply to the specified stages; they do not establish Super Legendary rankings or performance with other pets and mastery levels.

## Knight

| Build | Weapon | Chest | Helm | Ring | Shield |
| --- | --- | --- | --- | --- | --- |
| Fast attacker | Thorn Rapier | Spider Silk | Scout’s Hood | Ring of Haste | Iron Buckler |
| Recovery fighter | Thorn Rapier | Bastion Plate | Reliquary Helm | Ring of Haste | Mirror Guard |

- **Fast attacker:** Highest observed mean floor at both stages. Stacks attack speed and accuracy, with Iron Buckler adding speed and shield damage reduction.
- **Recovery fighter:** Epic runner-up. Combines Thorn Rapier’s speed with HP, starting shield, stronger Prayer healing and tonic healing.

| Build | Rare mean floor | Rare floor 12 clear | Epic mean floor | Epic floor 24 clear |
| --- | ---: | ---: | ---: | ---: |
| Fast attacker | 12.49 | 57% | 29.79 | 83% |
| Recovery fighter | 12.07 | 48% | 27.67 | 80% |

## Amazon

| Build | Weapon | Chest | Helm | Ring | Quiver |
| --- | --- | --- | --- | --- | --- |
| Armored frost archer | Storm Recurve | Bastion Plate | Falcon Crest | Ring of Haste | Glacier Quiver |
| Multishot explosions | Storm Recurve | Spider Silk | Hawk Mask | Ring of Haste | Rupture Split Quiver |

- **Armored frost archer:** Highest observed mean floor at both stages. Combines multishot, extra Burn charges and speed with Bastion Plate’s survival stats and Freeze against regular enemies.
- **Multishot explosions:** Epic runner-up. Combines extra arrows against a second target with corpse explosions. Multishot adds no arrow against a lone boss.

| Build | Rare mean floor | Rare floor 12 clear | Epic mean floor | Epic floor 24 clear |
| --- | ---: | ---: | ---: | ---: |
| Armored frost archer | 14.37 | 87% | 37.00 | 100% |
| Multishot explosions | 11.79 | 39% | 36.94 | 100% |

The Epic results frequently reach the floor-37 cap: Armored frost archer 100/100; Multishot explosions 99/100. These measurements do not establish which build goes deepest beyond that limit.

## Barbarian

| Build | Weapon | Chest | Helm | Ring | Off-hand |
| --- | --- | --- | --- | --- | --- |
| Accurate dual wield | Wolfbite | Ranger’s Coat | Scout’s Hood | Ring of Haste | Hook Axe |
| Tonic dual wield | Bloodied Axe | Spider Silk | Hawk Mask | Amber Seal | Siege Cleaver |

- **Accurate dual wield:** Highest observed mean floor at both stages. Addresses the Barbarian’s 65% starting accuracy while adding speed and off-hand follow-ups.
- **Tonic dual wield:** Epic runner-up. Combines longer Shouts, speed, critical chance, armor penetration and stronger tonic healing.

| Build | Rare mean floor | Rare floor 12 clear | Epic mean floor | Epic floor 24 clear |
| --- | ---: | ---: | ---: | ---: |
| Accurate dual wield | 12.28 | 46% | 35.53 | 100% |
| Tonic dual wield | 10.18 | 6% | 29.17 | 83% |

The Epic results frequently reach the floor-37 cap: Accurate dual wield 73/100; Tonic dual wield 18/100. These measurements do not establish which build goes deepest beyond that limit.

## Necromancer

| Build | Weapon | Chest | Helm | Ring | Tome |
| --- | --- | --- | --- | --- | --- |
| Direct-damage caster | Hexfire Staff | Spider Silk | Hawk Mask | Ring of Haste | Cinder Tome |
| Minion commander | Marrow Wand | Grave Shroud | Lich’s Cowl | Pact Seal | Glacier Tome |

- **Direct-damage caster:** Highest observed mean floor at both stages. Combines faster armor-piercing fireballs with critical chance and additional fire damage.
- **Minion commander:** Epic runner-up. Stacks minion HP, damage and attack speed. Uncommon-or-better Pact Seal raises or fully heals the minion on boss-floor entry.

| Build | Rare mean floor | Rare floor 12 clear | Epic mean floor | Epic floor 24 clear |
| --- | ---: | ---: | ---: | ---: |
| Direct-damage caster | 10.47 | 3% | 27.12 | 79% |
| Minion commander | 10.12 | 4% | 26.41 | 75% |

The leading Necromancer builds are close: the paired mean-floor comparisons with the runner-up include zero at both stages. Treat these as alternatives, not a clear winner.

## Druid

| Build | Weapon | Chest | Helm | Ring | Focus |
| --- | --- | --- | --- | --- | --- |
| Fast nature caster | Sunbranch | Spider Silk | Mossweaver Hood | Ring of Haste | Cinder Wildstone |
| Tonic frost caster | Sunbranch | Bastion Plate | Hawk Mask | Amber Seal | Glacier Focus |

- **Fast nature caster:** Highest observed mean floor at Rare. Stacks attack speed with additional fire damage per landed hit.
- **Tonic frost caster:** Highest observed mean floor at Epic. Combines speed, critical chance, defensive armor, stronger tonic healing and Freeze against regular enemies.

| Build | Rare mean floor | Rare floor 12 clear | Epic mean floor | Epic floor 24 clear |
| --- | ---: | ---: | ---: | ---: |
| Fast nature caster | 11.85 | 41% | 28.63 | 83% |
| Tonic frost caster | 11.38 | 28% | 31.34 | 93% |

## Benchmark conditions

Each candidate uses 100 seeds (1001–1100) per stage, starting on floor 1 at 60 simulation ticks per second. All five equipment slots are filled. Auto Roll, Auto Potion and the game’s automatic workshop plan are enabled. No potions are supplied at entry; naturally found potions, tonics, puzzle rewards and other run rewards remain enabled. Dropped equipment is not equipped during a run. Each seed starts from a fresh profile, so no XP, gold or other rewards carry between runs.

| Stage | Gear | Mastery | Pet | Stop condition |
| --- | --- | --- | --- | --- |
| Rare | All Rare, +0 | Both branches rank 0; no advanced skill | Untrained Thteve | Defeat or entry to floor 19 |
| Epic | All Epic, +10 | Both branches rank 3; advanced skill unlocked | Rank 1 Thteve | Defeat or entry to floor 37 |

Mean floor reached counts a death on that floor; it does not mean that floor was cleared. A boss clear means reaching the following floor, including any deaths before the boss in the denominator. Runs stopped at the floor cap contribute the cap to the mean, making capped means lower bounds on unrestricted depth. Comparisons use the same initial seeds, but gear changes how random events unfold; they do not force identical combat rolls. Clear-time averages, where reported, include only successful runs.

Item names in the loadout tables identify designs; use the stated rarity and enhancement level to reproduce the measurements. Freeze does not stop bosses. Upgrading, substituting equipment or changing mastery and pets can change the ranking.

## Reproduce

See the [full benchmark report](tests/benchmarks/build-guide/REPORT.md#reproduce) for commands and all four candidates per class. The benchmark uses the real [combat engine](dist/game.mjs), [item catalog](dist/armory.mjs) and [expanded equipment](dist/equipment.mjs).
