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
