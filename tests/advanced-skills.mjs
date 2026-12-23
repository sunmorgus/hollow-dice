import assert from 'node:assert/strict';
import {readProfile,advancedSkills,advancedUnlocked,trainMasterSkill,bank,petSkills} from '../dist/armory.mjs';
import {startRun,tick,rollSkill,finishSkill,snapshot,restore,SPECIAL_RULES,whirlwindActive,validAdvancedState} from '../dist/game.mjs';
import {encodeBackup,decodeBackup} from '../dist/backups.mjs';

const dt=1/60, rng=()=>.6, gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function steps(r,n){for(let i=0;i<n;i++)tick(r,dt,rng);}
const json=o=>JSON.parse(JSON.stringify(o));
const copy=r=>restore(json(snapshot(r)));
function corpse(r,roll=.6){
  r.phase='skill';r.corpses.push({cell:r.hero.roomCell,x:r.hero.x,y:r.hero.y,roll:null,time:3});
  assert(rollSkill(r,()=>roll));assert(finishSkill(r));
}
function arena(owner,offsets,ranks=[3,3]){
  const p=readProfile({mastery:{[owner]:{ranks,xp:0}}});
  const r=startRun(42,owner,p),room=r.rooms.at(-1);
  Object.assign(r.hero,{x:room.x+.5,y:room.y+.5,roomCell:room.cell,approach:null,reposition:null,stepWait:99});
  r.autoRoll=true;r.cooldown=999;r.petSkill.cooldown=petSkills[r.petSkill.id].cooldown;r.chests=[];
  const model=r.enemies[0];
  r.enemies=offsets.map(([x,y])=>({...model,x:r.hero.x+x,y:r.hero.y+y,index:0,hp:10000,maxHp:10000,frozen:99,cooldown:99,sentry:false,raised:false}));
  return {r,room,p};
}
for(const owner of Object.keys(advancedSkills)){
  const p=readProfile({mastery:{[owner]:{ranks:[3,2],xp:0}}});
  assert(!advancedUnlocked(owner,p.mastery[owner].ranks,p.mastery[owner].masterSkill));
  let r=startRun(1,owner,p);corpse(r);assert(!r.special&&!r.bearTime);
  p.mastery[owner].ranks=[3,3];
  assert(!advancedUnlocked(owner,p.mastery[owner].ranks,p.mastery[owner].masterSkill));
  r=startRun(1,owner,p);corpse(r);assert(!r.special&&!r.bearTime);
  p.mastery[owner].xp=10;assert(trainMasterSkill(p,owner));
  assert(advancedUnlocked(owner,p.mastery[owner].ranks,p.mastery[owner].masterSkill));
  r=startRun(1,owner,p);corpse(r,0);assert(!r.special&&!r.bearTime);
  corpse(r);
  if(owner==='druid')assert(r.bearTime>0);
  else {assert.deepEqual(r.special,{kind:owner,phase:'armed'});assert.deepEqual(copy(r).special,r.special);}
  for(const other of Object.keys(advancedSkills).filter(o=>o!==owner)){
    const test=startRun(1,other,p);corpse(test);assert(!test.special&&!test.bearTime);
  }
}

async function backup(r,p){
  bank(p,r);
  const before={best:0,bestClass:null,classBests:{}};
  const save={profile:p,run:json(snapshot(r)),camp:false,...before,recordBeforeRun:before,speed:1,autoRoll:true,autoShop:true,autoReplay:true,autoSalvage:false,autoSalvageTier:0,autoRuns:0};
  const file=await encodeBackup(JSON.stringify(save));
  return restore((await decodeBackup(file)).data.run);
}
{
  let {r,p}=arena('knight',[[2,0],[3,0],[6,0]]);
  corpse(r);steps(r,9);assert.equal(r.special.phase,'active');
  assert(r.enemies.every(e=>e.hp===10000));
  r=await backup(r,p);steps(r,24);
  const blast=r.effects.find(e=>e.visual==='holy-blast');
  assert(blast && blast.time>0 && blast.duration===.9);
  assert.equal(blast.radius,SPECIAL_RULES.knight.radius);
  assert.equal(blast.x,r.enemies[0].x);
  assert.equal(blast.y,r.enemies[0].y);
  const damage=Math.round(r.power*SPECIAL_RULES.knight.multiplier);
  assert.deepEqual(r.enemies.map(e=>10000-e.hp),[damage,damage,0]);assert(!r.special);
  steps(r,60);assert.deepEqual(r.enemies.map(e=>10000-e.hp),[damage,damage,0]);
  assert(!r.effects.some(e=>e.visual==='holy-blast'),'The holy explosion expires without replaying damage');
}
{
  let {r,p}=arena('amazon',[[1.5,0],[3,0]]);
  corpse(r);steps(r,1);assert.equal(r.special.hits,3);
  const stationary={x:r.special.x,y:r.special.y};
  r=await backup(r,p);
  for(const e of r.enemies){e.frozen=0;e.cooldown=0;}
  const hp=r.hp;
  // Retreat away from the stationary image while foes converge and hit it.
  steps(r,75);assert.equal(r.hp,hp);assert(!r.special||r.special.hits<3);
  if(r.special){assert.equal(r.special.x,stationary.x);assert.equal(r.special.y,stationary.y);}
  steps(r,310);assert(!r.special);
}
{
  let {r,p,room}=arena('barbarian',[[1.5,0],[2.6,0],[6,0]]);
  corpse(r);steps(r,1);assert(whirlwindActive(r));
  const start={x:r.hero.x,y:r.hero.y},vertices=json(r.special.vertices);
  assert.equal(vertices.length,3);assert(gap(vertices[1],vertices[2])>1);
  steps(r,23);assert(r.special.pulses>=1);assert(gap(r.hero,start)>1);
  r=await backup(r,p);
  for(let i=0;i<125;i++){steps(r,1);assert(r.hero.x>=room.left&&r.hero.x<room.left+room.width&&r.hero.y>=room.top&&r.hero.y<room.top+room.height);}
  assert(!whirlwindActive(r));assert(r.enemies[0].hp<10000);assert.equal(r.enemies[2].hp,10000);
}
{
  let {r,p}=arena('necromancer',[[1,0],[3,0],[4.8,0],[6.3,0]]);
  corpse(r);r.ally=null;steps(r,10);assert(r.enemies[0].novaPoison);assert(!r.enemies[1].novaPoison);
  r=await backup(r,p);steps(r,40);
  assert(r.enemies.slice(0,3).every(e=>e.novaPoison));assert(!r.enemies[3].novaPoison);
  steps(r,240);
  const damage=Math.round(r.power*SPECIAL_RULES.necromancer.multiplier)*3;
  assert.deepEqual(r.enemies.map(e=>10000-e.hp),[damage,damage,damage,0]);
  assert(r.enemies.every(e=>!e.novaPoison));
}
assert(!validAdvancedState({classId:'knight',ranks:[3,2],special:{kind:'knight',phase:'armed'}}));
console.log('Advanced skills: 3/2 lock, 3/3 unlock, class isolation, unsuccessful rolls, backup/restore, grenade radius, decoy targeting, triangular spin and expanding poison passed');
