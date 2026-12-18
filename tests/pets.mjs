import assert from 'node:assert/strict';
import {companions,readProfile} from '../dist/armory.mjs';
import {startRun,heroStats,generate,SIZE} from '../dist/game.mjs';
import {drawCamp,drawClassPortrait,garyPose,advanceGaryPose} from '../dist/art.mjs';

const original=readProfile({gold:100,lastClass:'necromancer',owned:['lich'],loadouts:{necromancer:{Helm:'lich'}}});
assert.equal(original.pet,'husky');
assert.equal(companions.beagle.name,'Hummer');
assert.equal(companions.demon.name,'Lord Gary');
assert.equal(readProfile({pet:'unknown'}).pet,'husky');
const expected=heroStats(startRun(2,'necromancer',original));
const portraits=new Set(), pets=new Set();
const ctx={drawImage(image){this.last=image},fillRect(){},clearRect(){}};
const canvas={width:112,height:112,getContext:()=>ctx};
globalThis.document={createElement:()=>({getContext:()=>ctx})};
for(const [id,pet] of Object.entries(companions)) {
  const saved=JSON.parse(JSON.stringify({...original,pet:id}));
  const profile=readProfile(saved);
  assert.deepEqual(profile,saved);
  assert.deepEqual(heroStats(startRun(2,'necromancer',profile)),expected);
  drawClassPortrait(canvas,pet.portrait);
  portraits.add(ctx.last);
  drawCamp(canvas,'necromancer',id);
  pets.add(ctx.last);
}
assert.equal(portraits.size,3);
assert.equal(pets.size,3);

// Probe both edges and the middle of each tile, including doorway turns.
for (const floor of [1,2,6]) {
  const {map}=generate(4182748254,floor);
  for (let i=0;i<map.length;i++) {
    if (!map[i]) continue;
    for (const dx of [.01,.5,.99]) for (const dy of [.01,.5,.99]) {
      const pose=garyPose(map,{x:i%SIZE+dx,y:Math.floor(i/SIZE)+dy});
      const x=Math.round(pose.x*25), y=Math.round(pose.y*25);
      // Include tail sway, trot and the ground shadow.
      for (let row=Math.floor((y-32)/25);row<=Math.floor((y+1)/25);row++)
        for (let col=Math.floor((x-22)/25);col<=Math.floor((x+21)/25);col++)
          assert.ok(map[row*SIZE+col], 'Gary overlaps a wall');
    }
  }
}
// Switch the target abruptly around an L bend, then return through it.
const map=new Uint8Array(SIZE*SIZE);
for (let i=4;i<=10;i++) {
  for (const row of [4,5]) map[row*SIZE+i]=1;
  for (const col of [9,10]) map[i*SIZE+col]=1;
}
const start={x:5,y:5.5}, end={x:10,y:10};
let pose=advanceGaryPose({map},0,start);
for (const target of [end,start]) {
  for (let i=0;i<120;i++) {
    const {x,y}=pose;
    pose=advanceGaryPose({map},1/60,target);
    assert.ok(Math.hypot(pose.x-x,pose.y-y)<=10/60+1e-8);
    assert.equal(garyPose(map,pose),pose);
  }
  assert.ok(Math.hypot(pose.x-target.x,pose.y-target.y)<.02);
  assert.equal(pose.walking,false);
}
console.log('Companion art, wall clearance, profile migration and saved choices passed');
