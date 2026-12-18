import assert from 'node:assert/strict';
import {readProfile,bank} from '../dist/armory.mjs';
import {startRun,snapshot} from '../dist/game.mjs';

// Load the real UI with a small in-memory DOM. No gameplay clock runs here.
const noop=()=>{};
const context=new Proxy({}, {get:()=>noop});
function element() {
  const classes=new Set();
  return {
    children:[],dataset:{},parentElement:{dataset:{}},style:{setProperty:noop},
    classList:{add:v=>classes.add(v),contains:v=>classes.has(v),toggle:noop},
    get lastChild(){return this.children.at(-1)},
    append(...nodes){this.children.push(...nodes)},
    replaceChildren(...nodes){this.children=nodes},
    addEventListener(name,fn){this[name+'Handler']=fn},
    click(){this.clickHandler({preventDefault:noop})},
    focus:noop,setAttribute:noop,querySelectorAll:()=>[],getContext:()=>context,
    showModal(){this.open=true},close(){this.open=false}
  };
}
let saved, version=0;
globalThis.localStorage={getItem:()=>JSON.stringify(saved),setItem:(_,data)=>{saved=JSON.parse(data)}};
globalThis.ResizeObserver=class {observe(){}};
globalThis.requestAnimationFrame=()=>1;
globalThis.matchMedia=()=>({matches:true,addEventListener:noop});
async function reload() {
  const nodes={};
  globalThis.window=element();
  globalThis.document={...element(),createElement:element,getElementById:id=>nodes[id]??=element()};
  await import('../dist/ui.mjs?load='+version++);
  return nodes;
}
const profile=readProfile({gold:150,forgeXp:12,lastClass:'amazon',owned:['iron']});
const run=startRun(42,'amazon',profile);
Object.assign(run,{floor:5,gold:48,drops:['iron','wind']});
bank(profile,run);
const before={best:3,bestClass:'knight'};
saved={profile,run:snapshot(run),best:5,bestClass:'amazon',recordBeforeRun:before};
let ui=await reload();
ui.restart.click();
assert.match(ui.forfeit.textContent,/48 gold/);
ui.reset.close();
window.pagehideHandler();
assert.equal(saved.run.gold,48);
ui=await reload();
ui.restart.click();
ui.confirm.click();
window.pagehideHandler();
assert.equal(saved.run,null);
assert(saved.camp);
assert.equal(saved.profile.gold,150);
assert.equal(saved.profile.forgeXp,12);
assert.deepEqual(saved.profile.copies,{iron:1});
assert.deepEqual(saved.profile.stock,profile.stock);
assert.equal(saved.best,3);
assert.equal(saved.bestClass,'knight');
ui=await reload();
assert(ui['class-picker'].open && !ui.camp.hidden);
assert.match(ui['camp-title'].textContent,/Amazon/);

run.phase='lost';
saved={profile,run:snapshot(run),best:5,bestClass:'amazon'};
ui=await reload();
ui.enter.click();
ui.pets.children[1].click();
window.pagehideHandler();
assert.equal(saved.run,null);
assert(saved.camp);
assert.equal(saved.profile.gold,198);
assert.equal(saved.profile.forgeXp,16);
assert.deepEqual(saved.profile.copies,{iron:2,wind:1});
const settled=structuredClone(saved.profile);
ui=await reload();
assert(ui['class-picker'].open && !ui.camp.hidden);
assert.deepEqual(saved.profile,settled);
assert.equal(saved.profile.pet,'beagle');
ui.descend.click();
assert(!saved.camp);
assert.equal(saved.run.floor,1);
assert.equal(saved.run.classId,'amazon');
console.log('Camp reload, defeat rewards, cancellation, forfeiture and next run passed');
