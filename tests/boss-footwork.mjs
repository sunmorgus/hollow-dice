import assert from 'node:assert/strict';
import {startRun,generate,tick,snapshot,restore} from '../dist/game.mjs';
import {bossType} from '../dist/depths.mjs';

const dt=1/60;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function duel(owner,floor,wall=false){
  const world=generate(42,floor), room=world.rooms.at(-1);
  const r={...startRun(42,owner),...world,floor,autoRoll:true};
  Object.assign(r.hero,{x:wall?room.left+.85:room.x+.5,
    y:wall?room.top+.85:room.y+.5,roomCell:room.cell});
  r.hero.approach=null;
  const b=world.enemies.find(e=>e.kind==='boss');
  Object.assign(b,{x:r.hero.x+1,y:r.hero.y,seated:false,begun:true,
    stage:bossType(b).moves.length-1,hp:50000,maxHp:50000,castTimer:999,cooldown:.52});
  r.enemies=[b];r.chests=[];r.hp=r.maxHp=5000;r.petSkill.cooldown=999;
  return {r,room,b};
}

for(const owner of ['knight','barbarian','amazon','necromancer']){
  for(const floor of [6,12,18,24,30,36,42,48,54,60,66]){
    const {r,room,b}=duel(owner,floor,floor===66);
    let steps=0,travel=0,hitFrames=0,previous=null,last=-9999,saved=false;
    for(let frame=0;frame<1200;frame++){
      const pos={x:b.x,y:b.y},hp=r.hp,active=!!b.bossStep;
      tick(r,dt);
      if(r.hp<hp)hitFrames++;
      if(b.bossStep){
        travel+=gap(b,pos);
        assert(b.x>=room.left && b.x<room.left+room.width && b.y>=room.top && b.y<room.top+room.height);
      }
      if(!active && b.bossStep){
        steps++;
        assert(frame-last>=90,'attacks have recovery windows');
        last=frame;
        assert(b.walking && b.fleeing);
        if(previous)assert.notDeepEqual(b.bossStep,previous);
        previous={...b.bossStep};
        if(!saved){
          saved=true;
          const a=restore(JSON.parse(JSON.stringify(snapshot(r)))), copy=structuredClone(r);
          for(let i=0;i<60;i++){tick(a,dt);tick(copy,dt);}
          assert.deepEqual(JSON.parse(JSON.stringify(snapshot(a))),JSON.parse(JSON.stringify(snapshot(copy))));
        }
      }
    }
    console.log({owner,floor,steps,travel:travel.toFixed(1),hitFrames,damage:50000-b.hp});
    assert(steps>=3 && travel>=3 && hitFrames>0 && b.hp<50000 && r.phase==='running');
  }
}
console.log('Repeatable boss footwork, attack windows, arena bounds and mid-step saves passed');
