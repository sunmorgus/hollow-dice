# Secondary gear, first pass

Run `node tests/secondary-balance.mjs 8` for 112 simulations. Seeds 1–8 used the default primary weapon, no other equipment, no mastery, an untrained pet and automatic workshop purchases. Each equipped case used one Common secondary item. All runs ended at defeat or floor 13 without stalling.

| Class | Secondary | Floor 6 clears | Mean floor reached |
|---|---|---:|---:|
| Knight | None | 5/8 | 6.75 |
| Knight | Tower Shield | 6/8 | 6.88 |
| Barbarian | None | 6/8 | 6.63 |
| Barbarian | Hook Axe | 8/8 | 7.50 |
| Amazon | None | 2/8 | 6.00 |
| Amazon | Viper Quiver | 6/8 | 6.88 |
| Amazon | Glacier Quiver | 8/8 | 7.25 |
| Amazon | Cinder Quiver | 8/8 | 7.13 |
| Amazon | Rupture Quiver | 4/8 | 6.38 |
| Necromancer | None | 6/8 | 6.63 |
| Necromancer | Viper Tome | 7/8 | 6.75 |
| Necromancer | Glacier Tome | 7/8 | 7.50 |
| Necromancer | Cinder Tome | 7/8 | 7.50 |
| Necromancer | Rupture Tome | 8/8 | 7.00 |

Eight seeds per case are a smoke test. For #22, compare more seeds with Glacier and Cinder quivers before adjusting the Amazon's first shot. Freeze and fire both had high early clear rates in this sample. Check doorway safety, incoming damage, and higher-tier equipment separately.
