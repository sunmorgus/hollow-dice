import assert from 'node:assert/strict';
import {readProfile,bank} from '../dist/armory.mjs';
import {startRun,snapshot,restore,workshopPlan,generate,heroStats} from '../dist/game.mjs';
import {createPuzzle,beginPuzzle,puzzleReward} from '../dist/puzzles.mjs';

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
    prepend(...nodes){this.children.unshift(...nodes)},
    replaceChildren(...nodes){this.children=nodes},
    addEventListener(name,fn){this[name+'Handler']=fn},
    click(){this.clickHandler({preventDefault:noop})},
    scrollIntoView:noop,focus:noop,setAttribute:noop,querySelector:()=>null,querySelectorAll:()=>[],getContext:()=>context,
    showModal(){this.open=true},close(){this.open=false}
  };
}
let saved, version=0;
const gearKey='hollow-dice-rolled-gear-v1';let gearSeen=null;
let introSeen=null,druidSeen=null,nathanSeen=null;
const introKey='hollow-dice-boss-intro-v1';
const druidKey='hollow-dice-druid-intro-v1';
const nathanKey='hollow-dice-nathan-intro-v1';
const gameKey='hollow-dice-auto-v1';
let recoverySaved=null;
globalThis.localStorage={
  getItem:k=>k===gearKey?gearSeen:k===introKey?introSeen:k===druidKey?druidSeen:k===nathanKey?nathanSeen:k===gameKey?JSON.stringify(saved):k===gameKey+'-recovery'?recoverySaved:null,
  setItem:(k,data)=>{if(k===gearKey)gearSeen=data;else if(k===introKey)introSeen=data;else if(k===druidKey)druidSeen=data;else if(k===nathanKey)nathanSeen=data;else if(k===gameKey+'-recovery')recoverySaved=data;else if(k===gameKey)saved=JSON.parse(data)},
  removeItem:k=>{if(k===gearKey)gearSeen=null;else if(k===introKey)introSeen=null;else if(k===druidKey)druidSeen=null;else if(k===nathanKey)nathanSeen=null;else if(k===gameKey+'-recovery')recoverySaved=null;else if(k===gameKey)saved=null}
};
globalThis.ResizeObserver=class {observe(){}};
globalThis.requestAnimationFrame=()=>1;
globalThis.matchMedia=()=>({matches:true,addEventListener:noop});
let reloadCount=0;
globalThis.location={reload(){reloadCount++;window.pagehideHandler?.()}};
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
assert(ui['boss-intro'].open && ui['game-menu'].open);
assert(!ui['druid-intro'].open);
assert.equal(introSeen,null);
assert.equal(druidSeen,null);
ui['boss-intro'].close();
ui['boss-intro'].closeHandler();
assert.equal(introSeen,'1');
assert(ui['druid-intro'].open);
assert.equal(druidSeen,null);
// Reload as a returning player who has dismissed only the bosses notice.
ui=await reload();
assert(!ui['boss-intro'].open && ui['druid-intro'].open);
ui['druid-intro'].close();
ui['druid-intro'].closeHandler();
assert.equal(druidSeen,'1');
assert(ui['nathan-intro'].open);
assert.equal(nathanSeen,null);
ui=await reload();
assert(!ui['boss-intro'].open && !ui['druid-intro'].open && ui['nathan-intro'].open);
ui['nathan-intro'].close();ui['nathan-intro'].closeHandler();
assert(ui['gear-intro'].open);ui['gear-intro'].close();ui['gear-intro'].closeHandler();assert.equal(gearSeen,'1');
assert.equal(nathanSeen,'1');
assert(ui['game-menu'].open);
ui=await reload();
assert(!ui['nathan-intro'].open);
assert(!ui['boss-intro'].open && !ui['druid-intro'].open);
assert.equal(saved.run.floor,5);
// Previously dismissed announcements remain available on demand, without altering progress.
const newsSave=structuredClone(saved);
ui['menu-news'].click();
assert(ui['whats-new'].open && ui['game-menu'].open);
for (const [button,dialog] of [['news-druid','druid-intro'],['news-bosses','boss-intro'],['news-druid','druid-intro'],['news-nathan','nathan-intro']]) {
  ui[button].click();
  assert(ui[dialog].open && ui['whats-new'].open);
  ui[dialog].close();ui[dialog].closeHandler();
  assert(!ui[dialog].open && ui['whats-new'].open);
}
ui['news-close'].click();ui['whats-new'].closeHandler();
assert(!ui['whats-new'].open && ui['game-menu'].open);
assert.equal(introSeen,'1');assert.equal(druidSeen,'1');
assert.equal(nathanSeen,'1');
assert.deepEqual(saved,newsSave);
console.log('Nathan introduction queue, persistence, and replay passed');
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
ui['camp-menu-button'].click();
ui['camp-news'].click();
assert(ui['camp-menu'].open && ui['whats-new'].open);
ui['news-druid'].click();
assert(ui['druid-intro'].open);
ui['druid-intro'].close();ui['druid-intro'].closeHandler();
ui['news-close'].click();ui['whats-new'].closeHandler();
assert(ui['camp-menu'].open);
ui['camp-menu-close'].click();
assert(ui['equipment-room'].hidden && ui['kennel-room'].hidden);
ui['visit-smith'].click();
assert(!ui['smith-room'].hidden && ui['hero-room'].hidden);
assert.equal(ui.stock.children.length,10);
assert.equal(ui['camp-title'].textContent,'Aiden’s forge');
const tip=ui['forge-guide'].textContent;
ui['talk-aiden'].click();
assert.match(ui['forge-guide'].textContent,/knife/);
ui['talk-aiden'].click();
assert.notEqual(ui['forge-guide'].textContent,tip);
assert.equal(ui.stock.children.length,10);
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
assert.equal(ui['pet-skill'].textContent,'Treasure Howl');
ui['pet-train'].click();
assert.equal(saved.profile.training.beagle.rank,1);
assert.equal(saved.profile.training.husky.rank,0);
assert(ui['pet-train'].disabled);
ui.pets.children[2].click();
assert.equal(ui['pet-skill'].textContent,'Royal Poop');
ui.pets.children[1].click();
assert.match(ui['pet-rank'].textContent,/Rank 1/);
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
assert.match(ui['visit-kennel'].title,/Hummer/);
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
assert(ui['item-detail'].open);
findButton(ui.compare,'Salvage extra').click();
assert(ui['item-detail'].open);
ui['item-detail-close'].click();
assert(!ui['item-detail'].open);
ui.stock.children.find(el=>el.title.includes('Iron Breastplate')).click();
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
ui['camp-heroes'].children[1].click();
assert(!ui['camp-hub'].hidden);
ui.descend.click();
assert(ui.route.open);
assert.equal(ui.routes.children.length,5);
ui.nightmare.click();
assert(ui.nightmare.disabled);
assert.equal(ui.routes.children[4].children[2].textContent,"Reach 49");
assert(ui.routes.children[4].disabled);
ui.routes.children[4].click();
assert.equal(ui["route-start"].textContent,"Start floor 1");
ui["route-back"].click();
assert(!ui.route.open && saved.camp);
ui.descend.click();
ui["route-start"].click();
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
assert.equal(fresh.perks.critChance,1.24);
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

saved={camp:true,profile:readProfile({lastClass:'barbarian',owned:['blood'],copies:{blood:2},
  loadouts:{barbarian:{Weapon:'blood'}}})};
ui=await reload();
ui['visit-hero'].click();
ui['filter-secondary'].click();
findButton(ui.compare,'Equip off-hand').click();
assert.equal(saved.profile.loadouts.barbarian.Secondary,'blood');
assert(!findButton(ui.compare,'Salvage extra'));
findButton(ui.compare,'Unequip off-hand').click();
assert.deepEqual(saved.profile.loadouts.barbarian,{Weapon:'blood'});

saved={camp:true,profile:readProfile({lastClass:'knight',owned:['dawn-4'],enhancements:{dawn:10},
  forgeXp:120,gold:100000,scrap:2500,loadouts:{knight:{Weapon:'dawn-4'}}})};
ui=await reload();
ui['visit-smith'].click();
ui['upgrade-gear'].click();
findButton(ui.compare,'Upgrade · 100000g + 2500 scrap').click();
assert.equal(saved.profile.loadouts.knight.Weapon,'dawn-5');
assert.equal(saved.profile.gold+saved.profile.scrap,0);

// A legacy claim flag alone is insufficient evidence to delete a Legendary.
saved={camp:true,profile:{lastClass:'knight',karlLegendaryGiftClaimed:true,
  owned:['karl-4'],copies:{'karl-4':2},gold:77,scrap:3,loadouts:{knight:{Weapon:'karl-4'}}}};
