# First kennel balance pass

Run `node tests/pet-balance.mjs 16` for seeds 1–16 across Knight, Amazon, Barbarian and Necromancer. Each group contains 64 runs with empty equipment slots, no mastery, automatic rolls and workshop purchases, capped on arrival at floor 13. Trained companions are rank 3. No runs stalled.

| Companion | First boss clears | Mean floor reached | Mean gold | Skill activations |
|---|---:|---:|---:|---:|
| Untrained | 43/64 | 6.61 | 324.14 | 0 |
| Thteve | 59/64 | 7.00 | 354.41 | 448 |
| Hummer | 47/64 | 6.67 | 371.61 | 427 |
| Lord Gary | 46/64 | 6.64 | 332.08 | 425 |

Thteve led in survival. Hummer led in total gold, which includes the effects of surviving longer. Gary improved first-boss clears by three runs in this sample. Damage over time can be cut short when a hero kills the poisoned enemy. Recheck that interaction alongside secondary weapons and ranged combat. These figures describe early runs only.
