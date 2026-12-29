import assert from 'node:assert/strict';
import {quickQuote,applyQuickForge} from '../dist/quick-forge.mjs';
import {readProfile,enhance,forge,forgeOffer} from '../dist/armory.mjs';
const owner='amazon';
const roll='ember-1~speed.7~';
for(const id of ['iron',roll,'dawn-4']){
  const hero=id==='dawn-4'?'knight':owner;
  for(const mode of ['enhance','upgrade']){
    for(const [gold,scrap,forgeXp,level] of [[0,0,0,0],[145,2,0,0],[400,20,65,0],[1400,16,120,4],[200000,3000,120,10],[200000,3000,120,0]]){
      const p=readProfile({owned:[id],gold,scrap,forgeXp,enhancements:{iron:level,ember:level,dawn:level},
        loadouts:id==='iron'?{amazon:{Armor:id},knight:{Armor:id}}:{[hero]:{Weapon:id}}});
      if(id==='iron')p.mercenary.loadout.Armor=id;
      const expected=structuredClone(p);
      const q=quickQuote(p,hero,id,mode);
      assert.deepEqual(p,expected);
      let next=id,n=0;
      if(mode==='enhance'){
        while(enhance(expected,id)) n++;
      }else{
        while(true){
          const offer=forgeOffer(expected,next);
          if(!forge(expected,hero,next)) break;
          next=offer.next.id;
          n++;
        }
      }
      assert.equal(q?.steps??0,n);
      assert.equal(applyQuickForge(p,q),n>0);
      assert.deepEqual(p,expected);
    }
  }
}
const p=readProfile({owned:[roll],gold:5000,scrap:30,forgeXp:120});
assert.equal(quickQuote(p,'knight',roll,'upgrade'),null);
const q=quickQuote(p,owner,roll,'upgrade');
p.locked.push(roll);
assert.equal(applyQuickForge(p,q),false);
p.locked=[];
p.gold=1;
assert.equal(applyQuickForge(p,q),false);
assert.equal(p.gold,1);
assert.deepEqual(p.owned,[roll]);
console.log('Quick forge matches sequential costs, caps, rarity, inherited rolls, loadouts and lock rules');
