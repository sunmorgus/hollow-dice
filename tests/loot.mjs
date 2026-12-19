import assert from 'node:assert/strict';
import {catalog,choices,collectDrops,equip,readProfile,rollDrop,salvage,salvageValue} from '../dist/armory.mjs';
import {generate,heroStats,leaveShop,restore,rollSkill,selectEncounterTactic,rollEncounterDie,resolveEncounterDie,snapshot,startRun,tick} from '../dist/game.mjs';
const save = r => restore(JSON.parse(JSON.stringify(snapshot(r))));
const legacy = readProfile({version:1,gold:100,owned:['iron'],loadouts:{knight:{Armor:'iron'}}});
assert.equal(legacy.copies.iron,1);
assert.equal(legacy.loadouts.knight.Armor,'iron');
assert.equal(legacy.gold,100);
assert.equal(legacy.lastClass,null);
assert.equal(readProfile({lastClass:'unknown'}).lastClass,null);
assert.equal(readProfile({lastClass:'amazon'}).lastClass,'amazon');
assert.equal(choices('knight','Helm').length,6);
assert.equal(salvage(legacy,'iron'),false);
const karlGift=readProfile({owned:['iron']});
assert(karlGift.owned.includes('karl-4'));
assert.equal(karlGift.copies['karl-4'],1);
const karlReload=readProfile(JSON.parse(JSON.stringify(karlGift)));
assert.equal(karlReload.copies['karl-4'],1);
const migratedKarl=readProfile({karlGiftClaimed:true,owned:['karl'],copies:{karl:2},
  loadouts:{knight:{Weapon:'karl'}}});
assert.equal(migratedKarl.copies.karl,1);
assert.equal(migratedKarl.copies['karl-4'],1);
assert.equal(migratedKarl.loadouts.knight.Weapon,'karl-4');
assert.equal(readProfile(JSON.parse(JSON.stringify(migratedKarl))).copies['karl-4'],1);
const removedTestKarl=readProfile({karlGiftClaimed:true,karlLegendaryGiftClaimed:true,
  karlSuperTestGiftClaimed:true,owned:['karl-5'],copies:{'karl-5':1},
  loadouts:{knight:{Weapon:'karl-5'}}});
assert(!removedTestKarl.owned.includes('karl-5'));
assert.equal(removedTestKarl.copies['karl-4'],1);
assert.equal(removedTestKarl.loadouts.knight.Weapon,'karl-4');
assert.equal(readProfile(JSON.parse(JSON.stringify(removedTestKarl))).copies['karl-4'],1);
const spareTestKarl=readProfile({karlGiftClaimed:true,karlLegendaryGiftClaimed:true,
  karlSuperTestGiftClaimed:true,owned:['karl-5'],copies:{'karl-5':2}});
assert.equal(spareTestKarl.copies['karl-5'],1);
assert(salvage(karlReload,'karl-4'));
assert(!readProfile(JSON.parse(JSON.stringify(karlReload))).owned.includes('karl-4'));
assert.equal(catalog.karl.owner,null);
assert.equal(catalog.karl.slot,'Weapon');
assert.equal(catalog.karl.name,'K.A.R.L.');
assert.equal(catalog['karl-4'].tier,4);
assert.equal(catalog['karl-4'].bonus.attack,13);

const rolls = {drops:[]};
for (const source of ['enemy','chest']) {
  const odds = source==='enemy' ? .02 : .06;
  const n = rolls.drops.length;
  rollDrop(rolls,source,()=>odds);
  assert.equal(rolls.drops.length,n);
  for (const [tier,roll] of [.9,.3,.1,.02,.001].entries()) {
    const values = [odds-.001,roll,.8];
    rollDrop(rolls,source,()=>values.shift());
    assert.equal(catalog[rolls.drops.at(-1)].tier,tier);
  }
}

for (const item of Object.values(catalog)) {
  const owner = item.owner ?? 'knight';
  const p = readProfile({karlGiftClaimed:true,karlLegendaryGiftClaimed:true});
  let r = startRun(1,owner);
  r.drops = [item.id,item.id];
  r = save(r);
  collectDrops(p,r);
  collectDrops(p,save(r));
  assert.equal(p.copies[item.id],2);
  assert(equip(p,owner,item.id));
  assert(salvage(p,item.id));
  assert(!salvage(p,item.id));
  assert.equal(p.gold,salvageValue(item));
  const loaded = readProfile(JSON.parse(JSON.stringify(p)));
  assert.equal(loaded.loadouts[owner][item.slot],item.id);
  assert.deepEqual(save(startRun(5,owner,loaded)).perks,item.bonus);
  if (item.owner) assert(!equip(p,owner==='knight'?'amazon':'knight',item.id));
}
const p=readProfile({karlGiftClaimed:true,karlLegendaryGiftClaimed:true});
collectDrops(p,{drops:['iron-4','war-4','blood-4','might-4']});
for (const id of p.owned) assert(equip(p,'barbarian',id));
const r=startRun(8,'barbarian',p);
r.corpses.push({...r.hero,roll:null});
r.phase='skill';
assert(rollSkill(r,()=>.8));
assert.equal(r.shoutAttacks,9);
assert.equal(r.defense,7);
assert.equal(heroStats(r).attack,21); // Includes the Epic weapon bonus carried into Legendary.
r.phase='shop';
assert.equal(leaveShop(r).defense,10);

// Drive real boss kills through the engine with boosted test heroes.
let seed=22;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let i=0;i<40;i++) {
  const world=generate(i,6);
  let run={...startRun(i,['knight','amazon','barbarian','necromancer'][i%4]),...world,
    hero:{...world.start,hit:0,facing:1},floor:6,hp:2000,maxHp:2000,power:35};
  const boss=run.enemies.find(e=>e.kind==='boss');
  for(let t=0;t<18000&&boss.hp;t++) {
    const count=run.drops?.length ?? 0;
    if(run.phase==='encounter'){
      selectEncounterTactic(run,0);
      rollEncounterDie(run,random);
      resolveEncounterDie(run,random);
    } else run=tick(run,1/60,random);
    if (!boss.hp) assert(run.drops.slice(count).some(id=>catalog[id].tier>=2));
  }
  assert.equal(boss.hp,0);
}
console.log('Loot tests passed');
