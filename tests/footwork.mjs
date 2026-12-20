import assert from 'node:assert/strict';
import {startRun,tick,snapshot,restore} from '../dist/game.mjs';

function duel(owner,index){
  const r=startRun(42,owner);
  const room=r.rooms.at(-1);
  Object.assign(r.hero,{x:room.x+.5,y:room.y+.5});
  r.enemies=[{...r.enemies[0],x:r.hero.x+(index===-1?4:.85),y:r.hero.y,
    index,kind:'enemy',hp:50000,maxHp:50000,cooldown:.52,sentry:false}];
  r.hp=r.maxHp=5000;
  r.chests=[];
  r.petSkill.cooldown=90;
  return r;
}
for(const owner of ['knight','barbarian','amazon','necromancer']){
  const r=duel(owner,0);
  let moves=0,hits=0,evades=0,last=-9999;
  for(let frame=0;frame<1200;frame++){
    const hp=r.hp,wait=r.hero.stepWait??0;
    tick(r,1/60);
    if(hp>r.hp)hits++;
    if(r.effects.some(e=>e.text==='Evaded' && e.time===.72))evades++;
    if(r.hero.stepWait>wait){
      moves++;
      assert(frame-last>=190);
      last=frame;
      assert(r.hero.walking);
      const room=r.rooms.at(-1),p=r.hero.reposition;
      assert(p.x>room.left && p.y>room.top && p.x<room.left+room.width && p.y<room.top+room.height);
      if(moves===2){
        const saved=JSON.parse(JSON.stringify(snapshot(r)));
        const a=restore(saved),b=structuredClone(r);
        assert.equal(a.hero.stepWait,r.hero.stepWait);
        assert.deepEqual(a.hero.reposition,r.hero.reposition);
        for(let i=0;i<60;i++){tick(a,1/60);tick(b,1/60);}
        assert.deepEqual(JSON.parse(JSON.stringify(snapshot(a))),JSON.parse(JSON.stringify(snapshot(b))));
      }
    }
  }
  console.log({owner,moves,hits,evades});
  assert(moves>=2 && hits>0 && evades>0 && r.enemies[0].hp<50000);
  // Same projectile crosses the stationary hero while footwork is on cooldown.
  for(const ready of [true,false]){
    const a=duel(owner,-1);
    a.hero.roomCell=a.rooms.at(-1).cell;
    a.hero.stepWait=ready?0:2;
    a.arrows=[{x:a.hero.x+2.5,y:a.hero.y,dx:-1,dy:0,range:3,damage:10,room:a.hero.roomCell}];
    a.enemies[0].cooldown=10;
    a.enemies[0].x=a.hero.x+.9;
    a.enemies[0].index=0;
    for(let i=0;i<22;i++)tick(a,1/60);
    assert.equal(a.hp,ready?5000:4990);
  }
}
