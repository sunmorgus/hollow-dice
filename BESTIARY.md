# Hollow Dice Bestiary

An illustrated guide to every enemy family, summoned creature, and boss in the current game. **Boss spoilers below.**

[Back to the README](README.md) · [Class builds](BUILD-GUIDE.md)

The portraits use the game's own pixel-art sprites. They show a representative appearance: combat adds movement, size changes, status tints, and some class-specific disguises. “From floor” means an enemy becomes eligible to appear; it is not guaranteed on every floor. Health and damage scale with depth, so appearance and behavior are more useful identifiers than a fixed HP number.

## Core enemies

| Portrait | Enemy | From floor | Behavior and what to watch for |
| --- | --- | --- | --- |
| ![Mossling](docs/bestiary/moss.svg) | **Mossling** | 1 | The basic melee creature. It closes in and lunges; additional Mosslings also reinforce some regular rooms from floor 3. |
| ![Lantern Bat](docs/bestiary/bat.svg) | **Lantern Bat** | 5 | A fast melee attacker with a shorter attack interval than the other core families. Its bobbing flight is visual; it still uses the dungeon's paths. |
| ![Bone Guard](docs/bestiary/bone.svg) | **Bone Guard** | 10 | An armored melee fighter. Armor reduces incoming weapon damage, making piercing effects useful. |
| ![Ash Sentinel](docs/bestiary/ash.svg) | **Ash Sentinel** | 15 | A slower, harder-hitting melee enemy. Watch its committed lunge rather than assuming every enemy attacks at the Bat's pace. |
| ![Spore Knight](docs/bestiary/spore.svg) | **Spore Knight** | 20 | A durable, heavily armored melee enemy. Despite its name and green appearance, this family has no special poison attack. |
| ![Soot Archer](docs/bestiary/archer.svg) | **Soot Archer** | 5 | Fires blazing projectiles from range and retreats when approached. Its range extends in hallways. The visible projectile can hit the hero or the Necromancer's minion. |
| ![Gravecaller](docs/bestiary/caller.svg) | **Gravecaller** | 3 | An evasive pack leader that repeatedly attempts to revive its own fallen minions. Each attempt rolls a d6: **4–6 revives, 1–3 fails**. Defeating the leader stops the repeated revivals. |

Gravecallers lead two weakened minions on floors 3 and 5. On regular floors from 7 onward, their packs contain four minions; from floor 10, two packs can appear in separate rooms. A pack can include an Archer.

## Specialty enemies

These creatures join the unlocked roster as the run gets deeper. Most inherit their underlying enemy's combat stats and add the behavior below; Mimics instead emerge from trapped chests.

| Portrait | Enemy | From floor | Special behavior |
| --- | --- | --- | --- |
| ![Bone Shaman](docs/bestiary/shaman.svg) | **Bone Shaman** | 7 | **Heal pack:** periodically restores 18% of an injured ally's maximum HP, rounded up, in the same room. A surviving healer can undo progress against a pack. |
| ![Shieldbreaker](docs/bestiary/breaker.svg) | **Shieldbreaker** | 9 | **Crack shield:** while the hero still has shield, adds damage up to 60% of its strike damage, capped by the remaining shield. Shield-heavy builds should watch for the Crack notice. |
| ![Plague Rat](docs/bestiary/rat.svg) | **Plague Rat** | 13 | **Infect:** melee strikes apply eight seconds of infection. Infection turns the hero green and halves healing from chest tonics, rounded up. Infection itself is not a separate damage-over-time poison. |
| ![Mimic](docs/bestiary/mimic.svg) | **Mimic** | 15 | **Ambush:** a chest reveals a monster when approached. Its first melee strike adds 5 damage. Mimics can hide in a non-first chest on regular floors; the chest still needs opening after the fight. |
| ![Bomb Goblin](docs/bestiary/bomb.svg) | **Bomb Goblin** | 21 | **Detonate:** moves faster than ordinary enemies. Within 2.6 tiles it lights a **0.75-second fuse**, then explodes and dies. The blast hurts the hero if still within 3 tiles. |
| ![Iron Warden](docs/bestiary/warden.svg) | **Iron Warden** | 25 | **Guard allies:** living Wardens reduce damage to nearby non-Warden enemies by 30%, rounded up after reduction, within 4 tiles. The protection does not apply to the Warden itself. |
| ![Shadow Assassin](docs/bestiary/assassin.svg) | **Shadow Assassin** | 32 | **Shadow step:** blinks once to a position behind the hero's facing direction, then continues fighting. Its sudden change of position is the threat. |
| ![Frost Wraith](docs/bestiary/frost.svg) | **Frost Wraith** | 37 | **Chill:** melee strikes chill the hero for 2.5 seconds. Chill turns the hero icy blue and makes the hero's weapon attack interval 45% longer. It does not completely freeze the hero. |
| ![Soul Leech](docs/bestiary/leech.svg) | **Soul Leech** | 40 | **Drain life:** heals itself for 40% of its strike damage, rounded up, up to its maximum HP. Sustained exchanges let it recover health. |
| ![Void Caller](docs/bestiary/void.svg) | **Void Caller** | 49 | **Portal:** summons up to two Voidlings over successive casts. The new creatures visibly rise into the room. |
| ![Doppelgänger portrait](docs/bestiary/double.svg) | **Doppelgänger** | 52 | **Imitate:** appears in combat as a purple-tinted copy of the current hero. Adds damage based on hero power. Against a Knight it gains plating on melee strikes; against a Barbarian it gains extra strike damage. Against an Amazon, Druid, or Necromancer it also periodically deals a ranged echo hit within 6 tiles. The portrait here is its generic identity sprite. |

