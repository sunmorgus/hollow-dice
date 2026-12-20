import assert from 'node:assert/strict';
import {startRun,tick,snapshot,restore,rollSkill,finishSkill} from '../dist/game.mjs';
import {readProfile,equip} from '../dist/armory.mjs';

const dt=1/60, random=()=>.5;
const step=(r,n=1,rng=random)=>{for(let i=0;i<n;i++)tick(r,dt,rng);};
const copy=r=>restore(JSON.parse(JSON.stringify(snapshot(r))));
function arena(owner) {
  const id=(owner==='amazon'?'quiver':'tome')+'-blast';
  const profile=readProfile({owned:[id]});
  assert(equip(profile,owner,id,'Secondary'));
  const r=startRun(42,owner,profile), room=r.rooms.at(-1);
  Object.assign(r.hero,{x:room.x+.5,y:room.y+.5,roomCell:room.cell,approach:null,stepWait:99});
  r.autoRoll=true;r.cooldown=999;r.petSkill.cooldown=99;r.chests=[];
  const model=r.enemies[0];
  r.enemies=[10,6,6,30,30].map((hp,i)=>({...model,x:r.hero.x-3+i*2,y:r.hero.y,
    kind:'enemy',index:0,hp,maxHp:hp,frozen:99,cooldown:99,sentry:false,raised:false}));
  return r;
}
function shot(r,i,damage,element='blast'){
  const target=r.enemies[i];
  r.shots.push({x:target.x,y:target.y,target:i,kind:'bow',element,hit:damage===null?null:{damage}});
}
for(const owner of ['amazon','necromancer']){
  let r=arena(owner);
  shot(r,0,null);step(r);
  assert(!r.enemies[0].blastMarked);
  shot(r,0,2);step(r);
  assert(r.enemies[0].blastMarked);
  assert.deepEqual(r.enemies.map(e=>e.hp),[8,6,6,30,30]);
  assert.equal(r.effects.filter(e=>e.burst).length,0);
  r=copy(r);
  // A later non-elemental finishing hit can detonate a marked corpse.
  shot(r,0,8,'ignite');step(r);
  assert.equal(r.enemies[0].hp,0);
  assert(!r.enemies[0].blastMarked);
  assert.equal(r.enemies[1].splash,6);
  assert.equal(r.effects.filter(e=>e.burst).length,1);
  assert.equal(r.enemies[2].hp,6);
  r=copy(r);
  step(r);
  assert.deepEqual(r.enemies.map(e=>e.hp),[0,0,0,24,30]);
  assert(r.enemies[3].blastMarked);
  assert(!r.enemies[4].blastMarked);
  assert.equal(r.kills,3);
  // Chain survivor stays primed; its eventual death restarts the chain.
  shot(r,3,24,'ignite');step(r,2);
  assert.equal(r.enemies[4].hp,24);
  assert(r.enemies[4].blastMarked);
  assert.equal(r.kills,4);
  step(r,10);
  assert.equal(r.enemies[4].hp,24);
  assert.equal(r.kills,4);

  // Manual corpse skill pauses cannot drop or replay pending explosions.
  r=arena(owner);r.autoRoll=false;
  shot(r,0,10);step(r,1,()=>.1);
  assert.equal(r.phase,'skill');
  assert.equal(r.enemies[1].splash,6);
  r=copy(r);assert(rollSkill(r,()=>.1));assert(finishSkill(r));
  step(r);
  assert.deepEqual(r.enemies.map(e=>e.hp),[0,0,0,24,30]);
  assert.equal(r.kills,3);
  assert.equal(r.phase,'running');

  // A target with no mark cannot explode from a plain killing blow.
  r=arena(owner);shot(r,0,10,'ignite');step(r,3);
  assert.equal(r.enemies[1].hp,6);
  assert(!r.enemies[1].blastMarked);
  assert.equal(r.effects.filter(e=>e.burst).length,0);
}
console.log('Corpse Explosion: misses, marks, lethal hits, delayed kills, chains, surviving marks, range, saves and manual rolls passed');