ui=await reload();
ui['visit-hero'].click();
const giveBack=findButton(ui.compare,'Return free Wayfarer’s Edge');
giveBack.click();
assert(ui['return-karl-dialog'].open);
assert.equal(saved.profile.copies['wayfarer-4'],2);
ui['return-karl-dialog'].close();
ui['confirm-return-karl'].click();
assert.equal(saved.profile.copies['wayfarer-4'],2);
giveBack.click();
ui['confirm-return-karl'].click();
assert(!ui['return-karl-dialog'].open);
ui['confirm-return-karl'].click();
assert.equal(saved.profile.copies['wayfarer-4'],1);
assert.equal(saved.profile.gold,77);
assert.equal(saved.profile.scrap,3);
assert.equal(saved.profile.loadouts.knight.Weapon,'wayfarer-4');
ui=await reload();
ui['visit-hero'].click();
findButton(ui.compare,'Unequip').click();
assert(!findButton(ui.compare,'Return free Wayfarer’s Edge'));
saved={camp:true,profile:{lastClass:'knight',karlLegendaryGiftClaimed:true,owned:['karl-4']}};
ui=await reload();
ui['visit-hero'].click();
findButton(ui.compare,'Return free Wayfarer’s Edge').click();
assert(ui['return-karl-dialog'].open);
ui['confirm-return-karl'].click();
assert.equal(ui['camp-status'].textContent,'Returned one Legendary Wayfarer’s Edge');
ui=await reload();
assert.deepEqual(saved.profile.owned,[]);

// Drive the countdowns without waiting on real time.
let now=1000;
globalThis.performance={now:()=>now};
Date.now=()=>1800000000000+now;
const pending=new Set();
globalThis.setTimeout=fn=>{pending.add(fn);return fn};
globalThis.clearTimeout=fn=>pending.delete(fn);
globalThis.cancelAnimationFrame=noop;
function seconds(n) {
  while (n--) {
    now+=1000;
    for (const fn of [...pending]) {
      pending.delete(fn);
      fn();
    }
  }
}
const autoProfile=readProfile({pet:'beagle',lastClass:'amazon',gold:100,scrap:3,forgeXp:12,
  owned:['iron'],loadouts:{amazon:{Armor:'iron'}}});
const workshop=startRun(114,'amazon',autoProfile);
Object.assign(workshop,{phase:'shop',floor:4,hp:7,mats:18});
assert.deepEqual(workshopPlan(workshop),['health','attack']);
assert.equal(workshop.mats,18);
assert.deepEqual(workshopPlan({...workshop,mats:7}),[]);
assert(!workshopPlan({...workshop,baseAccuracy:100,mats:50}).includes('accuracy'));
saved={profile:autoProfile,run:snapshot(workshop),autoRoll:true};
ui=await reload();
assert.match(ui['auto-shop'].children[1].textContent,/Health/);
assert.equal(ui['auto-shop'].children[0].textContent,'2s');
seconds(1);
assert.equal(ui['auto-shop'].children[0].textContent,'1s');
assert(ui.shop.open);
document.hidden=true;
document.visibilitychangeHandler();
seconds(1);
assert.equal(saved.run.floor,5);
assert.equal(saved.run.mats,2);
const still=JSON.stringify(saved.run.hero);
seconds(2);
window.pagehideHandler();
assert.notEqual(JSON.stringify(saved.run.hero),still);
assert.equal(pending.size,1);
document.hidden=false;
document.visibilitychangeHandler();
assert.equal(pending.size,0);
assert(!ui.shop.open);
assert.equal(saved.run.floor,5);
assert.equal(saved.run.gear.health,1);
assert.equal(saved.run.gear.attack,1);
assert.equal(saved.run.mats,2+saved.run.chests.filter(chest=>chest.opened).length);
assert.equal(saved.profile.gold,100+saved.run.gold);
assert.equal(saved.profile.scrap,3);

saved={profile:autoProfile,run:snapshot(workshop),autoRoll:true};
ui=await reload();
ui['auto-shop'].click();
seconds(5);
assert(ui.shop.open && !saved.autoShop);
assert(saved.autoRoll && saved.autoReplay);
assert.equal(saved.run.mats,18);
ui['leave-shop'].click();
assert.equal(saved.run.floor,5);
ui['menu-auto-roll'].click();
ui['menu-auto-replay'].click();
document.hidden=true;
document.visibilitychangeHandler();
assert.equal(pending.size,0);

const defeat={...snapshot(workshop),phase:'lost',hp:0,gold:25,drops:['steel']};
saved={profile:autoProfile,run:defeat,autoRoll:true};
ui=await reload();
assert.equal(ui['auto-retry'].children[0].textContent,'5s');
document.hidden=true;
document.visibilitychangeHandler();
seconds(4);
assert.equal(ui['auto-retry'].children[0].textContent,'1s');
assert(!ui['auto-retry'].hidden);
window.pagehideHandler();
seconds(1);
assert.equal(saved.autoRuns,1);
assert.equal(ui['auto-runs'].textContent,'1');
assert.equal(saved.lastRunFloor,defeat.floor);
assert.equal(ui['last-run-floor'].textContent,String(defeat.floor));
assert(!ui['last-run-stat'].hidden);
assert.equal(saved.run.phase,'running');
assert.equal(saved.run.floor,1);
assert.equal(saved.run.classId,'amazon');
assert.equal(saved.run.loadout.Armor,'iron');
assert.equal(saved.run.mats,0);
assert.equal(saved.profile.pet,'beagle');
assert.equal(saved.profile.gold,125);
assert.equal(saved.profile.forgeXp,15);
assert.equal(saved.profile.copies.steel,1);
assert.equal(saved.profile.rotation,1);
assert(saved.autoRoll);
assert.equal(pending.size,1);
for(let t=0;t<1200 && saved.profile.rotation===1;t++) seconds(1);
assert.equal(saved.profile.rotation,2);
assert.equal(saved.ledger.stats.runs,1);
assert(saved.ledger.stats.seconds>0);
assert.equal(saved.ledger.stats.gold,saved.run.gold);
assert.equal(saved.ledger.stats.xp,saved.run.masteryEarned);
const timedSeconds=saved.ledger.stats.seconds;
assert.equal(saved.run.phase,'lost');
seconds(5);
assert.equal(saved.run.phase,'running');
assert.equal(saved.ledger.stats.seconds,timedSeconds);
assert(saved.sessionStats.seconds<1.01);
assert.equal(pending.size,1);
document.hidden=false;
document.visibilitychangeHandler();
assert.equal(pending.size,0);
saved={profile:autoProfile,run:defeat,autoRoll:true};
ui=await reload();
ui['auto-retry'].click();
seconds(7);
assert.equal(saved.run.phase,'lost');
assert(!saved.autoReplay && saved.autoRoll && saved.autoShop);
ui=await reload();
assert.equal(pending.size,0);
saved={profile:autoProfile,run:defeat,autoRoll:true};
ui=await reload();
ui.enter.click();
seconds(7);
assert(saved.camp && !saved.run);
console.log('Auto shopping, manual control, hidden tabs, repeat runs and reward settlement passed');

// All four modes are independent, persisted and mirrored between menu and camp.
saved={profile:autoProfile,camp:true,autoRoll:true,autoShop:false,autoReplay:false,autoSalvage:false};
ui=await reload();
assert.equal(ui['camp-auto-roll'].textContent,'Auto Roll ON');
assert(!ui['camp-menu-button'].hidden);
ui['camp-menu-button'].click();
assert(ui['camp-menu'].open);
assert.equal(ui['menu-auto-shop'].textContent,'Auto Shop OFF');
ui['camp-auto-shop'].click();
ui['camp-auto-replay'].click();
ui['camp-auto-salvage'].click();
ui['menu-auto-roll'].click();
assert.deepEqual([saved.autoRoll,saved.autoShop,saved.autoReplay,saved.autoSalvage],[false,true,true,true]);
assert.equal(ui['camp-auto-roll'].textContent,'Auto Roll OFF');
assert.equal(ui['menu-auto-salvage'].textContent,'Auto Salvage ON');
assert.equal(ui['menu-auto-shop'].textContent,'Auto Shop ON');
ui['camp-menu-close'].click();
assert(!ui['camp-menu'].open);
ui=await reload();
assert.equal(ui['camp-auto-replay'].textContent,'Auto Replay ON');
assert.equal(ui['camp-auto-roll'].textContent,'Auto Roll OFF');
assert.equal(ui['camp-auto-salvage'].textContent,'Auto Salvage ON');
assert.equal(ui['camp-salvage-tier'].value,'0');
ui['camp-salvage-tier'].value='3';
ui['camp-salvage-tier'].changeHandler();
assert.equal(saved.autoSalvageTier,3);
assert.equal(ui['menu-salvage-tier'].value,'3');
ui=await reload();
assert.equal(ui['camp-salvage-tier'].value,'3');
ui['menu-salvage-tier'].value='1';
ui['menu-salvage-tier'].changeHandler();
assert.equal(ui['camp-salvage-tier'].value,'1');

// Auto Shop works with manual dice and no replay.
saved={profile:autoProfile,run:snapshot(workshop),autoRoll:false,autoShop:true,autoReplay:false,autoSalvage:false};
ui=await reload();
assert.equal(ui['auto-shop'].children[2].textContent,'Stop Auto Shop');
seconds(2);
assert.equal(saved.run.floor,5);
assert.equal(saved.run.autoRoll,false);
assert.equal(saved.autoReplay,false);

// Auto Roll alone must not buy upgrades or restart.
saved={profile:autoProfile,run:snapshot(workshop),autoRoll:true,autoShop:false,autoReplay:false,autoSalvage:false};
ui=await reload();
seconds(5);
assert(ui.shop.open);
assert.equal(saved.run.mats,18);
assert.equal(pending.size,0);
saved={profile:autoProfile,run:defeat,autoRoll:true,autoShop:false,autoReplay:false,autoSalvage:false};
ui=await reload();
seconds(7);
assert.equal(saved.run.phase,'lost');
assert.equal(pending.size,0);