## Deep enemies, Champions, and modifiers

### Deep families

From floor 25, the core roster continues with **Deep** versions of Lantern Bats, Bone Guards, Ash Sentinels, and Spore Knights. Mosslings do not get a Deep family. Each rank adds **7 base HP, 2 base strike damage, and 1 armor**, before the usual floor scaling, and changes the sprite's hue.

| Representative portrait | First Deep version | First eligible floor |
| --- | --- | --- |
| ![Deep Lantern Bat rank 1](docs/bestiary/deep-bat.svg) | Deep Lantern Bat · 1 | 25 |
| ![Deep Bone Guard rank 1](docs/bestiary/deep-bone.svg) | Deep Bone Guard · 1 | 30 |
| ![Deep Ash Sentinel rank 1](docs/bestiary/deep-ash.svg) | Deep Ash Sentinel · 1 | 35 |
| ![Deep Spore Knight rank 1](docs/bestiary/deep-spore.svg) | Deep Spore Knight · 1 | 40 |

Higher ranks continue in the same four-family sequence every five floors. For example, Deep Lantern Bat · 2 becomes eligible at floor 45.

### Champions

![Representative Bone Guard Champion](docs/bestiary/champion.svg)

From floor 7, a room enemy can become a **Champion**. This is an elite version of an unlocked core enemy, with its family name followed by “Champion,” 60% more spawn HP rounded up, and a stronger combat profile. Golden side markers identify it. At half health it enters **Champion rage**, speeding up its attacks and adding damage. Champions are distinct from the ten scheduled arena bosses.

### Nightmare modifiers

After floor 60, the five regions repeat as **Nightmare 1**, then Nightmare 2 after floor 120, and so on. Generated enemies receive one of these modifiers in addition to their existing family behavior. Endurance also scales up with depth and Nightmare cycle.

| Modifier | Visible marker | Effect |
| --- | --- | --- |
| **Frenzied** | Orange side markers | Moves 20% faster, except Bomb Goblins keep their own speed rule. Melee and Archer attack cooldowns are multiplied by 0.74. |
| **Armored** | Pale blue side markers | Reduces incoming damage by 2 before later defenses and the minimum-damage rule. |
| **Vampiric** | Pink side markers | Melee strikes heal the attacker for 40% of strike damage, rounded up. Archers instead heal for 25% of their projectile's damage when firing. |

Sentries, Gravecaller minions, arena guards, and revived enemies are **roles**, not extra species. A sentry holds position until approached or hit; a pack minion belongs to a particular Gravecaller; arena guards keep the seated boss out of combat until all starting guards fall. Summoned or revived enemies marked as already raised do not provide repeat kill loot.

## Summoned creatures and boss helpers

