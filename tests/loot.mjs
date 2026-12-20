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
assert.equal(choices('knight','Helm').length,38);
assert.equal(salvage(legacy,'iron'),false);
assert.deepEqual(readProfile().owned,[]);
for (const flags of [{},{karlGiftClaimed:true},{karlLegendaryGiftClaimed:true}]) {
  const profile=readProfile({...flags,owned:['iron']});
  assert.deepEqual(profile.copies,{iron:1});
  assert.deepEqual(readProfile(JSON.parse(JSON.stringify(profile))).owned,['iron']);
}
for (const id of ['karl','karl-4','karl-5']) {
  const original=readProfile({karlGiftClaimed:true,owned:[id],copies:{[id]:2},loadouts:{knight:{Weapon:id}}});
  assert.deepEqual(original.copies,{[id]:2});
  assert.equal(original.loadouts.knight.Weapon,id);
  assert.deepEqual(readProfile(original).copies,original.copies);
}
assert.equal(catalog.karl.owner,null);
assert.equal(catalog.karl.slot,'Weapon');
assert.equal(catalog.karl.name,'K.A.R.L.');
assert.equal(catalog['karl-4'].tier,4);
assert.equal(catalog['karl-4'].bonus.attack,catalog.karl.bonus.attack+2);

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
  const p = readProfile();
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
const p=readProfile();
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
