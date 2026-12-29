import assert from 'node:assert/strict';
import {readProfile,collectDrops,catalog,scrapValue,salvageValue} from '../dist/armory.mjs';
import {duplicatePreview,consolidate,readLedger,recordRun,reviewRows} from '../dist/loot-review.mjs';
const p=readProfile();
const low='ember-2~speed.4,crit.3~',high='ember-2~crit.3,speed.9~',trade='ember-2~speed.5,crit.6~';
const gem=low+'jade',axe='barbarian-iron';
collectDrops(p,{drops:[low,low,high,trade,gem,gem,axe,axe,axe,'karl-5','karl-5']});
const before=structuredClone(p);
assert.equal(duplicatePreview(p).count,3);
assert.deepEqual(p,before);
const sale=consolidate(p);
assert.equal(sale.count,3);
assert.equal(p.gold-before.gold,2*salvageValue(catalog[low])+salvageValue(catalog[axe]));
assert.equal(p.scrap-before.scrap,2*scrapValue(catalog[low])+scrapValue(catalog[axe]));
assert(!p.copies[low]);
assert.equal(p.copies[high],1);
assert.equal(p.copies[trade],1);
for(const id of [gem,axe,'karl-5'])assert.equal(p.copies[id],2);
assert.equal(consolidate(p).count,0);
for(const protect of [x=>x.locked.push(low),x=>x.tempered.push(low),x=>x.loadouts.amazon.Weapon=low,x=>x.mercenary.loadout.Weapon=low]){
  const x=structuredClone(before);
  protect(x);consolidate(x);assert(x.copies[low]);
}
p.loadouts.amazon.Weapon=low;
p.loadouts.barbarian={Weapon:axe,Secondary:axe};
collectDrops(p,{drops:[low]});
let l=readLedger({enabled:true},p);
for(let n=1;n<=300;n++){
  const drops=[low,high,trade,'iron'];
  collectDrops(p,{drops});
  recordRun(l,p,drops,n%52,0);
  l=readLedger(JSON.parse(JSON.stringify(l)),p);
}
assert.equal(l.runs,300);
assert.equal(l.floor,51);
assert.equal(l.auto,300);
assert.equal(l.duplicates,900);
assert.equal(l.found,1200);
assert.equal(l.ids.length,3);
assert.equal(reviewRows(l,p,'amazon').filter(r=>r.upgrade).length,2);
l.reviewed=true;
recordRun(l,p,[],3,null);
assert.equal(l.runs,1);assert.equal(l.found,0);assert.equal(l.enabled,true);
console.log('300 runs, duplicate protections, payouts, stat tradeoffs and ledger reload passed');

{
  const owner='amazon';
  const hero=readProfile({lastClass:owner,owned:[low],loadouts:{amazon:{Weapon:low}}});
  const ledger=readLedger({enabled:true},hero);
  const add=(drops,tier=null)=>{
    collectDrops(hero,{drops});
    recordRun(ledger,hero,drops,12,tier,owner);
  };
  const other='ember-2~speed.12,crit.2~';
  add([other,axe]);
  assert.equal(hero.loadouts.amazon.Weapon,low);
  hero.locked=[low];add([high]);
  assert.equal(hero.loadouts.amazon.Weapon,low);
  hero.locked=[high];add([high]);
  assert.equal(hero.loadouts.amazon.Weapon,low);
  hero.locked=[];add([high],3);
  assert.equal(hero.loadouts.amazon.Weapon,high);
  assert.equal(hero.copies[high],1);
  assert.deepEqual(hero.loadouts.barbarian,{});
  ledger.reviewed=true;
  for(let n=0;n<300;n++) add([high],3);
  assert.equal(ledger.equipped,0);
  assert.equal(hero.loadouts.amazon.Weapon,high);
  assert.equal(hero.copies[high],1);
}
{
  const p=readProfile(),l=readLedger({},p);
  for(const id of [axe,'barbarian-iron-2','barbarian-iron-2']){
    collectDrops(p,{drops:[id]});
    recordRun(l,p,[id],4,null,'barbarian');
    const set=p.loadouts.barbarian;
    if(set.Weapon===set.Secondary) assert.equal(p.copies[set.Weapon],2);
  }
  assert.equal(l.equipped,4);
  assert.equal(p.loadouts.barbarian.Secondary,'barbarian-iron-2');
}
console.log('Direct gains, mixed rolls, locks, class compatibility, dual wield and 300 repeated drops passed');

{
  const {readSession,groupRolls}=await import('../dist/loot-review.mjs');
  const {consumePotion,startRun,activateCraftedPotions}=await import('../dist/game.mjs');
  const p=readProfile({potions:{mend:1,ward:2,munchie:1}});
  const r=startRun(100,'amazon',p);
  r.sessionStats=readSession();
  assert(!consumePotion(r,'mend'));
  assert(activateCraftedPotions(r));
  assert(consumePotion(r,'munchie'));
  assert.deepEqual(r.sessionStats,{seconds:0,mend:0,ward:1,munchie:1});
  const l=readLedger(null,p);
  for(let i=0;i<300;i++){
    const run={startFloor:13,floor:24,gold:90,checkpoint:{floor:18,gold:60},forfeitSettled:true,
      sessionStats:{seconds:12,mend:1,ward:2,munchie:0}};
    recordRun(l,p,[],24,null,null,run);
  }
  assert.deepEqual(l.stats,{runs:300,seconds:3600,mend:300,ward:600,munchie:0,floors:7200,
    wins:300,attempts:600,gold:18000,xp:1800});
  assert.deepEqual(readLedger(JSON.parse(JSON.stringify(l)),p).stats,l.stats);
  l.reviewed=true;
  recordRun(l,p,[],6,null,null,{sessionStats:readSession(),gold:3,checkpoint:{floor:6},masteryEarned:0});
  assert.equal(l.stats.runs,1);
  assert.equal(l.stats.wins,1);
  assert.equal(l.stats.attempts,1);
  assert.equal(l.stats.mend,0);
  const rolls=[high,low,trade,'iron','iron-2'];
  collectDrops(p,{drops:rolls});
  const rows=reviewRows({ids:rolls},p,'amazon');
  const groups=groupRolls(rows);
  assert.equal(groups.length,2);
  assert.equal(groups.flat().length,5);
  assert(groups.every(g=>g.every(row=>row.item.base===g[0].item.base)));
  console.log('300 late-region exits, checkpoint gold and XP, potion consumption, grouping and report reset passed');
}

{
  const {inventoryUpgrade}=await import('../dist/loot-review.mjs');
  const id='barbarian-iron-2';
  const p=readProfile({owned:[id,axe],loadouts:{barbarian:{Weapon:id,Secondary:axe}}});
  assert(!inventoryUpgrade(p,'barbarian',catalog[id],'Secondary'));
  p.copies[id]=2;
  assert(inventoryUpgrade(p,'barbarian',catalog[id],'Secondary'));
  assert(!inventoryUpgrade(p,'barbarian',catalog[id],null));
  assert(!inventoryUpgrade(p,'amazon',catalog[id],null));
  console.log('Barbarian off-hand comparison and second copy requirement passed');
}
