import assert from 'node:assert/strict';
import {readProfile,bank} from '../dist/armory.mjs';
import {available,learn,enroll,trees,unlock,respec,earned,total} from '../dist/barbarian.mjs';
import {startRun,rollSkill,finishSkill,snapshot,restore,tick,floorRecord,leaveShop} from '../dist/game.mjs';
import {encodeBackup,decodeBackup} from '../dist/backups.mjs';
const hero='barbarian',copy=x=>JSON.parse(JSON.stringify(x));
const legacy=readProfile({gold:100,mastery:{barbarian:{ranks:[3,3],xp:0,masterSkill:true}}});
const old=startRun(42,hero,legacy),training=legacy.mastery.barbarian;
assert.equal(enroll(training),180);
assert.equal(enroll(training),0);
assert.equal(training.book.active,'fury');
assert.equal(total(training.book),5);
assert.equal(available(training),1);
assert.equal(earned(training),180);
assert.equal(restore(copy(snapshot(old))).perks.shout,3);
assert.equal(startRun(42,hero,legacy).perks.ultimate,'Whirlwind');
assert(respec(legacy));assert.equal(training.xp,180);
assert.equal(available(training),6);assert.equal(legacy.gold,0);
const partial=readProfile({mastery:{barbarian:{ranks:[2,1],xp:11}}}).mastery.barbarian;
assert.equal(enroll(partial),45);assert.equal(partial.xp,56);
assert.equal(available(partial),3);
function build(key){
  const id='barbarian-iron-4~first.1,second.1,master.20~';
  const p=readProfile({owned:[id,'blood'],loadouts:{barbarian:{Weapon:id,Secondary:'blood'}},mastery:{barbarian:{xp:100}}});
  const s=p.mastery.barbarian;
  enroll(s);
  assert(!learn(s,key,1));
  for(let i=0;i<5;i++){
    assert(!unlock(s,key));assert(learn(s,key,i));
  }
  assert(!learn(s,key,0));
  assert(unlock(s,key));assert.equal(s.xp,90);assert(!unlock(s,key));
  assert.deepEqual(readProfile(copy(p)).mastery.barbarian,s);
  return p;
}
function arena(p){
 const r=startRun(42,hero,p),room=r.rooms.at(-1);
 Object.assign(r.hero,{x:room.x+.5,y:room.y+.5,roomCell:room.cell,approach:null,reposition:null,stepWait:99});
 r.autoRoll=true;r.cooldown=999;r.chests=[];
 const model=r.enemies[0];
 r.enemies=[1,2,3].map(x=>({...model,x:r.hero.x+x,y:r.hero.y,index:0,hp:10000,maxHp:10000,frozen:99,cooldown:99,sentry:false,raised:false}));
 return r;
}
function corpse(r){
 r.phase='skill';r.corpses.push({cell:r.hero.roomCell,x:r.hero.x,y:r.hero.y,roll:null,time:3});
 assert(rollSkill(r,()=>.8));assert(finishSkill(r));
}
const steps=(r,n)=>{for(let i=0;i<n;i++)r=tick(r,1/60,()=>.5);return r;};
async function round(r,p){
 bank(p,r);
 const record=floorRecord({best:7,bestClass:hero});
 const save={profile:p,run:snapshot(r),camp:false,...record,recordBeforeRun:record,speed:1,autoRoll:true,autoReplay:false,autoShop:false,autoRuns:0,autoSalvage:false,autoSalvageTier:0};
 const loaded=(await decodeBackup(await encodeBackup(JSON.stringify(save)))).data;
 const next=restore(loaded.run);
 assert.deepEqual(next.perks,r.perks);assert.deepEqual(next.special,r.special);
 assert.deepEqual(next.retinue,r.retinue);return next;
}
for(const key of Object.keys(trees)){
  const p=build(key);
  let r=arena(p);
  assert.equal(r.perks.dual,1);
  assert.equal(r.perks.barb[trees[key].skills[1][0]],2);
  assert.equal(r.perks.barb[trees[key].skills[2][0]],2);
  assert.equal(r.perks.ultimate,trees[key].ultimate);
  r.hp-=10;
  const hp=r.hp,shield=r.defense;
  r.book.trigger='boss';corpse(r);
  if(key==='cry'){
    assert.equal(r.hp,hp+4);assert.equal(r.defense,shield+2);
    assert.equal(r.shoutAttacks,5+4+3); // Base, Echo with gear, Bloodied Axe.
  }
  steps(r,3);assert.equal(r.special.phase,'armed');
  r=await round(r,p);
  r.book.trigger='crowd';steps(r,2);
  if(key==='fury'){
    assert.equal(r.special.phase,'active');
    r=await round(r,p);
    steps(r,155);assert(!r.special);
  }else{
    assert(!r.special);
    if(key==='cry'){
      assert(r.enemies.every(e=>e.stagger>1));
      r=await round(r,p);
      steps(r,95);assert(r.enemies.every(e=>!e.stagger));
    }else{
      assert.equal(r.defense,shield+35);
      assert.equal(r.perks.block,6);assert.equal(r.perks.thorns,2);
    }
  }
  assert(r.enemies.some(e=>e.hp<10000));
  let sim=startRun(77,hero,p);sim.autoRoll=true;
  for(let frame=0;frame<14000;frame++){
    if(sim.phase==='shop')sim=leaveShop(sim);
    if(sim.phase!=='running')break;
    sim=tick(sim,1/60);
    if(frame%900===0)sim=restore(copy(snapshot(sim)));
  }
  assert(Number.isFinite(sim.hp)&&sim.kills>0);
  console.log(key,'trigger, gear, backup and combat passed',sim.floor,sim.kills);
}
const mixed=readProfile({mastery:{barbarian:{xp:9900}}});
const m=mixed.mastery.barbarian;enroll(m);
for(const key of Object.keys(trees)){
  for(let i=0;i<5;i++)assert(learn(m,key,i));
  assert(unlock(m,key));
}
for(const key of Object.keys(trees))for(let i=0;i<5;i++)for(let n=0;n<2;n++)assert(learn(m,key,i));
assert.equal(available(m),0);assert.equal(total(m.book),45);assert(!learn(m,'iron',0));
assert.deepEqual(readProfile(copy(mixed)).mastery.barbarian,m);