| Portrait | Creature | Where it appears | Behavior |
| --- | --- | --- | --- |
| ![Royal Guard](docs/bestiary/royal.svg) | **Royal Guard** | Hollow King; Hollow God | A melee helper using Bone Guard artwork. The King calls more guards during the encounter, and the God begins with a guard of its own. |
| ![Brood egg](docs/bestiary/egg.svg) | **Brood egg** | Broodmother | Cannot make normal melee strikes. When its hatch timer expires, it becomes a Voidling and creates a second Voidling. The hero prioritizes eggs during boss fights. |
| ![Voidling](docs/bestiary/spawn.svg) | **Voidling** | Void Caller portals, Broodmother eggs, Devourer, Dicekeeper | A small melee helper using Bat artwork. These are also the creatures the Devourer consumes to heal and grow. |
| ![Ice mirror](docs/bestiary/mirror.svg) | **Ice mirror** | Frost Queen; Hollow God's true form | A smaller, recolored version of the Queen's sprite. Periodically places a delayed ice zone at the hero. The hero prioritizes mirrors during boss fights. |
| ![Cinder twin](docs/bestiary/twin.svg) | **Cinder twin** | Ashen Twins | A second active combatant with its own health bar. Periodically places a fire zone at the hero. When either twin falls, the survivor inherits the boss role and stronger flame attacks. |

## Boss schedule and shared rules

A boss arena appears **every sixth floor**. The order is fixed, repeats every 60 floors, and lines up with two bosses per region:

| Region in the first cycle | Floors | Boss floors |
| --- | --- | --- |
| Forgotten Halls | 1–12 | 6: Hollow King · 12: Broodmother |
| Rotting Depths | 13–24 | 18: Plague Doctor · 24: Devourer |
| Infernal Forge | 25–36 | 30: Iron Colossus · 36: Ashen Twins |
| Frozen Crypt | 37–48 | 42: Frost Queen · 48: Shattered Knight |
| Hollow Abyss | 49–60 | 54: Dicekeeper · 60: Hollow God |

The boss stays seated until the arena's starting guards are defeated. Its opening encounter offers a tactic choice and d6 roll. Later phase transitions use a separate reaction roll: **1** takes the full hit and adds a short stun; **2** takes the full hit; **3** blocks 25%; **4** blocks 50%; **5** dodges; **6** dodges and counters, removing plating and reflection and briefly increasing damage dealt to the boss. Individual phases can also summon helpers or place hazards.

Most bosses have two phases separated at half health. The Hollow God has three phases, with gates at roughly two-thirds and one-third health. The Ashen Twins transition when one twin dies instead. Damage stops at a pending phase gate until the transition resolves. Bosses also enrage at half health. Equipment Freeze does not stop bosses. In Nightmare cycles, bosses add delayed rift hazards to their normal encounter mechanics.

### The Hollow King — floor 6

![The Hollow King](docs/bestiary/king.svg)

**Royal guard → Crownfall.** Begins by summoning a Royal Guard. Its first two recurring casts can each add another. Crownfall can call another guard when the phase reaction is not a dodge or counter. Expect a melee boss whose pressure comes from additional bodies entering the arena.

### The Broodmother — floor 12

![The Broodmother](docs/bestiary/brood.svg)

**Egg clutch → Hatching frenzy.** Opens with two eggs, then adds more eggs during its first three recurring casts. The phase transition can place another pair near the hero. Each surviving egg hatches into two Voidlings, so the hero's egg-targeting priority helps prevent the room from filling with helpers.

### The Plague Doctor — floor 18

![The Plague Doctor](docs/bestiary/doctor.svg)

**Plague flask → Corpse clouds.** Opens with a delayed poison pool beneath the hero and keeps placing poison pools on later casts. Corpse clouds creates poison zones at up to four fallen enemies. These pools deal periodic damage while occupied; watch the green circles and the hero's green tint inside an active pool.

### The Devourer — floor 24

![The Devourer](docs/bestiary/devour.svg)

**Feeding time → Ravenous feast.** Begins with two Voidlings. Feeding consumes a living Voidling, restores 10% of the boss's maximum HP rounded up, and increases its visible size. Its transition can also trigger feeding. Removing its food limits the healing; it cannot feed when no living Voidling remains.

### The Iron Colossus — floor 30

![The Iron Colossus](docs/bestiary/colossus.svg)

