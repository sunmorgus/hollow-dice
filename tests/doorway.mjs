import assert from 'node:assert/strict';
import {startRun,tick,SIZE,heroClass,restore,snapshot} from '../dist/game.mjs';

const dt=1/60;
function arena(owner,x=10.02) {
  const r=startRun(1,owner);
  r.rooms=[{left:10,top:10,width:14,height:14,cell:1}];
  r.map.fill(0);
  for(let y=10;y<24;y++) for(let i=10;i<24;i++) r.map[y*SIZE+i]=1;
  for(let i=3;i<10;i++) r.map[16*SIZE+i]=1;
  Object.assign(r.hero,{x,y:16.5,roomCell:undefined});
  r.enemies=[{...r.enemies[0],x:15,y:16.5,index:0,kind:'enemy',hp:500,maxHp:500,cooldown:0,sentry:false}];
  r.chests=[];
  return r;
}
for(const owner of ['amazon','necromancer']){
  const r=arena(owner);
  const foe=r.enemies[0];
  foe.x=19; const hp=r.hp;
  tick(r,dt);
  assert(foe.pursuing && foe.x<19);
  assert(!r.shots.length);
  const goal={...r.hero.approach};
  for(let t=0;t<90&&!r.shots.length;t++) tick(r,dt);
  assert(r.shots.length);
  assert(r.hero.x>=11.5 && r.hero.x<goal.x);
  assert(Math.hypot(r.hero.x-goal.x,r.hero.y-goal.y)<=.48);
  for(let t=0;t<180 && r.hp===hp;t++) tick(r,dt,()=>0);
  assert(r.hp<hp,'melee foe can retaliate');

  const archer=arena(owner);
  archer.enemies[0].index=-1;
  tick(archer,dt);
  assert(archer.arrows.length,'archer responds before the first shot');

  const hall=arena(owner,8.5);
  hall.enemies[0].x=11.5;
  for(let t=0;t<15;t++) tick(hall,dt);
  assert(!hall.shots.length && !hall.enemies[0].pursuing);
  const corner=arena(owner,8.5);
  Object.assign(corner.enemies[0],{x:10.5,y:13.5,pursuing:true});
  tick(corner,dt);
  assert(!corner.shots.length,'corner blocks pursuing target');
  const chase=arena(owner,8.5);
  Object.assign(chase.enemies[0],{x:11.5,pursuing:true});
  tick(chase,dt);
  assert(chase.shots.length,'alert pursuer in clear line of sight');
  for(const reason of ['cooldown','distance','seated']){
    const delayed=arena(owner,13.5);
    Object.assign(delayed.hero,{roomCell:1,approach:{x:13.9,y:16.5}});
    if(reason==='distance') delayed.enemies[0].x=13.5+heroClass(owner).range+.2;
    if(reason==='cooldown') delayed.cooldown=.3;
    if(reason==='seated') delayed.enemies[0].seated=true;
    tick(delayed,dt);
    assert(!delayed.shots.length && delayed.hero.x>13.5,reason);
  }
  const seeded=startRun(1,owner);
  seeded.autoRoll=true;
  let t=0;
  while(!seeded.hero.approach && t++<500) tick(seeded,dt);
  assert(seeded.hero.approach);
  const copy=restore(JSON.parse(JSON.stringify(snapshot(seeded))));
  for(let i=0;i<100;i++){
    tick(copy,dt);
    tick(seeded,dt);
    assert.equal(copy.shots.length,seeded.shots.length);
    if(copy.shots.length) break;
  }
  assert(copy.shots.length);
}
console.log('Doorway, retaliation, hall, corner, range, throne, cooldown and resume passed');
