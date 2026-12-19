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
    scrollIntoView:noop,focus:noop,setAttribute:noop,querySelectorAll:()=>[],getContext:()=>context,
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
assert.equal(ui['camp-title'].textContent,'Camp');
assert.match(ui.party.textContent,/Amazon/);
assert(ui['equipment-room'].hidden && ui['kennel-room'].hidden);
ui['visit-smith'].click();
assert(!ui['smith-room'].hidden && ui['hero-room'].hidden);
assert.equal(ui.stock.children.length,8);
assert.equal(ui['camp-title'].textContent,'Aiden’s forge');
const tip=ui['forge-guide'].textContent;
ui['talk-aiden'].click();
assert.match(ui['forge-guide'].textContent,/knife/);
ui['talk-aiden'].click();
assert.notEqual(ui['forge-guide'].textContent,tip);
assert.equal(ui.stock.children.length,8);
ui['camp-back'].click();
assert(!ui['camp-hub'].hidden);

run.phase='lost';
saved={profile,run:snapshot(run),best:5,bestClass:'amazon'};
ui=await reload();
ui.enter.click();
ui['visit-kennel'].click();
assert(!ui['kennel-room'].hidden && ui['equipment-room'].hidden);
assert.equal(ui['camp-title'].textContent,"Cole's Kennel");
assert.match(ui['cole-line'].textContent,/How was your day/);
const beforeChat=structuredClone(saved.profile);
ui['cole-good'].click();
assert.match(ui['cole-line'].textContent,/best part/);
ui['cole-rough'].click();
assert.match(ui['cole-line'].textContent,/sit with me/);
ui['cole-story'].click();
assert.match(ui['cole-line'].textContent,/dinosaurs.*Link/);
ui['cole-story'].click();
assert.match(ui['cole-line'].textContent,/Dozer/);
assert.deepEqual(saved.profile,beforeChat);
assert.equal(ui.pets.children.length,3);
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
assert.match(ui.party.textContent,/Hummer/);
ui['visit-garden'].click();
assert(!ui['garden-room'].hidden && ui['equipment-room'].hidden && ui['kennel-room'].hidden);
assert.equal(ui['camp-title'].textContent,"Natalie's Greenhouse");
assert.match(ui['herbalist-line'].textContent,/Hummer/);
assert.match(ui['herbalist-name'].textContent,/^Natalie/);
ui['talk-herbalist'].click();
const greeting=ui['herbalist-line'].textContent;
ui['talk-herbalist'].click();
assert.notEqual(ui['herbalist-line'].textContent,greeting);
ui['talk-herbalist'].click();
assert.match(ui['herbalist-name'].textContent,/^Natalia/);
assert.equal(ui['herbalist-line'].lang,'es');
ui['talk-herbalist'].click();
assert.match(ui['herbalist-name'].textContent,/^Natalie/);
assert.equal(ui['herbalist-line'].lang,'en');
ui['camp-back'].click();
assert(ui['garden-room'].hidden && !ui['camp-hub'].hidden);
assert.deepEqual(saved.profile,settled);
ui['visit-hero'].click();
assert(!ui['hero-room'].hidden && ui['smith-room'].hidden);
assert.match(ui['tent-class'].textContent,/Amazon/);
// Salvage a duplicate, equip the original, then enhance it in camp.
function findButton(el,prefix) {
  if (el.clickHandler && el.textContent?.startsWith(prefix)) return el;
  for (const child of el.children ?? []) {
    const button=findButton(child,prefix);
    if (button) return button;
  }
}
assert(!ui.stock.hidden && !ui.slots.hidden && !ui['pack-tools'].hidden);
assert.equal(ui.stock.children.length,2);
ui.slots.children[1].click();
assert.equal(ui.stock.children.length,1);
findButton(ui.compare,'Equip').click();
assert(!ui.stock.hidden && !ui.slots.hidden);
assert(findButton(ui.compare,'Unequip'));
ui.slots.children[1].click();
assert.equal(ui.stock.children.length,2);
ui['filter-arm'].click();
assert.equal(ui.stock.children.length,1);
ui.stock.children.find(el=>el.title.includes('Iron Breastplate')).click();
findButton(ui.compare,'Salvage extra').click();
assert.equal(saved.profile.scrap,1);
assert(!findButton(ui.compare,'Enhance ·'));
findButton(ui.compare,'Visit Aiden').click();
assert(!ui['smith-room'].hidden && ui['hero-room'].hidden);
ui['shop-tab'].click();
ui['enhance-gear'].click();
const enhanceButton=findButton(ui.compare,'Enhance · 60g');
assert(enhanceButton && !enhanceButton.disabled);
enhanceButton.click();
assert.equal(saved.profile.scrap,0);
assert.equal(saved.profile.gold,153);
assert.equal(saved.profile.enhancements.iron,1);
ui=await reload();
assert.equal(saved.profile.loadouts.amazon.Armor,'iron');
ui['visit-hero'].click();
ui['back-classes'].click();
ui['class-options'].children[1].click();
assert(!ui['camp-hub'].hidden);
ui.descend.click();
assert.equal(saved.run.enhancements.iron,1);
assert.equal(saved.run.maxHp,44);
assert(!saved.camp);
assert.equal(saved.run.floor,1);
assert.equal(saved.run.classId,'amazon');
console.log('Camp reload, defeat rewards, cancellation, forfeiture and next run passed');