// Auto Replay works with manual dice and without shopping, even in a hidden tab.
saved={profile:autoProfile,run:defeat,autoRuns:7,autoRoll:false,autoShop:false,autoReplay:true,autoSalvage:false};
ui=await reload();
assert.equal(ui['auto-retry'].children[2].textContent,'Stop Auto Replay');
document.hidden=true;
document.visibilitychangeHandler();
seconds(5);
assert.equal(saved.run.phase,'running');
assert.equal(saved.run.autoRoll,false);
assert.equal(saved.autoShop,false);
assert.equal(saved.autoRuns,8);
assert.equal(saved.lastRunFloor,defeat.floor);
assert.equal(pending.size,1);
document.hidden=false;
document.visibilitychangeHandler();
assert.equal(pending.size,0);

// Opt-in salvage runs once on defeat, protects equipped/enhanced last copies,
// sells all other eligible gear, and never sells above the chosen rarity. No reload can duplicate the proceeds.
const salvageProfile=readProfile({lastClass:'amazon',gold:100,scrap:3,
  owned:['iron','wind','wind-1'],copies:{iron:2,wind:1,'wind-1':2},
  loadouts:{amazon:{Armor:'iron'}},enhancements:{wind:2}});
const salvageDefeat={...defeat,drops:['iron','wind','steel','wind-1']};
saved={profile:salvageProfile,run:salvageDefeat,autoRoll:false,autoShop:false,autoReplay:false,autoSalvage:true};
ui=await reload();
assert.deepEqual(saved.run.autoSalvaged,{count:4,gold:60,scrap:4});
assert.deepEqual(saved.profile.copies,{iron:1,wind:1,'wind-1':3});
assert.equal(saved.profile.gold,185);
assert.equal(saved.profile.scrap,7);
assert.equal(saved.profile.loadouts.amazon.Armor,'iron');
assert.equal(saved.profile.enhancements.wind,2);
const afterSalvage=structuredClone(saved.profile);
ui=await reload();
window.pagehideHandler();
assert.deepEqual(saved.profile,afterSalvage);
assert.equal(saved.run.autoSalvaged.count,4);
assert.equal(pending.size,0);

// A forfeit never collects drops or auto-salvages the existing inventory.
saved={profile:salvageProfile,run:snapshot(startRun(8,'amazon',salvageProfile)),autoRoll:false,autoShop:false,autoReplay:false,autoSalvage:true};
ui=await reload();
ui.restart.click();
ui.confirm.click();
assert.deepEqual(saved.profile.copies,salvageProfile.copies);
assert.equal(saved.profile.scrap,salvageProfile.scrap);
assert.equal(saved.run,null);
console.log('Independent automation, legacy migration, synchronized toggles, manual dice, salvage settlement and forfeiture passed');

const checkpointProfile=readProfile({lastClass:'amazon',gold:100,forgeXp:12,owned:['iron'],loadouts:{amazon:{Armor:'iron'}}});
const checkpointRun=startRun(99,'amazon',checkpointProfile);
Object.assign(checkpointRun,{floor:15,gold:240,drops:['wind-2','steel','iron-4','wind-3'],checkpoint:{floor:12,gold:180,drops:3}});
bank(checkpointProfile,checkpointRun);
saved={profile:checkpointProfile,run:snapshot(checkpointRun),best:15,bestClass:'amazon',recordBeforeRun:{best:8,bestClass:'knight'},autoRoll:true,autoShop:false,autoReplay:false,autoSalvage:true,autoSalvageTier:3};
ui=await reload();
ui.restart.click();
assert.match(ui.forfeit.textContent,/floor 12/);
assert.match(ui.forfeit.textContent,/Keep 180 gold, 3 gear drops and 12 forge XP plus 3 mastery XP/);
assert.match(ui.forfeit.textContent,/lose 60 gold, 1 gear drop and 2 forge XP plus 2 mastery XP/);
ui.confirm.click();
assert.equal(saved.run,null);
assert(saved.camp);
assert.equal(saved.profile.gold,100+180+55+15);
assert.equal(saved.profile.scrap,5);
assert.equal(saved.profile.forgeXp,24);
assert.equal(saved.profile.mastery.amazon.xp,3);
assert.deepEqual(saved.profile.copies,{iron:1,'iron-4':1});
assert.equal(saved.best,13);
assert.deepEqual(saved.classBests,{knight:8,amazon:13});
assert.equal(saved.profile.rotation,0);
const afterCheckpoint=structuredClone(saved.profile);
ui=await reload();
assert.deepEqual(saved.profile,afterCheckpoint);
console.log('Checkpoint forfeiture preserves cumulative secure loot and XP, discards later rewards, and honors salvage threshold.');

const veteran=readProfile({lastClass:'amazon',mastery:{amazon:{xp:10,ranks:[0,0]}}});
saved={profile:veteran,run:null,camp:true};
ui=await reload();
ui['visit-skills'].click();
assert.equal(ui['camp-title'].textContent,"Riley's Skill Mastery");
ui['skill-paths'].children[0].lastChild.click();
assert.deepEqual(saved.profile.mastery.amazon,{xp:0,ranks:[1,0],masterSkill:false});
ui=await reload();
ui['visit-hero'].click();
assert(ui['open-skills'].textContent.startsWith("Riley's Skill Mastery · "));
ui['open-skills'].click();
assert.equal(ui['skill-owner'].textContent,'Amazon');
assert.match(ui['skill-paths'].children[0].children[1].textContent,/4%/);
assert.equal(ui['skill-paths'].children[0].className,'mastery-branch');
assert.equal(ui['skill-paths'].children[1].className,'mastery-branch');
assert.equal(ui['skill-paths'].children[2].className,'mastery-capstone');
assert.equal(ui['skill-paths'].children[2].dataset.unlocked,'false');
assert.match(ui['skill-paths'].children[2].children[0].textContent,/Decoy · Locked/);
assert.match(ui['skill-paths'].children[2].children[1].textContent,/Split shot 1\/3 · Wildfire 0\/3/);
const deep=startRun(9,'amazon',saved.profile);
deep.floor=17;
saved.run=snapshot(deep);
saved.camp=false;
ui=await reload();
document.hidden=true;
document.visibilitychangeHandler();
assert.equal(pending.size,0); // Resume menu remains a pause.
document.hidden=false;
document.visibilitychangeHandler();
ui.restart.click();
assert.match(ui.forfeit.textContent,/7 mastery XP/);
ui.confirm.click();
assert.deepEqual(saved.profile.mastery.amazon,{xp:0,ranks:[1,0],masterSkill:false});
assert.equal(saved.run,null);
console.log("Riley's Skill Mastery, shortcut, manual pause and forfeiture passed");

saved={camp:true,profile:readProfile({lastClass:'amazon',owned:['wind','tome-blast','quiver-freeze','shield-rime','iron']})};
ui=await reload();
ui['visit-hero'].click();
assert.equal(ui.slots.children.length,5);
assert.equal(ui.stock.children.filter(el=>el.dataset.restricted==='true').length,2);
ui['filter-secondary'].click();
assert.equal(ui.stock.children.length,3);
const restricted=ui.stock.children.find(el=>el.title.includes('Necromancer only'));
restricted.click();
assert(findButton(ui.compare,'Necromancer only').disabled);
ui.stock.children.find(el=>el.title.includes('Glacier Quiver')).click();
findButton(ui.compare,'Equip').click();
assert.equal(saved.profile.loadouts.amazon.Secondary,'quiver-freeze');
ui=await reload();
assert.equal(saved.profile.loadouts.amazon.Secondary,'quiver-freeze');
console.log('Inventory dimming, off-hand filter, equip guard and reload passed');

const offlineRun=startRun(507,'knight',autoProfile);
offlineRun.autoRoll=true;
const offlineSnapshot=snapshot(offlineRun);
const checkpoint=Date.now()-5000;
saved={profile:autoProfile,run:offlineSnapshot,autoRoll:true,speed:1,offlineAt:checkpoint};
ui=await reload();
assert.notDeepEqual(saved.run,offlineSnapshot);
assert.equal(saved.offlineAt,Date.now());
assert(!ui['game-menu'].open);

pending.clear();
saved={profile:autoProfile,camp:true,autoRoll:true,autoReplay:true,
  best:90,bestClass:'knight',classBests:{knight:90,amazon:60}};
