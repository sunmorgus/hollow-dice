import assert from 'node:assert/strict';
import {combatTextPlacement} from '../dist/art.mjs';
import {readProfile,equip} from '../dist/armory.mjs';
import {startRun,tick} from '../dist/game.mjs';

function verifyLayout(labels,x,y,w=300,h=400) {
  const occupied=[];
  for (const width of labels) {
    const box=combatTextPlacement(occupied,x,y,width,18,w,h);
    assert(box,'Every label should remain visible');
    assert(box.x>=2 && box.y>=2 && box.x+box.w<=w-2 && box.y+box.h<=h-2);
  }
  for (let i=0;i<occupied.length;i++) for (let j=i+1;j<occupied.length;j++) {
    const a=occupied[i],b=occupied[j];
    assert(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y+a.h<=b.y || b.y+b.h<=a.y,'Combat labels overlap');
  }
  return occupied;
}
const [fireRect,totalRect]=verifyLayout([70,110],150,90); // "Fire +3" and labeled damage, same position and frame.
assert.equal(Math.abs(totalRect.y-fireRect.y),19); // One pixel gap, not the former 28px spacing.
verifyLayout([70,24,40,32],4,-10); // edge of screen, overlapping effects
verifyLayout([70,24,24,70,24],295,384); // mobile corner and repeated hits
verifyLayout([600,24],150,100); // long notification fits screen

// The fire bonus is part of the displayed total damage, not another full hit.
// Test all three elemental secondary users, including the new Druid.
for (const [id,secondary] of [['druid','focus-ignite'],['amazon','quiver-ignite'],['necromancer','tome-ignite']]) {
  const profile=readProfile({owned:[secondary]});
  assert(equip(profile,id,secondary));
  const run=startRun(1,id,profile);
  run.enemies=[{...run.enemies[0],index:0,x:run.hero.x+.8,y:run.hero.y,hp:100,maxHp:100,cooldown:500}];
  tick(run,1/60,()=>.5);
  const damage=run.shots[0].hit.damage+3;
  run.cooldown=999;
  for(let n=0;n<10;n++)tick(run,1/60,()=>.5);
  assert.equal(run.enemies[0].hp,100-damage);
  const fire=run.effects.find(e=>e.text==='Fire +3');
  const hit=run.effects.find(e=>e.text===`Total DMG ${damage}`);
  assert(fire && hit);
  assert.equal(fire.x,hit.x);
  assert.equal(fire.y,hit.y);
  verifyLayout([70,110],150,90);
}
console.log('Combat labels fit without overlap, including fire bonus and total damage for all elemental heroes');
