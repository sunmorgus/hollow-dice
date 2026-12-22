import assert from 'node:assert/strict';
import {drawDruidGemGlow,drawCampStaffs,drawCampsite} from '../dist/art.mjs';

function recorder() {
  const fills=[],images=[];
  return {fills,images,fillStyle:'',fillRect(...r){fills.push([this.fillStyle,...r])},
    drawImage(...args){images.push(args)},clearRect(){}};
}
globalThis.document={createElement(){
  const ctx=recorder();
  return {width:0,height:0,getContext:()=>ctx,ctx};
}};
const glow=(facing,t)=>{
  const ctx=recorder();
  drawDruidGemGlow(ctx,10,20,2,facing,t);
  return ctx.fills;
};
assert.deepEqual(glow(1,0),glow(1,0));
assert.notDeepEqual(glow(1,0),glow(1,.86));
assert.deepEqual(glow(1,0).at(-1).slice(1),[58,26,4,2]);
assert.deepEqual(glow(-1,0).at(-1).slice(1),[14,26,4,2]);
assert(glow(1,0).every(([color])=>{
  const [red,green,blue]=[1,3,5].map(index=>parseInt(color.slice(index,index+2),16));
  return blue>red&&blue>green;
}),'Druid gem glow stays blue');
for(const id of ['druid','necromancer']){
  const base=recorder();
  drawCampsite({getContext:()=>base},id,'husky');
  assert.equal(base.images.length,1,'only pet is painted on fixed layer for animated staff hero');
  const first=recorder(),next=recorder();
  drawCampStaffs(first,id,0);
  drawCampStaffs(next,id,.25);
  assert.equal(first.images.length,5);
  assert.equal(next.images.length,5);
  if(id==='necromancer')assert.notEqual(first.images[3][0],next.images[3][0],'flame advances sprite pose');
  else assert.notDeepEqual(first.fills,next.fills,'gem pulses in camp');
}
const ctx=recorder();
drawCampStaffs(ctx,'knight',1);
assert.equal(ctx.images.length,5);
assert(ctx.fills.length>0,'selected hero ring and Druid glow are rendered');
console.log('Druid gem pulse, mirrored placement, static reduced-motion frame and both camp staff animations passed');