ui=await reload();
ui.descend.click();
assert(ui.nightmare.disabled);
assert.match(ui['mode-hint'].textContent,/floor 60 with the Amazon/);
ui.nightmare.click();
assert.equal(ui['route-start'].textContent,'Start floor 1');
ui['route-back'].click();
ui['camp-heroes'].children[0].click();
ui.descend.click();
assert(!ui.nightmare.disabled);
ui.nightmare.click();
assert.equal(ui['route-start'].textContent,'Start floor 61');
ui['route-back'].click();
ui['camp-heroes'].children[1].click();
ui.descend.click();
assert(ui.nightmare.disabled);
assert.equal(ui['route-start'].textContent,'Start floor 1');
saved.classBests.amazon=61;
ui=await reload();
ui.descend.click();
assert(!ui.nightmare.disabled);
ui.nightmare.click();
assert.equal(ui.routes.children[4].children[2].textContent,'Reach 109');
assert(ui.routes.children[4].disabled);
ui.routes.children[4].click();
assert.equal(ui['route-start'].textContent,'Start floor 61');
ui['route-start'].click();
assert.equal(saved.run.floor,61);
assert.equal(saved.run.startFloor,61);
assert.equal(saved.best,90);
saved.run.phase='lost';
saved.run.hp=0;
ui=await reload();
seconds(5);
assert.equal(saved.run.phase,'running');
assert.equal(saved.run.floor,61);
assert.equal(saved.autoRuns,1);
assert.equal(saved.lastRunFloor,61);
ui=await reload();
assert.equal(ui['last-run-floor'].textContent,'61');
assert(!ui['last-run-stat'].hidden);
ui['menu-auto-replay'].click();
assert(ui['last-run-stat'].hidden);
assert.equal(saved.lastRunFloor,null);
ui['menu-auto-replay'].click();
console.log('Nightmare start, reload and automatic replay passed');

pending.clear();
saved.classBests.amazon=60;
saved.run={...snapshot(startRun(123,'amazon',saved.profile,109)),phase:'lost'};
saved.run.phase='lost';
saved.run.hp=0;
ui=await reload();
seconds(5);
assert.equal(saved.run.floor,49);
assert.equal(saved.run.startFloor,49);
console.log('Per-class Nightmare lock, switching heroes and legacy replay passed');

pending.clear();
saved={profile:readProfile({lastClass:'amazon'}),camp:true,autoRoll:true,
  best:27,bestClass:'amazon',classBests:{amazon:27,knight:6}};
ui=await reload();
ui.descend.click();
assert.equal(ui['route-record'].textContent,'Amazon · Deepest floor: 27');
assert(!ui.routes.children[0].disabled && !ui.routes.children[1].disabled && !ui.routes.children[2].disabled);
assert(ui.routes.children[3].disabled && ui.routes.children[4].disabled);
ui.routes.children[2].click();
assert.equal(ui['route-start'].textContent,'Start floor 25');
assert.match(ui['route-prep'].textContent,/Prepared .* ATK .* HP .* shield .* mats/);
ui['route-back'].click();
assert.equal(ui['camp-class-record'].textContent,'Deepest floor · 27');
assert.equal(ui['camp-heroes'].children[0].children.length,0);
assert.equal(ui['camp-heroes'].children[1].children.length,0);
ui['camp-heroes'].children[0].click();
assert.equal(saved.profile.lastClass,'knight');
assert.equal(ui['camp-heroes'].children[0].dataset.selected,'true');
assert.match(ui['camp-class-detail'].textContent,/Sword · Melee/);
assert.equal(ui['camp-class-record'].textContent,'Deepest floor · 6');
assert.match(ui['camp-class-skill'].textContent,/Prayer/);
assert.equal(ui['camp-heroes'].children[1].dataset.selected,'false');
ui.descend.click();
assert.equal(ui['route-record'].textContent,'Knight · Deepest floor: 6');
assert(ui.routes.children[1].disabled);
assert.equal(ui['route-start'].textContent,'Start floor 1');
ui['route-back'].click();
ui['camp-heroes'].children[1].click();
ui.descend.click();
ui.routes.children[1].click();
ui['route-start'].click();
assert.equal(saved.run.floor,13);
assert.equal(saved.run.gold,0);
assert.equal(saved.run.kills,0);
assert(saved.run.power>startRun(123,'amazon',saved.profile).power);
assert(Object.values(saved.run.gear).some(n=>n>0));
assert.equal(saved.classBests.amazon,27);
console.log('Region locks, class switching, prepared stats and entry passed');

saved={profile:readProfile({lastClass:'knight',gold:444}),camp:true,autoRoll:false,autoShop:true,autoReplay:true,autoSalvage:true,best:50,bestClass:'knight'};
introSeen=druidSeen=nathanSeen=gearSeen='1';
recoverySaved='recovery-backup';
ui=await reload();
ui['camp-menu-button'].click();
assert(ui['camp-menu'].open);
ui['reset-game-camp'].click();
assert(ui['full-reset'].open);
ui['full-reset'].close();
assert(saved.profile.gold===444 && introSeen==='1' && recoverySaved==='recovery-backup');
ui['reset-game-camp'].click();
ui['confirm-full-reset'].click();
assert.equal(reloadCount,1);
assert.equal(saved,null);
assert.equal(introSeen,null);
assert.equal(druidSeen,null);
assert.equal(nathanSeen,null);
assert.equal(recoverySaved,null);
console.log('Full reset confirmation clears local progress, preferences, recovery save and intro dismissal');


// Manual potion belt and independent automation persist in dungeon and camp.
const manualProfile=readProfile({lastClass:'knight'});
const manualRun=startRun(78,'knight',manualProfile,1,{mend:1,ward:2,munchie:1});
manualRun.hp=25;
saved={profile:manualProfile,run:snapshot(manualRun),autoRoll:true,autoShop:false,autoReplay:false,autoPotion:false};
introSeen=druidSeen=nathanSeen=gearSeen='1';
ui=await reload();
assert(!ui['potion-belt'].hidden);
assert.equal(ui['potion-count-ward'].textContent,'2');
assert.equal(ui['menu-auto-potion'].textContent,'Auto Potions OFF');
ui['menu-close'].click();
ui['potion-mend'].click();
assert.equal(saved.run.hp,37);
assert.equal(saved.run.potionInventory.mend,0);
assert(ui['potion-mend'].disabled);
ui['potion-ward'].click();
assert.equal(saved.run.potionInventory.ward,1);
assert.equal(saved.run.defense,10);
ui['menu-auto-potion'].click();
assert(saved.autoPotion && saved.run.autoPotion && saved.autoRoll);
ui=await reload();
assert.equal(ui['potion-count-ward'].textContent,'1');
assert.equal(ui['menu-auto-potion'].textContent,'Auto Potions ON');
ui.restart.click();ui.confirm.click();
assert.equal(saved.profile.potions.ward,1);
assert.equal(saved.profile.potions.munchie,1);
assert(ui['potion-belt'].hidden);
ui['camp-menu-button'].click();
ui['camp-auto-potion'].click();
assert.equal(saved.autoPotion,false);
assert(saved.autoRoll);
console.log('Manual potion belt, count feedback, independent auto preference and refunds passed');

// Safe stop is cancellable, persists across reload, and waits for every
// boss-floor chest plus the exit. Offline catch-up must not start a new run.
pending.clear();
const retreatProfile=readProfile({lastClass:'amazon',gold:100,forgeXp:3,pet:'beagle'});
const retreat=startRun(123,'amazon',retreatProfile,13,{mend:2,ward:1,munchie:0});
Object.assign(retreat,generate(123,18),{floor:18,gold:40,kills:3,drops:['wind'],autoRoll:true,autoPotion:false});
retreat.enemies.forEach(e=>{e.hp=0;e.seated=false;});
retreat.chests.forEach(c=>c.opened=true);
const chest=retreat.chests[0];
Object.assign(chest,retreat.exit,{opened:false,reward:'Gold cache'});
Object.assign(retreat.hero,retreat.exit,{approach:null});
retreat.checkpoint={floor:18,gold:40,drops:1,ingredients:{moonmint:0,emberroot:0}};
saved={profile:retreatProfile,run:snapshot(retreat),camp:false,best:18,bestClass:'amazon',
  classBests:{amazon:18},recordBeforeRun:{best:13,bestClass:'amazon',classBests:{amazon:13}},
  autoRoll:true,autoShop:true,autoReplay:true,autoPotion:false,autoRuns:4,speed:1};
ui=await reload();
assert.equal(ui['safe-stop'].textContent,'End Auto Run Safely');
ui['safe-stop'].click();
assert.equal(saved.run.stopAfterBoss,18);
assert.match(ui.activity.textContent,/Safe stop: floor 18/);
ui['menu-button'].click();ui['safe-stop'].click();
assert.equal(saved.run.stopAfterBoss,undefined);
ui['safe-stop'].click();
assert.equal(saved.run.stopAfterBoss,18);
saved.offlineAt=Date.now()-20000;
ui=await reload();
assert(saved.camp && saved.run===null);
assert.equal(saved.autoReplay,false);
assert.equal(saved.autoRuns,0);
assert.equal(saved.profile.gold,158); // 40 earned + 18 from final chest
assert.equal(saved.profile.forgeXp,9); // initial 3 + six played floors
assert.equal(saved.profile.mastery.amazon.xp,6);
assert.equal(saved.profile.ingredients.moonmint,1);
assert.equal(saved.profile.ingredients.emberroot,1);
assert.equal(saved.profile.copies.wind,1);
assert.deepEqual(saved.profile.potions,{mend:2,ward:1,munchie:0});
assert.equal(saved.classBests.amazon,19);
assert.match(ui['camp-status'].textContent,/Returned safely after floor 18/);
seconds(15);
assert(saved.camp && saved.run===null);
const banked=structuredClone(saved.profile);
ui=await reload();
assert.deepEqual(saved.profile,banked);

