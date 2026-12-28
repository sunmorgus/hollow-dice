# Hollow Dice

Hollow Dice is a browser-based dungeon crawler. Your hero explores, fights, and opens chests automatically, with your chosen pet following along. You step in to pick a die before a dangerous spell and spend materials on gear between floors.

[Play Hollow Dice](https://hollow-dice.sunmorgus.chatgpt.site) · The hosted game requires ChatGPT sign-in.

[Illustrated bestiary](BESTIARY.md) · Enemy types, summoned creatures, boss mechanics, and the full boss schedule.

## Choose a pet

Tap Thteve the husky, Hummer the beagle or Lord Gary the bearded dragon demon below the campfire. Your pick follows every class, appears on the start, class selection, pause and defeat screens, and stays selected between runs. Each pet has its own dialogue. Pets are cosmetic and can accompany a Necromancer’s summoned minion.

## Fire HD 8

[Build and sideload the offline Android APK](android/README.md) · Includes save transfer and signing instructions.

## Install in Chrome

Open the game directly in Chrome. Choose **Menu → Install Hollow Dice** for an install prompt or device-specific steps. On iPhone, use **Share → Add to Home Screen**. Launch the game from its icon. The hosted game still needs a connection and may ask you to sign in again. Saves are local, so check the installed app before deleting any browser data.

Run `node tests/install.mjs` to check the manifest, icons and simulated browser prompts.

## Run locally

You need Git, Python 3, and a web browser. The game is a static site with plain JavaScript, HTML, and CSS.

```sh
git clone https://github.com/sunmorgus/hollow-dice.git
cd hollow-dice
python3 -m http.server 8000 --directory dist
```

Open [http://localhost:8000](http://localhost:8000) and select **Enter dungeon**.

## Agent skill

The opt-in [`i-have-adhd` skill](.agents/skills/i-have-adhd/SKILL.md) is available to Copilot CLI and Codex from this repository. Invoke it with `/i-have-adhd` in Copilot or `$i-have-adhd` in Codex; it is not applied unless invoked.

## How to play

1. **Descend.** Only floor 1 and boss floors start in a small antechamber free of enemies and chests. The hero navigates procedurally generated rooms, fights nearby enemies, and collects chests. Chests sit deep in the rooms. Some defenders rush the hero while others hold their posts until approached or hit. Reinforcements appear from floor 3 onward. Once they spot the hero, regular melee enemies can chase through corridors into other rooms. Archers can fire from farther away in these halls. Sword swings, enemy lunges, fireball releases, and summoning or revival spells each have their own combat animation. Starting on floor 5, Soot Archers post up away from room entrances, fire blazing shots, and retreat when approached. The HUD and pause menu show how many enemies are left. Clear every enemy and open every chest to take the stairs.
2. **Choose a tactic and roll.** Gravecallers automatically roll a separate d6 for each revival attempt. A 4–6 raises a fallen minion. A 1–3 spends the cast without reviving it. This also applies to Gravecaller bosses. When a boss prepares its first spell, Auto roll randomly chooses one of the two offered tactics, skips Mend at full health, rolls the d6 and continues the fight. With Auto roll off, choose a tactic and tap **Roll d6**. A **1** backfires for 10% of max HP, rounded up. A **2** fizzles. Either low roll lets the enemy cast if you survive. On **3–6**, the tactic works. **Guard** blocks two or three hits on success. **Silence** cancels the spell on a 3–6. Other tactics heal the hero, add damage, pierce armor, or speed up attacks. In manual mode, tap **Continue** to resume combat.
3. **Upgrade your gear.** Chests give materials. Spend them at Aiden’s workshop to boost attack, max health, accuracy, or defense. Health upgrades add 8 max HP and heal 30% of the new max HP. Defense upgrades add 16 shield points that absorb enemy damage before HP. Unspent shield carries over between floors.

Choose a class when you start a run. The Knight and Barbarian fight up close, while the Amazon and Necromancer can attack enemies across the same room.

| Class | Weapon | Attack | Max HP | Accuracy |
| --- | --- | --- | --- | --- |
| Knight | Sword | 8 | 40 | 75% |
| Amazon | Bow | 6 | 34 | 88% |
| Barbarian | Axe | 12 | 52 | 65% |
| Necromancer | Green fireball | 6 | 32 | 82% |

Health carries over between floors. Tonics restore **18–30% of max HP**, capped at missing health. Use **Pause** to stop the action or tap the speed button to cycle through **1×, 1.5×, and 2×**.

### Camp and permanent gear

See the [equipment build guide](BUILD-GUIDE.md) for two complete loadouts per class, selected from Rare and Epic gear benchmarks, with measured results and reproduction commands.

For an endgame target, see the [floor-60 clear guide](FLOOR-60-GUIDE.md), with Super Legendary loadouts tested against the Hollow God.

Your first visit starts with class selection. Camp remembers your last selection, even after a reload. Tap Weapon, Chest, Helm or Ring to filter your inventory or Aiden’s shop. Buying an item equips it immediately. Use **Unequip** or **Equip** to change your build for free. **Classes** returns to class selection. **Enter dungeon** starts a new run with the displayed build.

Natalie’s greenhouse crafts one-use potions. Every opened chest earns Moonmint, and boss-floor chests also earn Emberroot. Mellow Haze heals 30% of max HP when HP reaches 50% or below; Amber Ward adds 25% of max HP as shield at full HP; Munchie Mix heals 15% and adds +2 attack for five swings when HP reaches 65% or below. Each potion is carried at run start, activates automatically, and remains distinct from chest tonics.

Gold from enemies and chests goes to one shared wallet. You keep it when you die or restart. Each class remembers its own gear, and a single shared item can serve all four classes at once. Materials and workshop purchases last for the current run only. **Gear** shows your current build and earnings. Saves are local to the browser and site address.

The armory has 60 designs across five rarities, for 300 variants. Each class has six weapons. Chest, Helm and Ring each have 12 designs, including shared and class-specific gear. Bonuses can improve attack speed, critical chance, armor penetration, tonic healing, gold from chests and minion attack speed.

Aiden offers two items per slot for your class. Dying or confirming a restart refreshes all eight offers. No design repeats from the previous stock, even at a different rarity. Reloading and switching classes preserve the rotation. Shared offers are the same for every class. Your inventory and loadouts persist.

Aiden sells Common through Epic gear. Uncommon, Rare and Epic prices are 1.6×, 2.6× and 4× the Common price, rounded to the nearest five gold. Legendary items only drop in the dungeon.

Here are a few examples of class-specific gear.

| Class | Special weapon | Special helm |
| --- | --- | --- |
| Knight | Oathkeeper adds 4 HP per Prayer | Sentinel’s Visor grants 3 shield per Prayer |
| Amazon | Emberstring Bow adds 2 arrows per Burn | Cinder Hood adds 2 attack to fire arrows |
| Barbarian | Bloodied Axe adds 3 swings per Shout | War Horns add 2 attack during Shout |
| Necromancer | Gravefang Staff adds 2 minion damage | Boneweaver’s Crown adds 4 minion HP |

### Inventory and drops

Open **Gear → Passive bonuses** to see permanent equipment bonuses. Stacked bonuses show the combined value and the items contributing to it. During combat, **Gear effect** marks a triggered effect and **Picked up** marks loot. A saved miss or bonus critical appears only when gear changed the roll. CRIT and PIERCE mark damage numbers. The Gear panel shows sustained attacks per second, critical chance, bonus critical damage and armor penetration. Movement, target changes and temporary tactics can change the number of attacks you actually land.

Open **Gear** in the dungeon to browse your shared inventory and see what you found this run. At camp, select an icon in **Inventory** to compare it with your current gear. E marks equipped pieces. Use **Sort** to switch between rarest first and Common first. The game remembers your choice. **Salvage extra** sells one duplicate. **Salvage Commons** previews every eligible Common copy for 15 gold each, including the last copy of unequipped items. A slot filter limits the sale to that slot. One copy of any item worn by any class is always protected. Review the list and confirm to complete the sale.

Equipment drops on 2% of first kills and 6% of chests. Each boss guarantees one Rare or better piece. Finds go into the stash on defeat or confirmed return to camp. Revived and summoned enemies give no extra loot.

| Tier | Effect | Regular drops | Boss drops |
| --- | --- | ---: | ---: |
| Common | Original shop stats | 50% | 0% |
| Uncommon | Stronger main bonus | 32% | 0% |
| Rare | Adds HP or shield | 14% | 70% |
| Epic | Adds critical damage or accuracy | 3.5% | 25% |
| Legendary | Adds a slot-specific effect | 0.5% | 5% |

Legendary weapons heal 2 HP every five kills. Chest pieces add 3 shield on descent. Helms grant 2 shield after a successful corpse skill. Rings double gold from chests.

### Corpse skills

The following values are the starting skills before equipment bonuses.

Each first kill inside a room has a 25% chance to drop a corpse until one drops. Each room can drop only one, even if the skill fails. Revived and summoned enemies never drop another. Gravecallers can still attempt revivals independently of drops.

Auto roll starts on. Toggle it in class selection or at the lower left of the dungeon. Your choice carries across runs. With Auto roll off, combat pauses when a corpse drops. Tap **Roll d6**, then **Continue** to resume. The skill banner shows your roll, reward and remaining charges. This setting controls both class skills and boss tactics. A 1–3 has no effect. A 4–6 activates the class skill.

| Class | Skill |
| --- | --- |
| Knight | Prayer restores up to 3 HP. |
| Barbarian | Shout adds 3 attack for the next 5 swings. Misses use a charge. |
| Amazon | Burn adds 5 fire arrows with +3 attack each. Each shot spends one, even on a miss. Unused arrows stack and carry over between floors. |
| Necromancer | Raise summons a 3 HP skeleton. It can take melee hits and fireballs and keeps its remaining health across floors until slain. Another successful Raise restores it to full health. Equip an Uncommon or better Pact Seal to raise or fully heal one minion on entering each boss floor. |

Unused swings carry across floors. Another successful Shout resets the count to five.

### Floor milestones

| When | What happens |
| --- | --- |
| After every 4th floor | Aiden’s workshop opens. |
| Every 6th floor | Fight the next boss in a fixed ten-boss cycle, from the Hollow King on floor 6 to the Hollow God on floor 60. The cycle repeats in Nightmare regions. Defeat the arena guards to bring the boss off its throne; each boss then uses its own helpers, hazards, and phase transitions. See the [illustrated bestiary](BESTIARY.md#boss-schedule-and-shared-rules) for the full schedule and mechanics. |
| Floors 3 and 5 | One Gravecaller leads two weaker minions. |
| Regular floors from 7 onward | Each Gravecaller leads four minions. From floor 10, two packs appear in separate rooms. Each leader can repeatedly raise its own fallen minions until defeated. |
| Every floor | The dungeon cycles through classic stone, purple masonry with green torchlight, lava platforms, a woodland grove, sandstone ruins, and ice caverns. Lava and other scenery mark areas outside the walking paths. |

Runs, pending dice choices, and rolled results save in your browser. The defeat screen shows the enemy’s name and sprite when an enemy lands the killing blow. Use **Reset** next to **Deepest floor** to clear the record and keep playing your current run. To resume a local run, use the same browser and address.

## Performance

The game draws at up to 30 FPS with combat simulated at 60 steps per second. Sprites, lighting, and damage labels use cached images. Objects outside the view are skipped, and pathfinding reuses its working buffers. Paused screens draw only when needed. With Auto Roll enabled, active runs save a local progress checkpoint. If the browser suspends the game, it simulates elapsed time on return at the saved game speed, up to four hours. Catch-up stops at manual dice choices; Auto Shop and Auto Replay countdowns can also complete while away. This uses the same local save and simulation as normal play, not a server. The browser version still needs to load from its site; a packaged offline iOS app and Dynamic Island integration require a separate native-app phase.

## iOS app and Live Activity

The iOS target uses Capacitor to load the bundled `dist/` files directly; it does not require a game server or a network connection. Save data remains in `localStorage` on the device, and the existing offline catch-up restores up to four hours of Auto Roll progress.

### Build and install an iOS app from Ubuntu

The **Build iOS IPA** workflow runs on every push and can also be started from the repository’s **Actions** tab with **Run workflow**. Each build uses an automatic `1.0.<run number>` version. Builds on `main` publish a GitHub Release with the `.ipa` attached directly as a release asset, so download that file without an extra ZIP wrapper. The versioned Actions artifact is also available, but GitHub downloads artifacts as ZIP files. The workflow builds on a GitHub-hosted macOS runner and does not use Apple signing credentials.

On Ubuntu, connect and trust your iPhone, select the IPA in **iloader**, and follow its signing and installation steps using your Apple Account. The IPA is intentionally unsigned; iloader signs it for your device. Free-account app signatures expire after seven days and must be refreshed or reinstalled. Enable Developer Mode on the iPhone if prompted.

The workflow verifies the IPA layout, ARM64 executable, bundle identifier, and bundled web entry point. This is automated build verification only; it does not test installation or gameplay on a physical iPhone. The native app loads assets from its bundle, and its WebView `localStorage` save persists across launches and app updates with the same bundle identifier.

### Xcode setup

1. Use macOS with Xcode 16 or newer and Node 22 or newer.
2. Run `npm install`, then `npm run sync` to copy the web bundle and regenerate the iOS project.
3. Open `ios/App/App.xcodeproj` in Xcode. The app and Live Activity widget-extension targets are already configured.
4. To run directly from Xcode, select the `App` scheme, set your development team, and use an iOS 16.2 or newer device or simulator.

Native haptics give a light, rate-limited tap during hero attacks, a medium tap on manual dice rolls, and a success notification for Legendary drops. On iOS 16.2 or newer, the Lock Screen Live Activity and Dynamic Island show an original pixel-art dungeon scene with the hero, enemy, floor, and health. The hero animates in short transitions as foreground game state updates arrive; Live Activity animations are brief and system-controlled, not continuous gameplay video. Updates are throttled during combat and sent immediately for floor or status changes. iOS suspends gameplay in the background, so the activity shows the latest state until the game resumes; it does not simulate combat while suspended. Live Activities and Dynamic Island are optional and do not affect gameplay when unavailable.

Native pause and potion actions use the `HollowDice://pause` and `HollowDice://potion` URLs. Activity state never replaces or duplicates the WebView save; the WebView remains authoritative.

## Tests

Run `node tests/progression.mjs` from the repository root to check purchases, class restrictions, saves, skill effects and workshop resets.

Run `node tests/loot.mjs` to check drop rates at their boundaries, guaranteed boss drops, saved inventory, duplicate salvage, class memory and rarity effects.

Run `node tests/boss-roll.mjs` to check manual and automatic boss rolls, backlash and saved results.

Run `node tests/offline.mjs` to check deterministic offline simulation and manual-pause behavior.

Run `node tests/shop.mjs` to check stock rotation, save migration and purchases across 200 runs.

Run `node tests/combat-gear.mjs` to check item feedback and sustained hero and minion attack rates.

Run `node tests/first-boss.mjs` to check arena health, Pact Seal activation and save behavior.

### First boss benchmark

Run `node tests/balance.mjs 100 all 1` for the class builds and `node tests/balance.mjs 100 all 101 progression` for the second set of seeds. The arguments set runs per build, class, first seed and build group. The other groups are `offense` and `hybrid`. Each run uses auto-roll and the game's 60 Hz simulation. On floor 4 the benchmark prioritizes health below 80% HP, otherwise defense, then buys other affordable upgrades. The seven floor counts show where runs ended, with floor 7 counting as a clear.

First boss clear rates for the same class builds across 200 seeds per tier. The mixed column uses seeds 101–200 with a Rare weapon and ring and an Uncommon chest and helm. All rates include deaths before reaching the arena.

| Class | Uncommon | Mixed | Rare |
|---|---:|---:|---:|
| Knight | 50.5% | 71% | 80.5% |
| Amazon | 56% | 74% | 79% |
| Barbarian | 54% | 60% | 66% |
| Necromancer | 64.5% | 77% | 78.5% |

The summon build uses Marrow Wand, Grave Shroud, Lich’s Cowl and Pact Seal. The benchmark records whether the minion entered floor 6 and attacked on that floor. Simulations assume the items are already owned and exclude the time required to collect them.

## Code map

| File | What it does |
| --- | --- |
| [`dist/index.html`](dist/index.html) | Game screen, dice prompt, gear menu, and workshop markup |
| [`dist/item-art.mjs`](dist/item-art.mjs) | Pixel-art equipment icons |
| [`dist/armory.mjs`](dist/armory.mjs) | Permanent equipment, class loadouts and gold wallet |
| [`dist/game.mjs`](dist/game.mjs) | Floor generation, movement, combat, dice effects, and progression |
| [`dist/ui.mjs`](dist/ui.mjs) | Controls, dialogs, the game loop, and browser saves |
| [`dist/art.mjs`](dist/art.mjs) | Canvas rendering, pixel sprites, and dungeon tiles |
| [`dist/style.css`](dist/style.css) | Layout, responsive styling, and interface colors |
