// node tests/depth.mjs <class> <scenario> [seed count] [first seed] [cap floor for JSON report]
import {startRun,tick,workshopPlan,upgradeGear,leaveShop} from '../dist/game.mjs';
import {readProfile,equip,catalog,scrapValue} from '../dist/armory.mjs';
const [owner,scenario,count='16',first='1',capArg]=process.argv.slice(2);
const cap=Number(capArg ?? 19);
if(!Number.isSafeInteger(cap) || cap<7) throw Error('Cap must be an integer >= 7');
const builds={
  knight:['thorn','bastion','relic','haste'],
  amazon:['wind','silk','quiver','haste'],
  barbarian:['hunger','bear','tusk','fury'],
  necromancer:['marrow','shroud','lich','pact'],druid:['grovestaff','leafmail','antlers','groveband','focus-ignite']
};
const [tier,level]=({
  bare:[0,0],epic:[3,0],mid:[3,5],high:[3,10],max:[4,10],
  offense:[4,10],guard:[4,10],master:[4,10]
})[scenario];
const build=scenario==='offense' ? [owner==='knight'?'dawn':owner+'-iron','silk','hawk','might'] : builds[owner];
const owned=tier ? build.map(base=>base+'-'+tier) : [];
const p=readProfile({owned,enhancements:Object.fromEntries(build.map(base=>[base,level]))},()=>.4);
for(const id of owned) if(!equip(p,owner,id)) throw Error(id);
if(scenario==='master') {p.mastery[owner].ranks=[3,3]; p.mastery[owner].masterSkill=true;}
const results=[];
for(let seed=+first;seed<+first+Number(count);seed++){
  let r=startRun(seed,owner,p);
  r.autoRoll=true;
  for(let t=0;t<120000*Math.ceil(cap/19) && r.floor<cap && r.phase!=='lost';t++){
    if(r.phase==='shop'){
      if(scenario==='guard'){
        for(const key of ['health','defense','attack']) upgradeGear(r,key);
      } else for(const key of workshopPlan(r)) upgradeGear(r,key);
      r=leaveShop(r);
    } else r=tick(r,1/60);
  }
  if(r.phase!=='lost' && r.floor<cap) throw Error('Timeout '+owner+' '+seed+' '+scenario);
  const scrap=(r.drops??[]).reduce((n,id)=>n+scrapValue(catalog[id]),0);
  results.push({floor:r.floor,gold:r.gold,scrap});
}
const floors=results.map(r=>r.floor).sort((a,b)=>a-b);
const median=(floors[Math.floor((floors.length-1)/2)]+floors[Math.floor(floors.length/2)])/2;
const mean=k=>results.reduce((sum,r)=>sum+r[k],0)/results.length;
if(capArg) {
  const bosses=Object.fromEntries(Array.from({length:Math.floor((cap-1)/6)},(_,i)=>{
    const floor=(i+1)*6;
    return [floor,{arrive:floors.filter(n=>n>=floor).length,clear:floors.filter(n=>n>floor).length}];
  }));
  console.log(JSON.stringify({owner,scenario,count:Number(count),first:Number(first),cap,median,bosses,capHits:floors.filter(n=>n>=cap).length,gold:mean('gold'),scrap:mean('scrap')}));
} else {
  console.log([owner,scenario,median,...[12,13,18,19].map(f=>floors.filter(n=>n>=f).length),mean('gold'),mean('scrap')].join(','));
}