// If the hero falls en route, use normal defeat rewards and no replay.
const fallen=startRun(42,'amazon',readProfile({lastClass:'amazon'}));
Object.assign(fallen,{phase:'lost',hp:0,floor:5,stopAfterBoss:6,gold:25,drops:['iron']});
saved={profile:readProfile({lastClass:'amazon'}),run:snapshot(fallen),camp:false,autoRoll:true,autoShop:true,autoReplay:true};
ui=await reload();
assert(saved.camp && saved.run===null && saved.autoReplay===false);
assert.equal(saved.profile.gold,25);
assert.equal(saved.profile.copies.iron,1);
assert.equal(saved.profile.forgeXp,4);
assert.match(ui['camp-status'].textContent,/ended on defeat/);
console.log('Safe stop, cancellation, boss-floor loot, offline camp return, exactly-once rewards and defeat passed');

// Simultaneous skill and loot messages can both be displayed, independently of the belt.
const noticeProfile=readProfile({lastClass:'druid'});
const noticeRun=startRun(17,'druid',noticeProfile,1,{mend:1});
noticeRun.corpses=[];
noticeRun.corpseNotice={text:'Howl · d6 5 · +5 shield',roll:5,result:'+5 shield',time:5};
noticeRun.drops=['iron'];
noticeRun.dropNotice={id:'iron',time:4};
saved={profile:noticeProfile,run:snapshot(noticeRun),camp:false,autoRoll:true};
ui=await reload();
assert(!ui['skill-banner'].hidden && !ui['loot-toast'].hidden && !ui['potion-belt'].hidden);
assert.equal(ui['skill-name'].textContent,'Howl · Rolled 5');
assert.equal(ui['skill-detail'].textContent,'+5 shield');
assert.equal(ui['loot-toast'].dataset.kind,'loot');
assert.equal(ui['potion-count-mend'].textContent,'1');
console.log('Simultaneous skill, loot and potion HUD notices passed');

// Two branch cards converge into one class-specific capstone card.
const capstoneProfile=readProfile({lastClass:'knight',mastery:{knight:{ranks:[3,2],xp:60}}});
saved={profile:capstoneProfile,run:null,camp:true};
ui=await reload();
ui['visit-skills'].click();
assert.equal(ui['skill-paths'].children[0].dataset.maxed,'true');
assert.equal(ui['skill-paths'].children[1].dataset.maxed,'false');
assert.equal(ui['skill-paths'].children[1].lastChild.textContent,'Train · 50 XP');
assert.match(ui['skill-paths'].children[2].children[0].textContent,/Holy Handgrenade · Locked/);
ui['skill-paths'].children[1].lastChild.click();
assert.deepEqual(saved.profile.mastery.knight.ranks,[3,3]);
assert.equal(saved.profile.mastery.knight.xp,10);
assert.equal(ui['skill-paths'].children[2].dataset.unlocked,'false');
assert.equal(ui['skill-paths'].children[2].lastChild.textContent,'Unlock · 10 XP');
ui=await reload();
ui['visit-skills'].click();
assert.equal(ui['skill-paths'].children[2].dataset.unlocked,'false');
ui['skill-paths'].children[2].lastChild.click();
assert.equal(saved.profile.mastery.knight.xp,0);
assert.equal(saved.profile.mastery.knight.masterSkill,true);
assert.equal(ui['skill-paths'].children[2].dataset.unlocked,'true');
assert.match(ui['skill-paths'].children[2].children[0].textContent,/Holy Handgrenade · Unlocked/);
ui=await reload();
ui['visit-skills'].click();
assert.equal(ui['skill-paths'].children[2].dataset.unlocked,'true');
console.log('Mastery tree branches, locked capstone, training unlock and reload passed');

// Offline progression uses wall time, not a suspended browser's timer ticks.
pending.clear();
saved={profile:autoProfile,run:snapshot(workshop),autoRoll:true,autoShop:true,autoReplay:true,speed:1};
ui=await reload();
document.hidden=true;
document.visibilitychangeHandler();
const shopCheckpoint=saved.offlineAt;
now+=2*60*60*1000; // Two hours with no callbacks at all.
window.pagehideHandler();
assert.equal(saved.offlineAt,shopCheckpoint,'late pagehide must not erase the shop checkpoint');
pending.clear(); // browser was closed
ui=await reload();
assert(saved.autoRuns>0,'two-hour catch-up must advance beyond the initial workshop and replay');
assert(saved.profile.rotation>1,'multiple defeats must settle while offline');
assert(!ui['game-menu'].open,'auto-run must not be paused just because it reloaded');
assert.equal(!!ui.shop.open,saved.run.phase==='shop');
console.log('Two-hour closed workshop replay and checkpoint passed');

// A delayed shop timer can also wake while the old page is still in memory.
pending.clear();
saved={profile:autoProfile,run:snapshot(workshop),autoRoll:true,autoShop:true,autoReplay:false,speed:1};
ui=await reload();
document.hidden=true;
document.visibilitychangeHandler();
now+=30000;
seconds(1);
assert(saved.run.floor>=5);
assert.equal(!!ui.shop.open,saved.run.phase==='shop','old workshop dialog must close once the hero leaves');
assert(saved.run.phase!=='shop' || saved.run.floor>4);
document.hidden=false;
document.visibilitychangeHandler();

pending.clear();
saved={profile:autoProfile,run:defeat,autoRoll:true,autoShop:true,autoReplay:true,speed:1};
ui=await reload();
assert(Number.isSafeInteger(saved.offlineAt),'defeat must persist an offline replay checkpoint');
document.hidden=true;
document.visibilitychangeHandler();
now+=7000;
pending.clear();
ui=await reload();
assert.equal(saved.autoRuns,1);
assert.equal(saved.run.phase,'running');
assert(!ui['game-menu'].open);
const replayedProfile=structuredClone(saved.profile);
pending.clear();
ui=await reload();
assert.equal(saved.autoRuns,1,'immediate reload cannot replay the same defeat again');
assert.deepEqual(saved.profile,replayedProfile);

pending.clear();
saved={profile:autoProfile,run:snapshot(workshop),autoRoll:true,autoShop:false,autoReplay:true,speed:1,offlineAt:Date.now()-7200000};
ui=await reload();
assert(ui.shop.open);
assert.equal(saved.run.floor,4);
assert.equal(saved.run.mats,18);
assert.equal(pending.size,0);
console.log('Suspended timer, replay on reload, exactly-once settlement and manual shop passed');

// Partial waits survive a reload without restarting the full countdown.
pending.clear();
saved={profile:autoProfile,run:snapshot(workshop),autoRoll:true,autoShop:true,autoReplay:false,speed:1};
ui=await reload();
seconds(1);
window.pagehideHandler();
pending.clear();
ui=await reload();
assert.equal(ui['auto-shop'].children[0].textContent,'1s');
seconds(1);
assert.equal(saved.run.floor,5);
assert(!ui.shop.open);
ui['menu-button'].click();
assert.equal(saved.offlineAt,null);
document.hidden=true;
document.visibilitychangeHandler();
const paused=structuredClone(saved.run);
now+=7200000;
window.pagehideHandler();
pending.clear();
ui=await reload();
assert.deepEqual(saved.run,JSON.parse(JSON.stringify(snapshot(restore(paused)))));
assert(ui['game-menu'].open);
console.log('Partial countdown and explicit manual pause preserved across reload');

// Forge bulk salvage: inclusive rarity, accurate preview, protected copies,
// independent automation preference, and no Legendary/Super Legendary loss.
const bulkProfile=readProfile({lastClass:'amazon',gold:100,scrap:0,
  owned:['iron','steel','wind-1','wind-2','wind-3','wind-4','karl-5','precision-1'],
  copies:{iron:2,steel:1,'wind-1':2,'wind-2':1,'wind-3':1,'wind-4':1,'karl-5':1,'precision-1':1},
  loadouts:{amazon:{Armor:'iron',Weapon:'wind-1'}},enhancements:{'precision':1}});
saved={camp:true,profile:bulkProfile,autoSalvage:false,autoSalvageTier:1};
pending.clear();
ui=await reload();
ui['visit-smith'].click();
assert(ui['forge-quick-salvage'].hidden);
ui['salvage-gear'].click();
assert(!ui['forge-quick-salvage'].hidden);
assert.equal(ui['forge-bulk-tier'].value,'0');
assert.equal(ui['forge-bulk-salvage'].textContent,'Salvage 2 items');
assert.equal(ui['forge-bulk-yield'].textContent,'+30 gold · +2 scrap');
ui['forge-bulk-tier'].value='2';
ui['forge-bulk-tier'].changeHandler();
assert.equal(ui['forge-bulk-salvage'].textContent,'Salvage 4 items');
assert.equal(ui['forge-bulk-yield'].textContent,'+115 gold · +8 scrap');
ui['forge-bulk-salvage'].click();
assert.equal(ui['salvage-title'].textContent,'Salvage up to Rare?');
assert.equal(ui['salvage-summary'].textContent,'4 items · +115 gold · +8 scrap');
assert.equal(saved.profile.gold,100);
ui['salvage-dialog'].close();
assert.equal(saved.profile.gold,100);
ui['forge-bulk-salvage'].click();
ui['confirm-salvage'].click();
assert.equal(saved.profile.gold,215);
assert.equal(saved.profile.scrap,8);
assert.deepEqual(saved.profile.copies,{iron:1,'wind-1':1,'wind-3':1,'wind-4':1,'karl-5':1,'precision-1':1});
assert(ui['forge-bulk-salvage'].disabled);
assert.equal(saved.autoSalvage,false);
assert.equal(saved.autoSalvageTier,1);
ui['forge-bulk-tier'].value='3';
ui['forge-bulk-tier'].changeHandler();
ui['forge-bulk-salvage'].click();
ui['confirm-salvage'].click();
assert.equal(saved.profile.gold,310);
assert.equal(saved.profile.scrap,15);
assert.equal(saved.profile.copies['wind-4'],1);
assert.equal(saved.profile.copies['karl-5'],1);
assert(ui['forge-bulk-salvage'].disabled);
ui=await reload();
assert.equal(saved.profile.gold,310);
assert.equal(saved.profile.scrap,15);

