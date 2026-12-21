import assert from 'node:assert/strict';
import {catalog,readProfile,equip,fitsSlot,rollDrop,bank,equipmentProcs,gearDetails,gearDeltas,migrateGear} from '../dist/armory.mjs';
import {startRun,tick,heroStats,snapshot,restore,generate,resolveEncounterDie} from '../dist/game.mjs';
import {encodeBackup,decodeBackup} from '../dist/backups.mjs';
const dt=1/60,json=o=>JSON.parse(JSON.stringify(o)),copy=r=>restore(json(snapshot(r)));
const classes=['knight','amazon','barbarian','necromancer','druid'];
const weapons=Object.values(catalog).filter(i=>i.slot==='Weapon');
for(const item of weapons){
  assert(item.owner||item.id==='karl-5',item.id);
  for(const owner of classes){
    const allowed=item.owner===owner||item.id==='karl-5';
    assert.equal(fitsSlot(owner,item,'Weapon'),allowed,item.id+' '+owner);
    assert.equal(fitsSlot(owner,item,'Secondary'),allowed&&owner==='barbarian');
  }
}
for(const owner of classes){
  const p=readProfile({owned:['wayfarer-4','karl-5','wind','blood','fang','grovestaff']});
  assert(equip(p,owner,'karl-5'));
  if(owner!=='knight')assert(!equip(p,owner,'wayfarer-4'));
}
for(const item of Object.values(catalog)){
  const proc=equipmentProcs[item.slot];if(!proc)continue;
  assert.equal(item.bonus[proc.key],proc.chance[item.tier]);
  assert.match(gearDetails(item,{}).description,/on (weapon hit|dodge)/);
}
// All classes can loot incompatible gear: no class input affects drop selection.
const drops=classes.map(classId=>{
  const r={classId,floor:6};
  for(let i=0;i<1000;i++){
    const rolls=[.5,(i+.5)/1000];let j=0;
    rollDrop(r,'boss',()=>rolls[j++]);
  }
  return r.drops;
});
for(const d of drops)assert.deepEqual(d,drops[0]);
assert(classes.every(c=>drops[0].some(id=>catalog[id].slot==='Weapon'&&catalog[id].owner===c)));
const old=readProfile({owned:['wayfarer-4','karl-5'],copies:{'wayfarer-4':2,'karl-5':1},loadouts:{amazon:{Weapon:'wayfarer-4'},barbarian:{Weapon:'karl-5'}},enhancements:{wayfarer:7}});
assert.equal(old.loadouts.amazon.Weapon,undefined);
assert.equal(old.loadouts.barbarian.Weapon,'karl-5');
assert.equal(old.copies['wayfarer-4'],2);assert.equal(old.enhancements.wayfarer,7);

