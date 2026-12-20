// node tests/campaign.mjs [first seed] [count] [optional build filter]
import {startRun,tick,workshopPlan,leaveShop,upgradeGear} from '../dist/game.mjs';
import {readProfile,catalog,equip} from '../dist/armory.mjs';
import assert from 'node:assert/strict';
const first=Number(process.argv[2]??101), n=Number(process.argv[3]??8);
const classes={knight:['dawn','shield-rime'],amazon:['gale','quiver-venom'],barbarian:['hunger','roar'],necromancer:['hex','tome-freeze']};
function test(owner,label,items,ranks,pet,rank){
  if(process.argv[4]&&!new RegExp(process.argv[4]).test(label))return;
  const p=readProfile({owned:items,pet,training:{[pet]:{xp:36,rank}},mastery:{[owner]:{xp:180,ranks}}},()=>.5);
  items.forEach((id,i)=>{
    assert(equip(p,owner,id,i===1?'Secondary':catalog[id].slot),id);
    p.enhancements[catalog[id].base]=label.startsWith("early")?0:10;
  });
  for(let seed=first;seed<first+n;seed++){
    let r=startRun(seed,owner,p),peak=0,previous=0,steps=0;
    r.autoRoll=true;
    while(r.floor<67 && r.phase!=='lost'){
      if(previous!==r.floor){previous=r.floor;steps=0;}
      if(++steps>36000)throw Error(JSON.stringify([owner,label,seed,r.floor,r.phase,r.hero,r.enemies.filter(e=>e.hp)]));
      if(r.phase==='shop'){
        for(const key of workshopPlan(r))upgradeGear(r,key);
        r=leaveShop(r);
      }else r=tick(r,1/60);
      peak=Math.max(peak,r.defense);
    }
    console.log(JSON.stringify({seed,owner,label,floor:r.floor,peak}));
  }
}
test('amazon','player',['ember-3','quiver-freeze-3','silk-3','quiver-3','brew-4'],[0,0],'husky',1);
test('barbarian','player',['blood-4','cleaver-3','silk-3','hawk-3','brew-4'],[1,1],'demon',2);
for(const tier of [0,1,2,3,4,5]) for(const [owner,pair] of Object.entries(classes)){
  const items=[...pair,'bastion','hawk','haste'].map(id=>tier?id+'-'+tier:id);
  test(owner,'tier'+tier,items,[3,3],'demon',3);
}
// Separate first acquisitions from stress tests with late-game training.
if(process.argv[4]?.includes('early')){
  for(const tier of [0,1]) for(const [owner,pair] of Object.entries(classes)){
    const items=[...pair,'bastion','hawk','haste'].map(id=>tier?id+'-'+tier:id);
    test(owner,'early'+tier,items,[0,0],'husky',1);
  }
}