**Iron plating → Ground slam.** Starts with plating equal to 15% of maximum HP rounded up, on top of a higher base armor value. Plating absorbs part of each hit until exhausted. Ground slam marks a delayed impact zone at the hero. Its phase transition strips the plating and creates an opening; opening windows increase incoming damage by 40%, rounded up.

### The Ashen Twins — floor 36

![The Ashen Twins](docs/bestiary/twins.svg)

**Ember bond → Ash inheritance.** The initial boss splits the encounter into two combatants, each starting at 62% of the original boss HP rounded up. Both can create fire hazards. Killing either promotes the survivor to the remaining boss, triggers the inheritance phase, and strengthens its melee damage and the main boss's recurring fire-zone radius. The boss checkpoint waits for the survivor's defeat.

### The Frost Queen — floor 42

![The Frost Queen](docs/bestiary/queen.svg)

**Ice mirrors → Frozen ground.** Begins with two Ice mirrors, which repeatedly mark ice beneath the hero. The phase transition lays out three ice patches, and recurring casts place a larger patch at the hero. Ice applies chill rather than direct zone damage, slowing the hero's weapon attacks. Mirrors are priority targets.

### The Shattered Knight — floor 48

![The Shattered Knight](docs/bestiary/shattered.svg)

**Reflect → Shield rupture.** Starts with temporary reflection and refreshes it on recurring casts. Reflection reduces incoming damage to 55%, rounded up, while returning part of the incoming hit to the hero, capped at 7 reflected damage per hit. Shield rupture removes part of the hero's remaining shield, scaled by the phase reaction result. A counter clears reflection and exposes the boss.

### The Dicekeeper — floor 54

![The Dicekeeper](docs/bestiary/keeper.svg)

**Fate die → Loaded die.** Shows a die above its head before resolving a recurring spell. The six faces produce different effects:

| Face | Effect |
| --- | --- |
| 1 | Exposes itself to increased damage for two seconds. |
| 2 | Summons a Voidling. |
| 3 | Chills the hero for two seconds. |
| 4 | Places a delayed fire zone. |
| 5 | Gains temporary reflection. |
| 6 | Deals a direct 16-damage hit, before the hero's protections. |

The Loaded die phase sets the next boss die to **7 minus the hero's reaction roll** and brings the next cast forward. A high reaction roll therefore turns the next spell into a lower-numbered result.

### The Hollow God — floor 60

![The Hollow God](docs/bestiary/god.svg) ![The Hollow God's true form](docs/bestiary/ascended.svg)

**Stolen crown → Eclipse → True form.** Begins with a Royal Guard and 25 plating. Its opening-phase casts place poison pools. Eclipse adds temporary reflection and an ice zone; later recurring pools use fire. At the final transition it changes into the bright true-form sprite, enrages, and summons an Ice mirror. In true form, each recurring cast also removes 15% of the hero's remaining shield, rounded down.

Defeating it completes the first 60-floor boss cycle. Floor 66 returns to the Hollow King in Nightmare 1, with deeper scaling and additional rift hazards.

## Reading combat effects

- **Green character tint and bubbles:** enemy poison, hero infection, or a hero standing inside an active poison pool. A Plague Rat's infection affects tonic healing; a poison pool deals damage.
- **Blue tint and snowflakes:** chill or freeze. A frozen enemy also sits inside a faceted ice shell; a chilled hero can still move and attack more slowly.
- **Golden stars above the hero:** stun, which briefly interrupts normal actions.
- **Ground circles:** delayed hazards. Poison, fire, ice, slam, and Nightmare rifts have different effects; ice chills instead of dealing its own direct zone damage.
- **Revival die over a Gravecaller:** the leader's separate attempt to raise a minion, not the hero's class-skill roll.

## Keeping this guide current

Enemy behavior and boss order come from [`dist/depths.mjs`](dist/depths.mjs), with combat, scaling, and pack generation in [`dist/game.mjs`](dist/game.mjs). Sprite definitions live in [`dist/art.mjs`](dist/art.mjs) and [`dist/bestiary.mjs`](dist/bestiary.mjs).

Run `node scripts/render-bestiary.mjs` after changing sprite art or adding enemy types to regenerate the checked-in SVG portraits in `docs/bestiary/`. The generator uses existing game art and needs only Node.js. Legacy saves may retain older champion-style arena bosses; the ten bosses above describe the current generated roster.
