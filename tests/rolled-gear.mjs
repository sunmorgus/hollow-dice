import assert from 'node:assert/strict';
import {catalog,readProfile,collectDrops,rollDrop,enhance,forge,canSalvage,salvageThroughTier,gearDeltas,classBonuses} from '../dist/armory.mjs';
import {smith,dropped} from '../dist/rolls.mjs';
import {startRun,snapshot,restore,floorRecord,consumePotion,tick} from '../dist/game.mjs';
import {encodeBackup,decodeBackup} from '../dist/backups.mjs';
let state=1;
const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
const ids=Object.keys(catalog);
for(const id of ids){
 const item=catalog[id],rolled=dropped(item,random);
 assert(Object.hasOwn(catalog,rolled),rolled);
 const gear=catalog[rolled];
 assert.equal(gear.base,item.base);
 assert.equal(gear.rolls?.length??0,item.tier===5?0:Math.min(item.tier,3));
 gearDeltas(gear,item,{});
}
assert.deepEqual(Object.keys(catalog),ids);
for(const bad of ['iron~dodge.99~','iron~speed.6~','iron~dodge.5~unknown','iron~dodge.4,dodge.4~','iron~dodge.4~ruby~']){
 assert(!Object.hasOwn(catalog,bad));
}
const a={seed:12,floor:6},b={...a};
for(const run of [a,b])for(let n=0;n<10;n++)rollDrop(run,'boss',()=>.31);
assert.deepEqual(a,b);assert(new Set(a.drops).size>1);
const p=readProfile({forgeXp:150,gold:10000,scrap:200,lastClass:'amazon',owned:['ember-2','silk-3','hawk-3'],loadouts:{amazon:{Weapon:'ember-2',Armor:'silk-3'}}});
collectDrops(p,a);collectDrops(p,a);
assert.equal(p.owned.length,13);
let id='ember-2';
for(const [mode,choice] of [['enchant'],['enchant'],['socket','jade'],['reforge',0]]){
 id=smith(p,catalog[id],mode,choice,random);
 assert(id);assert.equal(p.loadouts.amazon.Weapon,id);
 assert.deepEqual(readProfile(JSON.parse(JSON.stringify(p))),p);
}
assert(enhance(p,id));assert(forge(p,'amazon',id));
id=p.loadouts.amazon.Weapon;
assert.equal(catalog[id].gem,'jade');assert.equal(catalog[id].tier,3);
assert.equal(p.enhancements.ember,1);
p.locked.push('hawk-3','silk-3');
assert(!canSalvage(p,'hawk-3'));assert(!smith(p,catalog['hawk-3'],'socket','ruby'));
salvageThroughTier(p,3);assert.deepEqual(p.owned.sort(),[id,'hawk-3','silk-3'].sort());
assert.deepEqual(readProfile(JSON.parse(JSON.stringify(p))).locked,p.locked);
const record=floorRecord({best:7,bestClass:'amazon'});
const camp={profile:p,run:null,camp:true,...record,speed:1,autoRoll:true,autoReplay:true,autoShop:true,autoRuns:0,autoSalvage:false,autoSalvageTier:0};
const round=async obj=>(await decodeBackup(await encodeBackup(JSON.stringify(obj)))).data;
assert.deepEqual(await round(camp),camp);
const run=startRun(123,'amazon',p);
assert.deepEqual(restore(JSON.parse(JSON.stringify(snapshot(run)))).perks,run.perks);
await round({...camp,camp:false,run:snapshot(run),recordBeforeRun:record});
const set={Weapon:'ember-4~first.1,master.20~',Armor:'silk-3~dodge.5~',Ring:'brew-3~potion.20~'};
assert.equal(classBonuses('amazon',set,{},[0,0],false).master,undefined);
assert.equal(classBonuses('amazon',set,{},[0,0],false).multishot,undefined);
const stats=classBonuses('amazon',set,{},[3,3],true);
assert.equal(stats.multishot,16);assert.equal(stats.master,20);assert.equal(stats.dodge,9);
const q=readProfile({owned:Object.values(set),loadouts:{amazon:set}});
let sim=startRun(23,'amazon',q,1,{mend:1});
sim.hp=1;consumePotion(sim,'mend');assert.equal(sim.hp,1+Math.ceil(sim.maxHp*.36));
for(let i=0;i<3600&&sim.phase==='running';i++)sim=tick(sim,1/60);
assert(Number.isFinite(sim.hp));
console.log('Gear rolls, forge, locks, backups, mastery and combat passed');