// A detour from enhancement must protect the current project, even unequipped.
saved={camp:true,profile:readProfile({lastClass:'knight',gold:100,owned:['iron','steel'],copies:{iron:2,steel:1}})};
ui=await reload();
ui['visit-smith'].click();
ui['enhance-gear'].click();
ui.stock.children.find(el=>el.title.includes('Iron Breastplate')).click();
findButton(ui.compare,'Find gear to salvage').click();
assert.equal(ui['forge-bulk-salvage'].textContent,'Salvage 2 items');
ui['forge-bulk-salvage'].click();
ui['confirm-salvage'].click();
assert.deepEqual(saved.profile.copies,{iron:1});
assert.equal(saved.profile.scrap,2);
assert(ui['forge-bulk-salvage'].disabled);
ui['return-project'].click();
assert(ui.stock.children.some(el=>el.title.includes('Iron Breastplate')));
console.log('Forge bulk salvage preview, confirmation, protected gear, project, rarity and reload passed');

// Camp ambient animation runs only while the camp hub is visible.
let motionReduced=false;
const media={get matches(){return motionReduced},addEventListener(name,fn){this[name+'Handler']=fn}};
globalThis.matchMedia=()=>media;
let rafId=0;
const frames=new Map();
globalThis.requestAnimationFrame=fn=>{frames.set(++rafId,fn);return rafId};
globalThis.cancelAnimationFrame=id=>frames.delete(id);
const campFrames=()=>[...frames.values()].filter(fn=>fn.name==='campAnimationFrame').length;
saved={profile:autoProfile,camp:true};
pending.clear();
ui=await reload();
assert.equal(campFrames(),1);
ui['visit-smith'].click();
assert.equal(campFrames(),0);
ui['camp-back'].click();
assert.equal(campFrames(),1);
document.hidden=true;
document.visibilitychangeHandler();
assert.equal(campFrames(),0);
document.hidden=false;
document.visibilitychangeHandler();
assert.equal(campFrames(),1);
motionReduced=true;
media.changeHandler();
assert.equal(campFrames(),0);
motionReduced=false;
media.changeHandler();
assert.equal(campFrames(),1);
ui['camp-heroes'].children[1].click();
assert.equal(saved.profile.lastClass,'amazon');
assert.equal(campFrames(),1);
ui['visit-hero'].click();
assert.equal(campFrames(),0);
console.log('Camp animation starts and stops with camp navigation, visibility and reduced motion');


// A real persisted puzzle dialog is interactive, including after reload.
let puzzleSeed=0;
while(createPuzzle(puzzleSeed,9,{x:9.5,y:9.5})?.kind!=='lanterns')puzzleSeed++;
const puzzleProfile=readProfile({lastClass:'knight',pet:'husky',training:{husky:{rank:1,xp:0}}});
const puzzleRun=startRun(puzzleSeed,'knight',puzzleProfile);
Object.assign(puzzleRun,generate(puzzleSeed,9),{floor:9,autoRoll:false});
puzzleRun.enemies.forEach(e=>e.hp=0);
puzzleRun.chests.forEach(c=>c.opened=true);
Object.assign(puzzleRun.hero,puzzleRun.puzzle.master);
beginPuzzle(puzzleRun);
saved={profile:puzzleProfile,run:snapshot(puzzleRun),autoRoll:false,autoShop:false,autoReplay:false,speed:1};
pending.clear();
ui=await reload();
assert(ui['puzzle-dialog'].open);
assert(!ui['game-menu'].open);
const pz=saved.run.puzzle;
const buttonFor=symbol=>'puzzle-option-'+pz.layout.indexOf(symbol);
ui[buttonFor(pz.layout.find(s=>s!==pz.solution[0]))].click();
assert.match(ui['puzzle-feedback'].textContent,/Wrong order/);
ui['puzzle-hint'].click();
assert(saved.run.puzzle.hintUsed);
assert.equal(ui[buttonFor(pz.solution[0])].dataset.hint,'true');
ui[buttonFor(pz.solution[0])].click();
assert.equal(saved.run.puzzle.progress,1);
ui=await reload();
assert(ui['puzzle-dialog'].open);
assert.equal(ui[buttonFor(pz.solution[0])].dataset.lit,'true');
assert(ui['puzzle-hint'].disabled);
for(const symbol of pz.solution.slice(1))ui[buttonFor(symbol)].click();
assert(!ui['puzzle-dialog'].open);
assert.equal(saved.run.puzzle.state,'solved');
assert.equal(saved.run.gold,0);
// Auto Roll enabled from the puzzle itself preserves offline eligibility.
saved={profile:puzzleProfile,run:snapshot(puzzleRun),autoRoll:false,autoShop:false,autoReplay:false,speed:1};
ui=await reload();
ui['puzzle-auto'].click();
assert(saved.autoRoll&&Number.isSafeInteger(saved.offlineAt));
document.hidden=true;
document.visibilitychangeHandler();
now+=60000;
pending.clear();
ui=await reload();
assert.equal(saved.run.phase,'shop');
assert.equal(saved.run.gold,puzzleReward(9).gold);
assert.equal(saved.run.puzzle.state,'rewarded');
assert(!ui['puzzle-dialog'].open&&ui.shop.open);
console.log('Puzzle dialog manual inputs, hint, reload, Auto Roll toggle and offline workshop reward passed');

// Nathan's room keeps an in-progress game intact while navigating and after reload.
const {startGamble,gamblerRoll}=await import('../dist/gambler.mjs');
const fractionalRun=startRun(57,'knight');
fractionalRun.munchieAttacks=5;
const fractionalAttack=heroStats(fractionalRun).attack;
assert(!Number.isInteger(fractionalAttack));
saved={camp:false,run:snapshot(fractionalRun),profile:readProfile({lastClass:'knight'})};
ui=await reload();
ui.gear.click();
assert.equal(ui['gear-stats'].children[1].textContent,String(Math.round(fractionalAttack)));
assert.doesNotMatch(ui['gear-stats'].children[1].textContent,/\./);
console.log('Fractional attack bonuses display as whole numbers');

const nathanProfile=readProfile({gold:100,lastClass:'knight'});
startGamble(nathanProfile,10,()=>.2);
gamblerRoll(nathanProfile,()=>.2);
saved={camp:true,run:null,profile:nathanProfile};
ui=await reload();
ui['visit-gambler'].click();
assert.equal(ui['gambler-room'].hidden,false);
assert.match(ui['camp-title'].textContent,/Nathan/);
assert.equal(ui['gambler-player-dice'].children.length,2);
assert.equal(ui['gambler-player-dice'].children[0].children.filter(p=>p.className==='pip').length,2);
assert.equal(ui['gambler-player-total'].textContent,'4');
const firstNathanLine=ui['gambler-dialogue'].textContent;
ui['camp-back'].click();
assert(ui['gambler-room'].hidden);
ui['visit-gambler'].click();
assert.notEqual(ui['gambler-dialogue'].textContent,firstNathanLine);
ui['camp-back'].click();
ui=await reload();
ui['visit-gambler'].click();
assert.equal(ui['gambler-player-dice'].children.length,2);
assert.equal(saved.profile.gold,90);
ui['gambler-stand'].click();
assert.equal(saved.profile.gambler.turn,'dealer');
assert(ui['gambler-roll'].disabled);
const dealerTimer=[...pending].at(-1);pending.delete(dealerTimer);dealerTimer();
assert(saved.profile.gambler.dealerTotal>0);
console.log('Nathan room, exact dice display, round persistence and settlement passed');

// Puzzle stop is independent of Auto Roll, including closed-app catch-up.
saved={profile:puzzleProfile,run:snapshot(puzzleRun),autoRoll:true,stopAtPuzzle:true,autoShop:true,autoReplay:true,speed:1,offlineAt:now-60000};
pending.clear();
ui=await reload();
assert.equal(saved.run.puzzle.state,'active');
assert.equal(saved.run.puzzle.progress,0);
assert(ui['puzzle-dialog'].open);
assert.match(ui['puzzle-progress'].textContent,/Paused for puzzle/);
ui['puzzle-auto'].click();
assert.equal(saved.run.puzzle.state,'solved');
assert(saved.autoRoll&&saved.stopAtPuzzle);
assert(!ui['puzzle-dialog'].open);
console.log('Stop at Puzzle Room preserves combat auto roll, offline pause and one-room solve');

