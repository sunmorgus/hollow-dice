import assert from 'node:assert/strict';
import {companions,readProfile} from '../dist/armory.mjs';
import {startRun,heroStats} from '../dist/game.mjs';
import {drawCamp,drawClassPortrait} from '../dist/art.mjs';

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
console.log('Companion art, profile migration and saved choices passed');
