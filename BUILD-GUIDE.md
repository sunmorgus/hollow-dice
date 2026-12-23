# Hollow Dice equipment builds

Two equipment-focused builds for each class: one built around survival or class skills, and one around damage. These recommendations follow the current item bonuses and combat rules; they are synergy suggestions, not a benchmarked ranking. The first build listed for each class is the recommended starting point.

Each row fills all five equipment slots. Item names identify designs; use the rarity you own and compare actual bonuses when choosing between different rarities.

## Knight

| Build | Weapon | Chest | Helm | Ring | Shield |
| --- | --- | --- | --- | --- | --- |
| **Prayer sustain** | Mercy’s Edge | Chapel Guard | Sentinel’s Visor | Band of Grace | Sun Disc |
| Fast attacker | Thorn Rapier | Spider Silk | Scout’s Hood | Ring of Haste | Iron Buckler |

- **Prayer sustain:** Successful Prayers restore more health and generate substantial shield, helping the Knight survive repeated rooms. Oathkeeper is a useful weapon alternative when healing matters more than shield. Prayer still depends on successful corpse rolls.
- **Fast attacker:** Combines attack speed and accuracy for consistent damage. Keeping a shield equipped also reduces incoming damage beyond its listed stat bonuses.

## Amazon

| Build | Weapon | Chest | Helm | Ring | Quiver |
| --- | --- | --- | --- | --- | --- |
| **Multishot room clearer** | Storm Recurve | Spider Silk | Hawk Mask | Ring of Haste | Rupture Split Quiver |
| Fire arrows | Ashfall | Wildfire Hide | Cinder Hood | Sparkcoil | Cinder Quiver |

- **Multishot room clearer:** Extra arrows hit a different enemy, while Rupture marks targets for corpse explosions. Strong against groups; multishot provides no extra arrow against a lone boss.
- **Fire arrows:** Stacks Burn ammunition and fire-arrow damage. Cinder Quiver also adds fire damage to ordinary landed shots, so it remains useful between Burns.

## Barbarian

| Build | Main weapon | Chest | Helm | Ring | Off-hand |
| --- | --- | --- | --- | --- | --- |
| **Reliable dual wield** | Wolfbite | Ranger’s Coat | Scout’s Hood | Ring of Haste | Hook Axe |
| Extended Shout | Thunderhead | Bear Mantle | Tusk Mask | Fury Knot | Storm Hatchet |

- **Reliable dual wield:** Barbarian starts with only 65% accuracy. This setup addresses misses while adding speed and off-hand follow-up attacks.
- **Extended Shout:** Stacks stronger Shouts and more empowered swings. Tusk Mask adds valuable accuracy. Misses consume Shout charges, and another successful Shout resets the remaining swing count rather than adding to it.

## Necromancer

| Build | Weapon | Chest | Helm | Ring | Tome |
| --- | --- | --- | --- | --- | --- |
| **Minion commander** | Marrow Wand | Grave Shroud | Lich’s Cowl | Pact Seal | Glacier Tome |
| Direct-damage caster | Hexfire Staff | Spider Silk | Hawk Mask | Ring of Haste | Cinder Tome |

- **Minion commander:** Builds minion health, damage and attack speed together. Prioritize an **Uncommon-or-better Pact Seal**: it summons or fully heals your minion when entering a boss floor. Glacier Tome adds Freeze to the hero’s projectiles for control against regular enemies.
- **Direct-damage caster:** Faster, armor-piercing fireballs with additional fire damage. Less dependent on keeping the skeleton alive.

## Druid

| Build | Weapon | Chest | Helm | Ring | Focus |
| --- | --- | --- | --- | --- | --- |
| **Howl shield stacker** | Wildwood | Living Leafmail | Pelt of the Stag | Groveheart Band | Glacier Focus |
| Fast nature caster | Sunbranch | Spider Silk | Mossweaver Hood | Ring of Haste | Cinder Wildstone |

- **Howl shield stacker:** Nearly every piece improves shield per successful Howl. Glacier Focus adds crowd control, although **Freeze does not stop bosses**. Shield generation depends on successful corpse rolls.
- **Fast nature caster:** Stacks attack speed with extra fire damage per landed hit. A damage-focused alternative while developing mastery.

## Equipment progression

Compare actual item bonuses when rarities differ substantially; a stronger item can be worth using before the full build is assembled. The skill-focused builds benefit from their signature effects, especially the boss-entry effect on an Uncommon-or-better Pact Seal.

Once Super Legendaries become available, consider these upgrades:

| Base design | Super Legendary | Best fit |
| --- | --- | --- |
| Storm Recurve | Eye of the Storm | Amazon multishot |
| Wolfbite | Fenrir’s Maw | Barbarian dual wield |
| Thunderhead | Worldbreaker | Barbarian Shout |
| Hexfire Staff | Soulfire | Necromancer direct damage or minion hybrid |
| Glacier Tome | Book of Endless Winter | Necromancer minions and casting speed |
| Bastion Plate | Last Citadel | Shared survival chest |
| Hawk Mask | Starwatch | Shared accuracy and critical hits |
| Ring of Haste | Hourglass of Eternity | Shared attack speed and damage |

The shared pieces are worth comparing against class-specific gear rather than treating every slot as fixed.

## Implementation references

- [Base items, rarity variants and Super Legendaries](dist/armory.mjs)
- [Expanded equipment, shields, off-hands and elemental secondaries](dist/equipment.mjs)
- [Combat and equipment effects](dist/game.mjs)
- [Starting class stats](dist/src/config/class-stats.mjs)
- [Corpse skill values](dist/src/config/corpse-skills.mjs)