// Deterministic second win displays and claims the hiring token only.
const winner=readProfile({gold:100,lastClass:'knight'});
startGamble(winner,10);
winner.gambler.streak=1;winner.gambler.perfect=1;winner.gambler.losses=1;
for(let n=0;n<2;n++){let j=0;gamblerRoll(winner,()=>j++%2===0?0:.99)}
assert.equal(winner.gambler.playerTotal,14);
motionReduced=true;
saved={camp:true,run:null,profile:winner};
pending.clear();
ui=await reload();
ui['visit-gambler'].click();
const realRandom=Math.random;
let finalDie=0;Math.random=()=>finalDie++%2===0?0:.99;
ui['gambler-roll'].click();
Math.random=realRandom;
assert.equal(saved.profile.gambler.dealerTotal,0);
assert.equal(saved.profile.gambler.phase,'claim');
assert(ui['gambler-reward-dialog'].open);
assert.match(ui['gambler-reward-title'].textContent,/Hiring token earned/);
assert.equal(saved.profile.gold,90);
ui['gambler-reward-claim'].click();
assert.equal(saved.profile.gold,90);
assert.equal(saved.profile.scrap,0);
assert.equal(saved.profile.mercenary.favors,1);
assert.equal(ui['merc-token-badge'].textContent,'Tokens 1/1');
assert.equal(ui['merc-token-badge'].dataset.ready,'true');
assert.equal(ui['gambler-reward-title'].textContent,'Rewards claimed!');
assert.equal(ui['gambler-reward-items'].children.length,1);
ui['gambler-reward-claim'].click();
assert.equal(saved.profile.gold,90);
ui['gambler-reward-close'].click();
assert(!ui['gambler-reward-dialog'].open);
console.log('Victory and actual reward splash, exact-once claim and close passed');

// Nathan's equipment uses the shared inventory without allowing Legendary gear.
saved={camp:true,run:null,profile:readProfile({lastClass:'knight',owned:['iron','steel-3','iron-4']})};
ui=await reload();
ui['visit-gambler'].click();
ui['merc-open-gear'].click();
assert(ui['merc-gear-dialog'].open);
assert.equal(ui['merc-slots'].children.length,5);
assert.equal(ui['merc-stock'].children.length,2);
ui['merc-stock'].children.find(b=>b.dataset.itemId==='iron').click();
findButton(ui['merc-item-detail'],'Equip on Nathan').click();
assert.equal(saved.profile.mercenary.loadout.Armor,'iron');
assert.equal(saved.profile.loadouts.knight.Armor,undefined);
findButton(ui['merc-item-detail'],'Unequip').click();
assert.equal(saved.profile.mercenary.loadout.Armor,undefined);
ui['merc-gear-close'].click();
assert(!ui['merc-gear-dialog'].open);
console.log('Nathan equipment slots, Epic limit, equip and unequip passed');

const previousCapacitor=globalThis.Capacitor;
globalThis.Capacitor={getPlatform:()=> 'ios',isNativePlatform:()=>true,Plugins:{}};
ui=await reload();
assert.equal(ui['game-logo'].src,'icon-ios.png');
globalThis.Capacitor=previousCapacitor;
console.log('Native iOS uses the purple app icon in the masthead');

// An enabled but absent mercenary gets an actual hiring button in the workshop.
const mercProfile=readProfile({gold:100,mercenary:{enabled:true}});
const mercShop=startRun(999,'knight',mercProfile);
Object.assign(mercShop,{phase:'shop',floor:3,autoRoll:false});
mercShop.mercenary.hire=null;
saved={profile:mercProfile,run:snapshot(mercShop),autoRoll:false,autoShop:true,autoReplay:true};
pending.clear();ui=await reload();
assert(ui.shop.open);assert(!ui['shop-merc-panel'].hidden);assert(!ui['shop-merc-hire'].hidden);
assert.equal(ui['hud-tokens'].textContent,'0/1');
assert(!ui['merc-hud'].hidden);
ui['shop-merc-hire'].click();assert(ui['merc-hire-dialog'].open);assert.equal(saved.run.phase,'shop');
ui['merc-skip'].click();assert(!ui['merc-hire-dialog'].open);assert(ui.shop.open);
assert(ui['shop-merc-hire'].hidden);
ui['leave-shop'].click();assert.equal(saved.run.floor,4);assert(!saved.run.mercenary.hire.active);
console.log('Manual workshop contract, top HUD balance, bottom-left status, skip and continue passed.');

// Aura picker persists the chosen contract; shop hiring spends once on first roll.
saved={camp:true,run:null,profile:readProfile({gold:100,mercenary:{enabled:true}})};
ui=await reload();ui['visit-gambler'].click();
ui['merc-aura'].changeHandler({target:{value:'poison'}});
assert.equal(saved.profile.mercenary.aura,'poison');
assert.match(ui['merc-aura-description'].textContent,/Venom/);
const paidShop=startRun(789,'knight',saved.profile);
Object.assign(paidShop,{floor:3,phase:'shop',autoRoll:false});paidShop.mercenary.hire=null;
saved={profile:saved.profile,run:snapshot(paidShop),autoRoll:false,autoShop:false};ui=await reload();
ui['shop-merc-hire'].click();assert.equal(saved.profile.gold,100);
ui['merc-roll'].click();assert.equal(saved.profile.gold,90);
assert.match(ui['merc-hire-wallet'].textContent,/90 gold/);
ui=await reload();assert(ui['merc-hire-dialog'].open);
assert.equal(saved.profile.gold,90);
console.log('Camp aura selection and paid workshop contract persist through UI reload.');

// Pet HUD: active portrait, cooldown/ready status, untrained and hidden in camp.
for(const [pet,name] of [['husky','Thteve'],['beagle','Hummer'],['demon','Lord Gary']]){
 const p=readProfile({pet,training:{[pet]:{rank:1,xp:0}}});
 const r=startRun(789,'knight',p);r.petSkill.cooldown=6.2;
 saved={profile:p,run:snapshot(r),autoRoll:false};ui=await reload();
 assert(!ui['pet-timer'].hidden);assert.equal(ui['pet-timer'].dataset.pet,pet);
 assert.equal(ui['pet-hud-status'].textContent,'7s');assert.match(ui['pet-timer'].title,new RegExp(name));
 assert.equal(ui['pet-timer'].dataset.waiting,'true');
 r.petSkill.cooldown=0;saved={profile:p,run:snapshot(r),autoRoll:false};ui=await reload();
 assert.equal(ui['pet-hud-status'].textContent,'Ready');assert.equal(ui['pet-hud-progress'].style.width,'100%');
}
const petUntrained=readProfile({pet:'beagle'});
saved={profile:petUntrained,run:snapshot(startRun(789,'knight',petUntrained)),autoRoll:false};ui=await reload();
assert.equal(ui['pet-hud-status'].textContent,'—');assert(!ui['pet-timer'].hidden);
saved={profile:petUntrained,camp:true,run:null};ui=await reload();assert(ui['pet-timer'].hidden);
console.log('Pet HUD portrait, cooldown, ready, untrained and camp visibility passed.');
{
introSeen=druidSeen=nathanSeen=gearSeen='1';
saved={camp:true,profile:readProfile({lastClass:'necromancer',gold:100,mastery:{necromancer:{xp:100}}})};
let ui=await reload();
ui['visit-skills'].click();
let tree=()=>ui['skill-paths'].children[1],action=()=>ui['skill-paths'].children[2].lastChild;
for(let i=0;i<5;i++){
 tree().children[5].onclick();assert(action().disabled);
 tree().children[i].onclick();assert(!action().disabled);action().onclick();
}
tree().children[5].onclick();
assert(!action().disabled);assert.match(action().textContent,/10 XP/);action().onclick();
assert.equal(saved.profile.mastery.necromancer.xp,90);
ui=await reload();ui['visit-skills'].click();
tree().children[5].onclick();assert.match(action().textContent,/Equipped/);
console.log('Confirmed XP purchase and equipped state after reopening Riley’s');
}
{
 const p=readProfile({lastClass:'necromancer',mastery:{necromancer:{xp:192}}});
 const r=startRun(881,'necromancer',p);
 r.floor=15;
 saved={profile:p,run:snapshot(r)};
 let ui=await reload();
 assert.equal(ui['xp-count'].textContent,'47/60');
 assert.match(ui['xp-progress'].title,/\+5 XP this run/);
 assert.equal(ui['xp-bar'].style.width,47/60*100+'%');
 r.phase='lost';r.floor=30;
 saved={profile:p,run:snapshot(r)};
 ui=await reload();
 assert.equal(ui['xp-count'].textContent,'2/70');
 assert(ui['overlay-copy'].children.includes('+1 skill point at Riley’s'));
 ui=await reload();
 assert.equal(ui['xp-count'].textContent,'2/70');
 console.log('Mastery HUD provisional XP, level-up and banked XP on reload passed');
}
{
  const p=readProfile({lastClass:'knight'});
  for(const [floor,step] of [[1,1],[3,3],[4,4],[5,5],[6,6],[7,1]]){
    const r=startRun(108,'knight',p);
    r.floor=floor;
    saved={profile:p,run:snapshot(r)};
    const hud=await reload();
    assert.equal(hud['boss-bar'].style.height,step/6*100+'%');
    const stops=hud['shop-stops'];
    assert.deepEqual(stops.children.map(m=>m.style.top),['50%',5/6*100+'%']);
    assert.deepEqual(stops.children.map(m=>m.dataset.passed),[String(step>3),String(step>5)]);
    if(floor===7)assert.match(stops.dataset.hint,/9 and 11/);
    assert.equal(hud['boss-distance'].textContent,step===6?'HERE':'IN '+(6-step));
    assert.equal(hud['boss-progress'].parentElement.dataset.arena,String(step===6));
  }
  console.log('Vertical boss meter, boss floor and cycle reset passed');
}

