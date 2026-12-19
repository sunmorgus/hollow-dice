import assert from 'node:assert/strict';
import {generate, startRun, tick, snapshot, restore, HERO_CLASSES, leaveShop, upgradeGear} from '../dist/game.mjs';

const seed=4182748254;
const step=1/60;
const directions=new Set();
for(const id of Object.keys(HERO_CLASSES)) {
  for(const floor of [6,12,18]) {
    for(const n of [seed,0,1,3,4,5,6,7,8,9]) {
      const world=generate(n,floor);
      const end=world.rooms.at(-1);
      directions.add(Math.sign(end.x+.5-world.start.x)+','+Math.sign(end.y+.5-world.start.y));
      let r={...startRun(n,id),...world,floor,hp:1,hero:{...world.start,facing:1,hit:0}};
      let resumed=false;
      for(let t=0;t<240 && !r.chests[0].opened;t++) {
        r=tick(r,step);
        if(!resumed && r.hero.roomCell===end.cell) {
          r=restore(JSON.parse(JSON.stringify(snapshot(r))));
          resumed=true;
        }
      }
      assert(resumed);
      assert(r.chests[0].opened);
      assert(!r.chests[1].opened);
      assert.equal(r.mats,1);
      assert(r.hp>1);
      assert(!r.shots.length);
      assert(r.enemies.every(e=>e.hp===e.maxHp));
      assert(r.enemies.find(e=>e.kind==='boss').seated);
    }
  }
}
assert.equal(directions.size,4);

// Replay the reported seed from camp with each single workshop choice.
for(const upgrade of [null,'attack','accuracy','health','defense']) {
  let r=startRun(seed,'necromancer');
  r.autoRoll=true;
  let opened=false, reached=false, bought=false;
  for(let t=0;t<60000 && r.phase!=='lost';t++) {
    if(r.phase==='shop') {
      if(upgrade && !bought) bought=upgradeGear(r,upgrade);
      r=leaveShop(r);
    }
    const {floor,hp}=r;
    r=tick(r,step);
    if(r.floor!==6) continue;
    if(floor===5) assert.equal(r.hp,hp);
    if(!opened && r.chests[0].opened) {
      assert(r.hp>hp || hp===r.maxHp);
      opened=true;
    }
    if(!r.enemies.find(e=>e.kind==='boss').seated) {
      assert(opened);
      reached=true;
      break;
    }
  }
  if(upgrade) assert(bought);
  assert(reached);
}
console.log('Boss entrance tonic passed for every class and direction, including reloads and the reported seed');

// Open a chest with a controlled roll, including bonus tonics and equipped gear.
function openTonic(run,roll,bonus=false) {
  const target={...run.hero,reward:bonus?'Gold cache':'Tonic',extraTonic:bonus};
  run.chests=[target];
  run.goal={kind:'chest',target};
  const before=run.hp;
  tick(run,step,()=>roll);
  assert(target.opened);
  return run.hp-before;
}
for (const maxHp of [40,80,160]) {
  const r=startRun(seed,'knight',{loadouts:{knight:{Ring:'brew'}}});
  r.maxHp=maxHp;
  r.hp=1;
  assert.equal(openTonic(r,.5),Math.round(maxHp*.315));
  assert.match(r.message,/31.5%/);
  assert.equal(openTonic(r,.999,true),Math.round(maxHp*.375));
  r.hp=maxHp-2;
  assert.equal(openTonic(r,.5),2);
  assert.equal(r.defense,0);
  const shield=Math.round(maxHp*.315);
  assert.equal(openTonic(r,.5),0);
  assert.equal(r.defense,shield);
  assert.match(r.message,/31.5% · \+\d+ shield/);
  assert.equal(openTonic(r,.5,true),0);
  assert.equal(r.defense,2*shield);
  const resumed=restore(JSON.parse(JSON.stringify(snapshot(r))));
  assert.equal(resumed.defense,2*shield);
  assert.equal(resumed.shieldCapacity,2*shield);
  const enemy=resumed.enemies[0];
  resumed.enemies=[enemy];
  Object.assign(enemy,{x:resumed.hero.x+.6,y:resumed.hero.y,cooldown:0,index:0,hp:100});
  resumed.cooldown=5;
  for(let i=0;i<60 && resumed.defense===2*shield;i++) tick(resumed,step,()=>.5);
  assert(resumed.defense<2*shield);
  assert.equal(resumed.hp,maxHp);
}
const geared=startRun(seed,'knight',{loadouts:{knight:{Ring:'brew-1',Armor:'salve',Helm:'relic'}}});
geared.phase='shop';
geared.mats=100;
assert(upgradeGear(geared,'health'));
geared.phase='running';
geared.hp=1;
assert.equal(openTonic(geared,.08),Math.round(geared.maxHp*.415));
console.log('Tonic scaling, stacked gear, workshop health and overheal caps passed');