function arena(owner,gear){
  const p=readProfile({owned:Object.values(gear)});
  for(const [slot,id] of Object.entries(gear))assert(equip(p,owner,id,slot));
  const r=startRun(42,owner,p),room=r.rooms.at(-1);
  Object.assign(r.hero,{x:room.x+.5,y:room.y+.5,roomCell:room.cell,approach:null,reposition:null,stepWait:99});
  r.autoRoll=true;r.petSkill.cooldown=10;r.chests=[];
  r.enemies=[{...r.enemies[0],x:r.hero.x+.85,y:r.hero.y,index:0,maxHp:10000,hp:10000,cooldown:999,frozen:0,sentry:false}];
  return {r,p,room};
}
function step(r,n=1,rng=()=>0){for(let i=0;i<n;i++)tick(r,dt,rng);}
{
  let {r,p}=arena('knight',{Weapon:'knight-iron-4'});
  const base=heroStats(r).attack;
  step(r,1,()=>.99);assert(!r.weaponSurgeTime); // Miss.
  r.cooldown=0;step(r,1,()=>0);assert.equal(r.weaponSurgeTime,3);
  assert(Math.abs(heroStats(r).attack-base*1.15)<1e-8);
  r.cooldown=0;step(r,1);assert(r.weaponSurgeTime<3); // Doesn't refresh while active.
  bank(p,r);
  const record={best:0,bestClass:null,classBests:{}};
  const save={profile:p,run:json(snapshot(r)),camp:false,...record,recordBeforeRun:record,
    speed:1,autoRoll:true,autoShop:true,autoReplay:true,autoSalvage:false,autoSalvageTier:0,autoRuns:0};
  r=restore((await decodeBackup(await encodeBackup(JSON.stringify(save)))).data.run);
  assert(r.weaponSurgeTime>0&&r.weaponSurgeTime<3);
  r.cooldown=999;step(r,180);assert(Math.abs(r.weaponSurgeTime)<1e-8);assert.equal(heroStats(r).attack,base);
}
{
  // Ranged proc must happen on impact, not projectile launch.
  let {r}=arena('amazon',{Weapon:'amazon-iron-4'});
  r.enemies[0].x=r.hero.x+3;
  step(r,1);assert.equal(r.shots.length,1);assert(!r.weaponSurgeTime);
  step(r,15);assert(r.weaponSurgeTime>0);
}
{
  // An off-hand can trigger its own proc even when the main hand is empty.
  let {r}=arena('barbarian',{Secondary:'blood-4'});
  step(r,1);assert(!r.weaponSurgeTime);
  step(r,12);assert(r.weaponSurgeTime>0);
}
function dodge(r,success=true,rng=()=>0){
  const e=r.enemies[0];e.frozen=0;e.cooldown=.1;
  e.aim={x:r.hero.x+(success?2:0),y:r.hero.y,remaining:dt};
  r.cooldown=999;step(r,1,rng);
}
{
  let {r}=arena('knight',{Armor:'iron-4',Ring:'vigor-4'});
  r.hp-=12;
  const hp=r.hp,def=r.defense;
  dodge(r);
  assert.equal(r.hp,hp+Math.ceil(r.maxHp*.05));
  assert.equal(r.defense,def+Math.ceil(r.maxHp*.08));
  assert(r.effects.some(e=>e.text==='Evaded'));
  const a=copy(r);assert.equal(a.hp,r.hp);assert.equal(a.defense,r.defense);
  step(a,1);assert.equal(a.hp,r.hp); // no duplicate reward after reload
}
{
  let {r}=arena('knight',{Armor:'iron-4',Ring:'vigor-4'});
  r.hp-=12;const hp=r.hp,def=r.defense;
  dodge(r,true,()=>.99);assert.equal(r.hp,hp);assert.equal(r.defense,def);
  dodge(r,false);assert(r.hp+r.defense<hp+def); // a hit, not a dodge
}
{
  let {r}=arena('knight',{Armor:'iron-4',Ring:'vigor-4'});
  r.defense=r.maxHp*2;r.shieldCapacity=r.defense;
  dodge(r);assert.equal(r.hp,r.maxHp);assert.equal(r.defense,r.maxHp*2);
}
{
  // Incoming aimed projectile: only grant the proc after the sidestep and miss.
  let {r}=arena('amazon',{Armor:'iron-4',Ring:'vigor-4'});
  r.hero.stepWait=0;r.hero.readRoom=0;r.hp-=10;r.cooldown=999;
  const hp=r.hp,def=r.defense;
  r.arrows=[{x:r.hero.x+2.5,y:r.hero.y,dx:-1,dy:0,range:3,damage:10,room:r.hero.roomCell}];
  step(r,1);assert.equal(r.hp,hp);assert.equal(r.defense,def);
  r=copy(r);step(r,30);
  assert.equal(r.hp,hp+Math.ceil(r.maxHp*.05));assert.equal(r.defense,def+Math.ceil(r.maxHp*.08));
}
{
  // The boss D6 dodge is a confirmed dodge, a block or counter is not.
  for(const value of [4,5,6]){
    let {r}=arena('knight',{Armor:'iron-4',Ring:'vigor-4'});
    const world=generate(42,6);
    Object.assign(r,world,{floor:6,phase:'encounter'});
    const b=r.enemies.findIndex(e=>e.kind==='boss');
    r.enemies[b].stage=1;
    r.pendingRoll={kind:'phase',caster:b,slot:0,value,room:r.rooms.at(-1).cell,faces:['guard','guard']};
    r.hp-=12;const hp=r.hp,def=r.defense;
    assert(resolveEncounterDie(r,()=>0));
    if(value===5){
      assert.equal(r.hp,hp+Math.ceil(r.maxHp*.05));
      assert.equal(r.defense,def+Math.ceil(r.maxHp*.08));
    }else assert(r.hp<=hp&&r.defense<=def);
  }
}
{
  // Ground telegraph: reward the hero only if they actually leave the radius before impact.
  for(const evaded of [true,false]){
    let {r}=arena('knight',{Armor:'iron-4',Ring:'vigor-4'});
    r.hp-=12; const hp=r.hp,def=r.defense;
    r.hero.zones=[{x:r.hero.x+(evaded?3:0),y:r.hero.y,type:'slam',delay:dt/2,radius:1.7,damage:5,life:1,tick:0,evaded:true}];
    step(r,1);
    if(evaded){assert.equal(r.hp,hp+Math.ceil(r.maxHp*.05));assert.equal(r.defense,def+Math.ceil(r.maxHp*.08));}
    else assert(r.hp+r.defense<hp+def);
  }
}
console.log('Weapon restrictions, universal K.A.R.L., shared loot, rarity affixes, landed melee/ranged/off-hand hits, timed buffs, confirmed dodges, caps, and backups passed');