// The last Uncommon Pact Seal becomes Rare and retains its +2 enhancement.
saved={camp:true,profile:readProfile({gold:1000,forgeXp:65,lastClass:'necromancer',
  owned:['pact-1'],enhancements:{pact:2},loadouts:{necromancer:{Ring:'pact-1'}}})};
ui=await reload();
ui['visit-smith'].click();
ui['upgrade-gear'].click();
findButton(ui.compare,'Upgrade ·').click();
assert.equal(saved.profile.loadouts.necromancer.Ring,'pact-2');
assert(!saved.profile.owned.includes('pact-1'));
assert(saved.profile.owned.includes('pact-2'));
const afterForge=saved.profile.gold;
ui=await reload();
ui['visit-hero'].click();
assert.equal(saved.profile.loadouts.necromancer.Ring,'pact-2');
assert(ui.slots.children[3].children.some(child=>child.textContent==='Rare'));
ui.slots.children[3].click();
assert.equal(ui['camp-title'].textContent,'Hero & Gear');
assert(!ui.slots.hidden && !ui.stock.hidden);
ui['camp-back'].click();
assert(!ui['camp-hub'].hidden);
const fresh=startRun(42,'necromancer',saved.profile);
assert.equal(fresh.maxHp,startRun(42,'necromancer',profile).maxHp+4);
assert.equal(fresh.perks.critChance,2);
saved.profile.owned.push('pact-1');
saved.profile.copies['pact-1']=1;
saved.profile.loadouts.necromancer.Ring='pact-1';
ui=await reload();
ui['visit-smith'].click();
ui['upgrade-gear'].click();
ui.slots.children[3].click();
findButton(ui.compare,'Equip Rare Pact Seal +2').click();
assert.equal(saved.profile.loadouts.necromancer.Ring,'pact-2');
assert.equal(saved.profile.gold,afterForge);
console.log('Pact Seal forging, existing copies, free equip, reload and combat stats passed');

// A detour for scrap must keep the project safe, even if it is unequipped.
saved={camp:true,profile:readProfile({gold:100,forgeXp:0,lastClass:'knight',
  owned:['iron','steel'],copies:{iron:1,steel:2}})};
ui=await reload();
ui['visit-smith'].click();
ui['enhance-gear'].click();
ui.stock.children.find(el=>el.title.includes('Iron Breastplate')).click();
assert(!findButton(ui.compare,'Upgrade ·'));
findButton(ui.compare,'Find gear to salvage').click();
assert.equal(ui.stock.children.length,1);
assert.match(ui.stock.children[0].title,/Steel Helm/);
findButton(ui.compare,'Salvage extra').click();
assert.equal(saved.profile.copies.steel,2);
assert(ui['salvage-dialog'].open);
ui['confirm-salvage'].click();
assert.equal(saved.profile.scrap,1);
assert.equal(saved.profile.copies.steel,1);
ui['return-project'].click();
assert.match(ui.stock.children.find(el=>el.title.includes('Iron')).title,/Iron Breastplate/);
findButton(ui.compare,'Enhance · 60g').click();
assert.equal(saved.profile.enhancements.iron,1);
assert.equal(saved.profile.scrap,0);
ui['upgrade-gear'].click();
assert(!findButton(ui.compare,'Enhance ·'));
assert(!findButton(ui.compare,'Upgrade ·'));
assert(findButton(ui.compare,'Check enhancement'));
console.log('Forge tabs, protected project, salvage confirmation and return passed');

// A legacy claim flag alone is insufficient evidence to delete a Legendary.
saved={camp:true,profile:{lastClass:'knight',karlLegendaryGiftClaimed:true,
  owned:['karl-4'],copies:{'karl-4':2},gold:77,scrap:3,loadouts:{knight:{Weapon:'karl-4'}}}};
ui=await reload();
ui['visit-hero'].click();
const giveBack=findButton(ui.compare,'Return free K.A.R.L.');
giveBack.click();
assert(ui['return-karl-dialog'].open);
assert.equal(saved.profile.copies['karl-4'],2);
ui['return-karl-dialog'].close();
ui['confirm-return-karl'].click();
assert.equal(saved.profile.copies['karl-4'],2);
giveBack.click();
ui['confirm-return-karl'].click();
assert(!ui['return-karl-dialog'].open);
ui['confirm-return-karl'].click();
assert.equal(saved.profile.copies['karl-4'],1);
assert.equal(saved.profile.gold,77);
assert.equal(saved.profile.scrap,3);
assert.equal(saved.profile.loadouts.knight.Weapon,'karl-4');
ui=await reload();
ui['visit-hero'].click();
findButton(ui.compare,'Unequip').click();
assert(!findButton(ui.compare,'Return free K.A.R.L.'));
saved={camp:true,profile:{lastClass:'knight',karlLegendaryGiftClaimed:true,owned:['karl-4']}};
ui=await reload();
ui['visit-hero'].click();
findButton(ui.compare,'Return free K.A.R.L.').click();
assert(ui['return-karl-dialog'].open);
ui['confirm-return-karl'].click();
assert.equal(ui['camp-status'].textContent,'Returned one Legendary K.A.R.L.');
ui=await reload();
assert.deepEqual(saved.profile.owned,[]);
