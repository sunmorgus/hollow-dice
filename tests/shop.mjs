import assert from 'node:assert/strict';
import {catalog,equip,finishRun,readProfile,shopOffers,slots} from '../dist/armory.mjs';
import {startRun,restore,snapshot} from '../dist/game.mjs';

let seed = 79;
const rng = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const copy = data => JSON.parse(JSON.stringify(data));
const noRoll = () => assert.fail('unexpected restock');
const seen = new Set();
let profile = readProfile({version:2,gold:2000,owned:['bone'],loadouts:{necromancer:{Helm:'bone'}}},rng);
const purchase = shopOffers(profile,'knight')[0];
const missing = Object.keys(catalog).find(id=>!catalog[id].owner && !catalog[id].tier && !profile.stock.includes(id));
assert(!equip(profile,'knight',missing));
assert(equip(profile,'knight',purchase.id));
assert.equal(new Set(readProfile({stock:Array(20).fill('bone')},rng).stock).size,20);
let previous = new Set();
for (let i=0;i<200;i++) {
  assert.equal(profile.rotation,i);
  assert.equal(profile.gold,2000-purchase.cost);
  assert.equal(profile.loadouts.necromancer.Helm,'bone');
  assert.equal(profile.loadouts.knight.Weapon,purchase.id);
  const bases = new Set(profile.stock.map(id=>catalog[id].base));
  assert.equal(bases.size,20);
  for (const base of bases) {
    assert(!previous.has(base));
    seen.add(base);
  }
  previous = bases;
  for (const owner of ['knight','amazon','barbarian','necromancer']) {
    const offers = shopOffers(profile,owner);
    assert.equal(offers.length,8);
    assert(offers.every(item=>item.tier<4 && (!item.owner || item.owner===owner)));
    for (const slot of slots) assert.equal(offers.filter(item=>item.slot===slot).length,2);
  }
  assert.deepEqual(readProfile(copy(profile),noRoll),profile);
  const run = startRun(i+1,'knight',profile);
  if (i%2) run.phase = 'lost';
  run.drops = ['iron'];
  finishRun(profile,run,rng);
  profile = readProfile(copy(profile),noRoll);
  finishRun(profile,restore(copy(snapshot(run))),noRoll);
  assert.equal(profile.copies.iron,i+1);
}
assert.equal(seen.size,60);
console.log('200 shop rotations passed');