{
  const p=readProfile({lastClass:'amazon'});
  const r=startRun(811,'amazon',p);
  Object.assign(r,{phase:'lost',floor:4,hp:0,drops:['iron','iron','iron']});
  saved={profile:p,run:snapshot(r),best:4,bestClass:'amazon'};
  await reload();
  const view=await reload();
  view.enter.click();
  assert(view['loot-report'].open);
  assert.equal(saved.ledger.runs,1);
  assert.equal(saved.ledger.found,3);
  view['loot-toggle'].click();
  assert.equal(saved.profile.copies.iron,3);
  view['loot-enable'].click();
  assert.equal(saved.profile.copies.iron,1);
  assert.equal(saved.ledger.duplicates,2);
  assert(saved.ledger.enabled);
  const camp=await reload();
  assert(!camp['loot-report'].open);
  camp['camp-loot'].click();
  camp['loot-list'].children[0].click();
  assert(camp['item-detail'].open);
  console.log('Camp loot preview, single settlement, persistence and gear review passed');
}

{
  const p=readProfile({lastClass:'amazon',owned:['iron','iron-1'],loadouts:{amazon:{Armor:'iron'}}});
  saved={profile:p,camp:true};
  const camp=await reload();
  assert.equal(camp['camp-auto-equip'].textContent,'Auto Equip OFF');
  camp['camp-menu-button'].click();
  camp['camp-auto-equip'].click();
  assert.equal(saved.profile.loadouts.amazon.Armor,'iron-1');
  assert.equal(camp['menu-auto-equip'].textContent,'Auto Equip ON');
  assert.equal(saved.autoEquip,true);
  const r=startRun(29,'amazon',saved.profile);
  Object.assign(r,{floor:8,drops:['iron-2','iron-4'],checkpoint:{floor:6,gold:0,drops:1}});
  saved={...saved,camp:false,run:snapshot(r),autoRoll:false,autoShop:false,autoReplay:false,autoSalvage:true,autoSalvageTier:3};
  const game=await reload();
  assert.equal(game['menu-auto-equip'].textContent,'Auto Equip ON');
  game.restart.click(); game.confirm.click();
  assert.equal(saved.profile.loadouts.amazon.Armor,'iron-2');
  assert.equal(saved.profile.copies['iron-4'],undefined);
  assert(!game['loot-equipped'].hidden);
  assert.equal(saved.profile.copies['iron-2'],1);
  game['loot-close'].click();
  game['camp-auto-equip'].click();
  assert.equal(saved.autoEquip,false);
  console.log('Auto Equip opt-in, inventory scan, persistence, checkpoint and salvage order passed');
}

{
  saved={camp:true,profile:readProfile({lastClass:'amazon',gold:5000,scrap:30,forgeXp:120,
    owned:['iron'],loadouts:{amazon:{Armor:'iron'}}})};
  const view=await reload();
  view['visit-hero'].click();
  view.slots.children[1].click();
  assert(view['item-detail'].open);
  const quick=()=>view.compare.children.find(n=>n.className==='quick-forge');
  const enhanceAll=quick().children[1];
  assert.match(enhanceAll.children[0].textContent,/Enhance → \+10/);
  assert.match(enhanceAll.children[1].textContent,/30 scrap/);
  enhanceAll.click();
  assert.equal(saved.profile.enhancements.iron,10);
  assert.equal(saved.profile.gold,3275);
  assert(view['item-detail'].open);
  quick().children[2].click();
  assert.equal(saved.profile.loadouts.amazon.Armor,'iron-3');
  assert.equal(saved.profile.gold,2250);
  assert.equal(saved.profile.enhancements.iron,10);
  assert(view['item-detail'].open);
  await reload();
  assert.equal(saved.profile.loadouts.amazon.Armor,'iron-3');
  console.log('Equipped slot opens details, max enhance and max rarity in two taps, reload passed');
}

{
  saved={camp:true,profile:readProfile({lastClass:'amazon',gold:6750,ingredients:{moonmint:210,emberroot:120}})};
  const view=await reload();
  view['visit-garden'].click();
  const buttons=index=>view['garden-recipes'].children[index].lastChild.children;
  assert.deepEqual(buttons(0).map(b=>b.textContent),['Craft ×1','Craft ×10','Craft ×100']);
  assert(!buttons(0)[2].disabled);
  assert(buttons(1)[2].disabled);
  buttons(0)[2].click();
  assert.equal(saved.profile.potions.mend,100);
  assert.equal(view.wallet.textContent,'750 gold');
  assert(buttons(0)[1].disabled);
  assert(!buttons(1)[1].disabled);
  buttons(1)[1].click();
  assert.equal(saved.profile.gold,0);
  assert(buttons(1).every(b=>b.disabled));
  await reload();
  assert.deepEqual(saved.profile.potions,{mend:100,ward:10,munchie:0});
  console.log('Greenhouse x100 and x10, shared ingredients, wallet and persistence passed');
}

{
  const p=readProfile({lastClass:'amazon'});
  const r=startRun(23,'amazon',p);
  const drops=['iron','iron-1','iron-2','iron-3','iron-4','iron-2~health.6~','iron-2~health.9~'];
  Object.assign(r,{phase:'lost',floor:12,hp:0,drops,gold:120,checkpoint:{floor:6,drops:1,gold:50}});
  saved={profile:p,run:snapshot(r),sessionStats:{seconds:1800,mend:2,ward:3,munchie:1},best:12,bestClass:'amazon'};
  await reload();
  const report=await reload();
  report.enter.click();
  const rates=report['run-rates'].children.map(tile=>tile.children[0].textContent);
  assert.deepEqual(rates,['240','4','12.0','50%','6','6.0']);
  assert.equal(saved.ledger.stats.runs,1);
  const list=report['loot-list'];
  assert.equal(list.children.length,1);
  const group=list.children[0];
  assert(group.lastChild.hidden);
  group.children[0].click();
  assert(!group.lastChild.hidden);
  assert.equal(group.lastChild.children.length,7);
  group.lastChild.children[5].click();
  assert(report['item-detail'].open);
  report['item-detail-close'].click();
  assert(report['loot-report'].open);
  assert(!list.children[0].lastChild.hidden);
  console.log('Grouped loot, detail return, rates and single settlement after reload passed');
}

{
  const low='ember-2~speed.4,crit.3~',high='ember-2~crit.3,speed.9~',trade='ember-2~speed.12,crit.2~';
  saved={camp:true,profile:readProfile({lastClass:'amazon',owned:[low,high,trade,'barbarian-iron','iron'],
    gold:5000,scrap:100,forgeXp:120,locked:[high],loadouts:{amazon:{Weapon:low}}})};
  const view=await reload();
  view['visit-hero'].click();
  const tile=id=>view.stock.children.find(b=>b.dataset.itemId===id);
  assert.equal(tile(high).dataset.upgrade,'true');
  assert(tile(high).classList.contains('upgrade-ready'));
  assert(tile(high).children.some(el=>el.className==='gear-gain' && el.textContent==='★'));
  assert.match(tile(high).title,/Direct upgrade/);
  for(const id of [low,trade,'barbarian-iron']) assert(!tile(id).dataset.upgrade);
  assert(tile('iron').dataset.upgrade);
  tile(high).click();
  findButton(view.compare,'Equip').click();
  assert.equal(saved.profile.loadouts.amazon.Weapon,high);
  assert(!tile(high).dataset.upgrade);
  assert(!tile(low).dataset.upgrade);
  view['item-detail-close'].click();
  view['camp-back'].click();
  view['visit-smith'].click();
  view['enhance-gear'].click();
  assert(!tile('iron').dataset.upgrade);
  console.log('Inventory arrow, tradeoffs, class restrictions, empty slots, lock, forge and equip refresh passed');
}

{
  saved={camp:true,profile:readProfile({lastClass:'barbarian',gold:100,mastery:{barbarian:{xp:100}}})};
  const view=await reload();
  view['visit-skills'].click();
  const root=view['skill-paths'];
  assert.deepEqual(root.children[0].children.map(b=>b.textContent),['Fury','War Cry','Iron Skin']);
  root.children[0].children[1].onclick();
  for(let i=0;i<5;i++){
    root.children[1].children[i].onclick();
    root.children[2].lastChild.onclick();
  }
  root.children[1].children[5].onclick();
  root.children[2].lastChild.onclick();
  assert.equal(saved.profile.mastery.barbarian.book.active,'cry');
  assert.equal(saved.profile.mastery.barbarian.xp,90);
  assert.equal(saved.profile.mastery.necromancer.book.active,null);
  const again=await reload();
  again['visit-skills'].click();
  assert.equal(again['skill-paths'].children[1].children[5].textContent,'Earthshatter');
  console.log('Barbarian trees, XP purchase, class isolation and persistence passed');
}
