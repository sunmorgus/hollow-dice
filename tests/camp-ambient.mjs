import assert from 'node:assert/strict';
import {drawCampAmbient} from '../dist/camp.mjs';

function frame(time) {
  const calls=[];
  const ctx={fillStyle:'',clearRect:(...r)=>calls.push(['clear',...r]),
    fillRect(...r){calls.push([this.fillStyle,...r])}};
  drawCampAmbient(ctx,time);
  assert.deepEqual(calls[0],['clear',0,0,240,352]);
  assert(calls.slice(1).every(([,x,y,w,h])=>[x,y,w,h].every(Number.isInteger)&&w>0&&h>0));
  return calls.slice(1);
}
const first=frame(0),next=frame(.7);
assert.deepEqual(frame(0),first,'still frame is deterministic');
assert.notDeepEqual(first,next);
const region=(paint,x1,y1,x2,y2)=>paint.filter(([,x,y,w,h])=>x+w>x1&&x<x2&&y+h>y1&&y<y2);
for(const [name,bounds] of [
  ['hero flag',[120,12,138,25]],['skills flag',[48,174,67,189]],
  ['chimney',[20,34,58,79]],['lantern',[78,93,91,113]],['campfire',[105,145,135,184]],['cabin chimney',[144,240,164,267]],['cabin lantern',[85,305,98,322]]
]) {
  assert.notDeepEqual(region(first,...bounds),region(next,...bounds),name+' must animate');
}
const clouds=paint=>paint.filter(([color])=>color==='#51445fba');
assert.equal(clouds(first).length,0);
assert(clouds(frame(12)).length>0);
assert.equal(clouds(frame(40)).length,0);
const sceneLighting=paint=>paint.filter(([color])=>typeof color==='string'&&color.startsWith('rgba('));
assert.equal(sceneLighting(frame(8*60-1)).length,0,'day/night rotation waits eight minutes');
assert(sceneLighting(frame(9*60)).some(([color])=>color.includes('107, 181, 197')),'day phase brightens the sky');
assert(sceneLighting(frame(21*60)).some(([color])=>color.includes('11, 24, 58')),'night phase darkens the camp');
assert(sceneLighting(frame(33*60)).some(([color])=>color.includes('107, 181, 197')),'day returns after the night phase');
assert(first.length<1000,'ambient layer should be much cheaper than repainting the full map');
console.log('Pixel-aligned camp flags, chimney smoke, lanterns, fire and intermittent cloud passed');
