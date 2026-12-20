import assert from 'node:assert/strict';
import {floorRecord} from '../dist/game.mjs';
import {catalog} from '../dist/armory.mjs';
import {drawItem} from '../dist/item-art.mjs';

const empty = floorRecord();
assert.deepEqual(empty,{best:0,bestClass:null,classBests:{}});
const knight = floorRecord(empty,{floor:5,classId:'knight'});
assert.deepEqual(knight,{best:5,bestClass:'knight',classBests:{knight:5}});
assert.deepEqual(floorRecord(knight,{floor:5,classId:'amazon'}),{...knight,classBests:{knight:5,amazon:5}});
assert.deepEqual(floorRecord(knight,{floor:1,classId:'barbarian'}).classBests,{knight:5,barbarian:1});
const record = floorRecord(knight,{floor:6,classId:'necromancer'});
assert.deepEqual(floorRecord(JSON.parse(JSON.stringify(record))),{best:6,bestClass:'necromancer',classBests:{knight:5,necromancer:6}});
const old = floorRecord({best:5,profile:{lastClass:'amazon'}});
assert.deepEqual(old,{best:5,bestClass:null,classBests:{}});
assert.deepEqual(floorRecord(old,{floor:5,classId:'knight'}),knight);
assert.deepEqual(floorRecord({...record,...empty}),empty);

const axes=Object.values(catalog).filter(i=>i.owner==='barbarian' && i.slot==='Weapon' && i.art?.shape!=='hatchet');
assert.equal(axes.length,157);
for(const axe of axes) {
  const pixels=new Map();
  const ctx={clearRect(){},fillRect(x,y,w,h){
    for(let i=x;i<x+w;i++) for(let j=y;j<y+h;j++) pixels.set(i+','+j,this.fillStyle);
  }};
  drawItem({getContext:()=>ctx},axe.base,axe.art);
  const center=[...Array(24).keys()].find(x=>pixels.get(x+',8')==='#ffca69' && [x-1,x,x+1].every(i=>pixels.get(i+',21')==='#ffca69'));
  assert(center!==undefined,axe.id);
  for(let y=15;y<=19;y++) assert(['#a76140','#743b30'].includes(pixels.get(center+','+y)),axe.id);
}
console.log('Floor records and axe icons passed');
