// Paired seed smoke benchmark, beginning in late Nightmare with maxed hero gear.
import {readProfile,catalog,equip,slots} from '../dist/armory.mjs';
import {startRun,tick,workshopPlan,upgradeGear,leaveShop} from '../dist/game.mjs';
const count=Number(process.argv[2]??3),start=Number(process.argv[3]??109),limit=Number(process.argv[4]??121);
const builds={amazon:['gale-5','bastion-5','hawk-5','haste-5','quiver-venom-5'],knight:['dawn-5','bastion-5','hawk-5','haste-5','shield-rime-5']};
const merc=['dawn-3','bastion-3','hawk-3','haste-3','shield-rime-3'];
for(const [owner,items] of Object.entries(builds)){
 for(const aura of ['none','attack','defense']){
  const floors=[],uptimes=[],endReasons=[];
  for(let seed=10001;seed<10001+count;seed++){
   const owned=[...new Set([...items,...merc])];
   const p=readProfile({gold:5000,owned,pet:'demon',training:{demon:{xp:36,rank:3}},mastery:{[owner]:{ranks:[3,3],masterSkill:true}},mercenary:{enabled:aura!=='none',aura,favors:1,loadout:Object.fromEntries(slots.map((s,i)=>[s,merc[i]]))}},()=>.5);
   for(const [i,id] of items.entries()){if(!equip(p,owner,id,slots[i]))throw Error(id);}
   for(const id of owned)p.enhancements[catalog[id].base]=10;
   let r=startRun(seed,owner,p,start),steps=0,alive=0;
   r.autoRoll=true;
   for(;steps<60*900&&r.floor<limit&&r.phase!=='lost';steps++){
    if(r.phase==='shop'){for(const stat of workshopPlan(r))upgradeGear(r,stat);r=leaveShop(r);}
    else r=tick(r,1/60);
    alive+=Number(!!r.mercenary?.actor);
   }
   floors.push(r.floor);uptimes.push(Math.round(alive/Math.max(1,steps)*100));endReasons.push(r.phase==='lost'?'defeated':r.floor>=limit?'target':'time cap');
  }
  console.log(JSON.stringify({owner,aura,start,limit,floors,mean:floors.reduce((a,b)=>a+b,0)/count,uptimes,endReasons}));
 }
}
