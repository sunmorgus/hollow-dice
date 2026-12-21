import assert from 'node:assert/strict';
import {catalog,readProfile,rollDrop,equip,forge,forgeOffer,canSalvage,salvageThroughTier,salvageCommons} from '../dist/armory.mjs';
import {startRun,restore,snapshot,floorRecord} from '../dist/game.mjs';
import {encodeBackup,decodeBackup} from '../dist/backups.mjs';

const supers=Object.values(catalog).filter(i=>i.tier===5);
assert.equal(supers.length,13);
const rolled=new Set();
for(let i=0;i<13000;i++){
  const run={}, rolls=[(i+.5)/13000,(i+.5)/13%1];
  rollDrop(run,'boss',()=>rolls.shift());
  assert.equal(catalog[run.drops[0]].tier===5,i<13);
  if(i<13) rolled.add(run.drops[0]);
}
assert.deepEqual(rolled,new Set(supers.map(i=>i.id)));
for(const source of ['enemy','chest']) {
  const r={};
  rollDrop(r,source,()=>0);
  assert.equal(catalog[r.drops[0]].tier,4);
}
for(const item of supers) {
  const id=item.base+'-4', owner=item.owner??'knight';
  if(item.base==='karl') {
    assert(!catalog[id]);
    continue;
  }
  const p=readProfile({forgeXp:120,gold:100000,scrap:2500,owned:[id],enhancements:{[item.base]:10}});
  assert(equip(p,owner,id));
  assert.equal(forgeOffer(p,id).next.id,item.id);
  for(const missing of [{forgeXp:119},{gold:99999},{scrap:2499},{enhancements:{[item.base]:9}}]) {
    const q=structuredClone({...p,...missing}), before=structuredClone(q);
    assert(!forge(q,owner,id));
    assert.deepEqual(q,before);
  }
  assert(forge(p,owner,id));
  assert.deepEqual(p.copies,{[item.id]:1});
  assert.equal(p.gold+p.scrap,0);
  assert.equal(p.loadouts[owner][item.slot],item.id);
  assert.deepEqual(readProfile(p),p);
}
const b='barbarian';
for(const item of Object.values(catalog).filter(i=>i.slot==='Weapon' && (!i.owner || i.owner===b))) {
  const p=readProfile({owned:[item.id]});
  assert(equip(p,b,item.id));
  assert(!equip(p,b,item.id,'Secondary'));
  assert(!startRun(1,b,p).perks.dual);
  p.copies[item.id]=3;
  assert(equip(p,b,item.id,'Secondary'));
  assert(canSalvage(p,item.id));
  if(item.tier<=3) salvageThroughTier(p,3);
  else p.copies[item.id]--;
  assert.equal(p.copies[item.id],2);
  assert(!canSalvage(p,item.id));
  assert.equal(salvageCommons(p).count,0);
  assert.deepEqual(readProfile(p),p);
  assert.equal(restore(snapshot(startRun(1,b,p))).perks.dual,1);
}
const p=readProfile({owned:['blood','wind'],copies:{blood:2},gold:1000,forgeXp:120});
assert(!equip(p,b,'wind','Secondary'));
assert(equip(p,b,'blood'));
assert(equip(p,b,'blood','Secondary'));
assert(forge(p,b,'blood'));
assert.deepEqual(p.loadouts[b],{Weapon:'blood-1',Secondary:'blood'});
const camp={profile:p,...floorRecord(),camp:false,recordBeforeRun:floorRecord(),speed:1,autoRuns:0,
  autoRoll:false,autoReplay:false,autoShop:false,autoSalvage:false,autoSalvageTier:0,run:snapshot(startRun(2,b,p))};
const roundTrip=async data=>(await decodeBackup(await encodeBackup(JSON.stringify(data)))).data;
assert.deepEqual((await roundTrip(camp)).run.loadout,p.loadouts[b]);
Object.assign(p,{owned:['karl-4','karl-5'],copies:{'karl-4':2,'karl-5':1},enhancements:{karl:6}});
p.loadouts[b]={Weapon:'karl-4'};
Object.assign(camp.run,{loadout:p.loadouts[b],enhancements:p.enhancements,drops:['karl-3'],dropNotice:{id:'karl-3',time:2}});
const converted=await roundTrip(camp);
assert.deepEqual(converted.profile.copies,{'wayfarer-4':2,'karl-5':1});
assert.deepEqual(converted.profile.enhancements,{wayfarer:6,karl:6});
assert.equal(converted.run.dropNotice.id,'wayfarer-3');
assert.deepEqual(converted.run.drops,['wayfarer-3']);
assert.equal(restore(camp.run).loadout.Weapon,undefined);
assert.equal(converted.profile.loadouts[b].Weapon,undefined);
assert.equal(converted.profile.copies['wayfarer-4'],2);
console.log('Super Legendary odds, crafting, both weapon slots and old saves passed');
