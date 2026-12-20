import {elements} from '../dist/equipment.mjs';
import assert from 'node:assert/strict';
import {catalog,equip,finishRun,readProfile,shopOffers,slots,forge,forgeOffer,forgeRank} from '../dist/armory.mjs';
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
assert.equal(new Set(readProfile({stock:Array(20).fill('bone')},rng).stock).size,28);
let previous = new Set();
for (let i=0;i<200;i++) {
  assert.equal(profile.rotation,i);
  assert.equal(profile.gold,2000-purchase.cost);
  assert.equal(profile.loadouts.necromancer.Helm,'bone');
  assert.equal(profile.loadouts.knight.Weapon,purchase.id);
  const bases = new Set(profile.stock.map(id=>catalog[id].base));
  assert.equal(bases.size,28);
  for (const base of bases) {
    assert(!previous.has(base));
    seen.add(base);
  }
  previous = bases;
  for (const owner of ['knight','amazon','barbarian','necromancer']) {
    const offers = shopOffers(profile,owner);
    assert.equal(offers.length,10);
    if (owner==='amazon'||owner==='necromancer') {
      const effects=offers.filter(i=>i.slot==='Secondary').map(i=>elements.find(key=>i.bonus[key]));
      assert.equal(new Set(effects).size,2);
    }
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
assert.equal(seen.size,336);
console.log('200 shop rotations passed');

function checkStock(p,low,high) {
  for(const owner of ['knight','amazon','barbarian','necromancer']) {
    for(const slot of slots) {
      const items=shopOffers(p,owner).filter(item=>item.slot===slot);
      assert.equal(items.length,2);
      assert(items.every(item=>item.tier>=low && item.tier<=3));
      assert(items.some(item=>item.tier>=high));
    }
  }
}
const legacy=copy(profile);
delete legacy.forgeXp;
const migrated=readProfile(legacy,noRoll,8);
assert.equal(forgeRank(migrated).level,3);
checkStock(migrated,1,2);
assert.deepEqual(migrated.stock.map(id=>catalog[id].base),legacy.stock.map(id=>catalog[id].base));
assert.deepEqual(readProfile(copy(migrated),noRoll,0),migrated);
assert.deepEqual(readProfile(copy(migrated),noRoll,13),migrated);
for(const [xp,level,low,high] of [[0,1,0,1],[10,2,1,1],[30,3,1,2],[65,4,2,2],[120,5,2,3]]) {
  const p=readProfile({forgeXp:xp},rng);
  assert.equal(forgeRank(p).level,level);
  for(let n=0;n<20;n++) {
    checkStock(p,low,high);
    finishRun(p,startRun(n+1),rng);
    assert.equal(p.forgeXp,xp);
  }
}
const p=readProfile({forgeXp:23,owned:['iron-1','gale'],loadouts:{amazon:{Armor:'iron-1'},knight:{Armor:'iron-1'}},gold:2000},rng);
assert(!forge(p,'knight','iron-1'));
const lost=startRun(1);
lost.phase='lost';
lost.floor=8;
finishRun(p,lost,rng);
finishRun(p,restore(copy(snapshot(lost))),noRoll);
assert.equal(p.forgeXp,30);
checkStock(p,1,2);
assert(!forge(p,'knight','gale'));
assert(!forge(p,'knight','steel'));
assert(!forge({...p,gold:0},'knight','iron-1'));
assert(forge(p,'knight','iron-1'));
assert.equal(p.gold,2000-catalog['iron-2'].cost);
assert.equal(p.loadouts.amazon.Armor,'iron-2');
assert.equal(p.loadouts.knight.Armor,'iron-2');
assert(!p.owned.includes('iron-1'));
assert.equal(p.copies['iron-1'],undefined);
assert.equal(p.copies['iron-2'],1);
assert(!forge(p,'knight','iron-2'));
p.forgeXp=65;
assert(forge(p,'knight','iron-2'));
assert.equal(forgeOffer(p,'iron-3'),null);
assert.equal(startRun(2,'knight',p).maxHp,startRun(2,'knight').maxHp+catalog['iron-2'].bonus.health+5);
assert.equal(catalog['knight-iron-3'].bonus.attack,catalog['knight-iron-2'].bonus.attack+1);
assert.deepEqual(readProfile(copy(p),noRoll),p);
console.log('Forge ranks, migration, class stock, purchases and reloads passed');

const superLegendary=readProfile({
  forgeXp:120,gold:10000,owned:['karl-4'],
  loadouts:{knight:{Weapon:'karl-4'}}});
const superOffer=forgeOffer(superLegendary,'karl-4');
assert.equal(superOffer.next.id,'karl-5');
assert.equal(superOffer.chance,.05);
assert(forge(superLegendary,'knight','karl-4',()=>.049));
assert(superLegendary.owned.includes('karl-5'));
assert.equal(superLegendary.loadouts.knight.Weapon,'karl-5');
assert.equal(catalog['karl-5'].tier,5);

const failedSuper=readProfile({
  forgeXp:120,gold:10000,owned:['karl-4']});
const failedGold=failedSuper.gold-catalog['karl-5'].cost;
assert(forge(failedSuper,'knight','karl-4',()=>.05));
assert.equal(failedSuper.gold,failedGold);
assert(failedSuper.owned.includes('karl-4'));
assert(!failedSuper.owned.includes('karl-5'));

const stash=readProfile({forgeXp:65,gold:2000,owned:['iron','bastion','wind'],
  loadouts:{knight:{Armor:'iron'},amazon:{Armor:'bastion'},barbarian:{Armor:'iron'}}},rng);

for (const [owner,id] of [['knight','iron'],['amazon','wind'],['amazon','bastion']]) {
  const gold=stash.gold;
  const {next}=forgeOffer(stash,id);
  assert(forge(stash,owner,id));
  assert.equal(stash.gold,gold-next.cost);
  assert.equal(stash.copies[next.id],1);
  assert.equal(stash.copies[id],undefined);
  assert(!stash.owned.includes(id));
  assert.equal(stash.loadouts[owner][next.slot],id==='wind' ? undefined : next.id);
  assert.deepEqual(readProfile(copy(stash),noRoll),stash);
}

assert.equal(stash.loadouts.knight.Armor,'iron-1');
assert.equal(stash.loadouts.barbarian.Armor,'iron-1');
const spare=readProfile({forgeXp:65,gold:2000,owned:['iron'],copies:{iron:2},loadouts:{knight:{Armor:'iron'}}},rng);
assert(forge(spare,'knight','iron'));
assert.deepEqual(spare.copies,{iron:1,'iron-1':1});
assert.equal(spare.loadouts.knight.Armor,'iron-1');
console.log('Forging consumes one original, updates shared loadouts and respects spare copies');
