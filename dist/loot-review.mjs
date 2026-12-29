import {BOSS_INTERVAL} from './src/config/floor-milestones.mjs';
import {runXp,equip,slots,catalog,canSalvage,salvageValue,scrapValue,salvageThroughTier,gearDeltas,fitsSlot} from './armory.mjs?v=201';

// Compare only equal designs, rarity and affix sets. Keep incomparable rolls.
// For dual wielding, discard a copy only if two others can replace it.
export function duplicatePreview(p) {
  const groups=new Map(), items=[];
  const protectedIds=new Set([...p.locked,...p.tempered,...Object.values(p.mercenary?.loadout??{}),
    ...Object.values(p.loadouts).flatMap(set=>Object.values(set))]);
  for(const id of p.owned){
    const i=catalog[id];
    if(i.tier>=5 || i.gamblerExclusive || i.base==='karl' || i.gem || (p.canReturnKarl && id==='wayfarer-4')) continue;
    const rolls=[...(i.rolls??[])].sort(([a],[b])=>a.localeCompare(b));
    const key=[i.design??id,...rolls.map(([k])=>k)].join('/');
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push({id,values:rolls.map(([,n])=>n),protected:protectedIds.has(id)||!canSalvage(p,id)});
  }
  let count=0,gold=0,scrap=0;
  for(const group of groups.values()){
    group.sort((a,b)=>Number(b.protected)-Number(a.protected));
    for(const [index,row] of group.entries()){
      const {id,values}=row,i=catalog[id];
      if(p.locked.includes(id)) continue;
      let need=i.owner==='barbarian' && i.slot==='Weapon'?2:1;
      for(let j=0;j<group.length && need>0;j++){
        const other=group[j];
        if(j===index || !other.values.every((n,k)=>n>=values[k])) continue;
        if(j<index || other.values.some((n,k)=>n>values[k])) need-=p.copies[other.id];
      }
      const hands=p.loadouts.barbarian;
      const equippedTwice=hands?.Weapon===id && hands.Secondary===id;
      const quantity=p.copies[id]-Math.max(0,need,equippedTwice?2:Number(row.protected));
      if(quantity<=0) continue;
      items.push({id,quantity});
      count+=quantity;
      gold+=quantity*salvageValue(i);
      scrap+=quantity*scrapValue(i);
    }
  }
  return {items,count,gold,scrap};
}

export function consolidate(p){
  const sale=duplicatePreview(p);
  for(const {id,quantity} of sale.items){
    p.copies[id]-=quantity;
    if(!p.copies[id]) delete p.copies[id];
  }
  p.owned=p.owned.filter(id=>p.copies[id]);
  p.gold+=sale.gold;
  p.scrap+=sale.scrap;
  return sale;
}

export function readLedger(data,p){
  const ledger={stats:readAnalytics(data?.stats),enabled:data?.enabled===true,reviewed:data?.reviewed===true};
  for(const k of ['runs','floor','found','duplicates','equipped','auto','gold','scrap'])
    ledger[k]=Number.isSafeInteger(data?.[k])&&data[k]>=0?data[k]:0;
  ledger.ids=Array.isArray(data?.ids)?[...new Set(data.ids.filter(id=>typeof id==='string'&&Object.hasOwn(p.copies,id)))]:[];
  ledger.worn=Array.isArray(data?.worn)?data.worn.filter(x=>x && slots.includes(x.slot) &&
    Object.hasOwn(p.loadouts,x.owner) && p.loadouts[x.owner][x.slot]===x.id && Object.hasOwn(p.copies,x.id)).slice(-25):[];
  return ledger;
}
export function recordCleanup(ledger,p,sale){
  ledger.duplicates+=sale.count;
  ledger.gold+=sale.gold;
  ledger.scrap+=sale.scrap;
  ledger.ids=ledger.ids.filter(id=>p.copies[id]);
}
// A direct upgrade must retain every current bonus, including temper stats.
// The Knight's extra shield mitigation is applied outside the bonus table.
function comparison(p,owner,item,slot){
  const current=catalog[p.loadouts[owner][slot]];
  const changes=gearDeltas(item,current,p.enhancements,slot);
  const shieldLoss=owner==='knight' && slot==='Secondary' && current?.tier>=4 && item.tier<4;
  return {changes,upgrade:!shieldLoss && changes.length>0 && changes.every(d=>d.change>0)};
}

// Use the same target as the gear detail panel. A Barbarian can only
// use a weapon in both hands when a second copy is available.
export function inventoryUpgrade(p,owner,item,filter){
  const slot=owner==='barbarian' && filter==='Secondary' ? 'Secondary' : item.slot;
  const set=p.loadouts[owner];
  if(!fitsSlot(owner,item,slot) || set[slot]===item.id || !p.copies[item.id]) return false;
  if(Object.values(set).includes(item.id) && p.copies[item.id]<2) return false;
  return comparison(p,owner,item,slot).upgrade;
}

export function equipUpgrades(l,p,owner,ids){
  const set=p.loadouts[owner];
  if(!set || !ids.length) return 0;
  const locked=new Set(p.locked);
  const candidates=new Set(ids);
  const changes=[];
  for(const slot of slots){
    const previous=set[slot];
    if(locked.has(previous)) continue;
    let best=previous;
    // Prefer higher rarity among competing improvements, then refine the
    // choice only when doing so gives up none of the selected bonuses.
    const eligible=[];
    for(const id of candidates){
      const item=catalog[id];
      if(!p.copies[id] || locked.has(id) || id===previous || !fitsSlot(owner,item,slot)) continue;
      if(Object.values(set).includes(id) && p.copies[id]<2) continue;
      if(owner==='barbarian' && slot==='Secondary' && previous && catalog[previous].slot!==item.slot) continue;
      if(comparison(p,owner,item,slot).upgrade) eligible.push(item);
    }
    eligible.sort((a,b)=>b.tier-a.tier || a.id.localeCompare(b.id));
    for(const item of eligible){
      if(best===previous){best=item.id;continue}
      const delta=gearDeltas(item,catalog[best],p.enhancements,slot);
      if(owner==='knight' && slot==='Secondary' && catalog[best].tier>=4 && item.tier<4) continue;
      if(delta.length && delta.every(d=>d.change>0)) best=item.id;
    }
    if(best===previous || !equip(p,owner,best,slot)) continue;
    changes.push({owner,slot,id:best});
    if(owner==='barbarian' && slot==='Weapon' && previous) candidates.add(previous);
  }
  for(const change of changes){
    l.worn=l.worn.filter(x=>x.owner!==owner || x.slot!==change.slot);
    l.worn.push(change);
  }
  l.equipped+=changes.length;
  return changes.length;
}

export function recordRun(l,p,drops,floor,autoTier,equipOwner=null,run=null){
  if(l.reviewed) Object.assign(l,readLedger({enabled:l.enabled},p));
  if(run) addRun(l.stats,run,floor);
  l.runs++;
  l.floor=Math.max(l.floor,floor);
  l.found+=drops.length;
  const ids=new Set(l.ids);
  for(const id of drops) if(p.copies[id]) ids.add(id);
  l.ids=[...ids];
  if(equipOwner) equipUpgrades(l,p,equipOwner,drops);
  const auto=autoTier==null?{count:0,gold:0,scrap:0}:salvageThroughTier(p,autoTier);
  l.auto+=auto.count;
  l.gold+=auto.gold;
  l.scrap+=auto.scrap;
  const sale=l.enabled?consolidate(p):{count:0,gold:0,scrap:0};
  recordCleanup(l,p,sale);
  return {count:auto.count+sale.count,gold:auto.gold+sale.gold,scrap:auto.scrap+sale.scrap};
}

export function reviewRows(l,p,owner){
  return l.ids.filter(id=>p.copies[id]).map(id=>{
    const item=catalog[id];
    const fits=fitsSlot(owner,item,item.slot);
    const {changes,upgrade}=fits?comparison(p,owner,item,item.slot):{changes:[],upgrade:false};
    return {item,upgrade,changes,fits};
  }).sort((a,b)=>Number(b.upgrade)-Number(a.upgrade)||Number(b.fits)-Number(a.fits)||b.item.tier-a.item.tier||a.item.name.localeCompare(b.item.name));
}

// Preserve the upgrade-first order of reviewRows. No inventory changes.
export function groupRolls(rows){
  const groups=new Map();
  for(const row of rows){
    const key=row.item.base;
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(row);
  }
  return [...groups.values()];
}

export function readSession(data){
  const stats={};
  for(const key of ['seconds','mend','ward','munchie']){
    const n=data?.[key];
    stats[key]=(key==='seconds'?Number.isFinite(n):Number.isSafeInteger(n)) && n>=0?n:0;
  }
  return stats;
}

function readAnalytics(data){
  const stats=readSession(data);
  for(const key of ['runs','floors','wins','attempts','gold','xp']){
    const n=data?.[key];
    stats[key]=Number.isSafeInteger(n)&&n>=0?n:0;
  }
  return stats;
}

function addRun(stats,run,floor){
  // Older active saves lack the start of their timer. Never inflate rates
  // by crediting a whole run against only its last few seconds.
  if(!run.sessionStats) return;
  const session=readSession(run.sessionStats);
  for(const key of Object.keys(session)) stats[key]+=session[key];
  const secured=run.checkpoint?.floor??0;
  const skipped=Math.floor(((run.startFloor??1)-1)/BOSS_INTERVAL);
  stats.runs++;
  stats.floors+=floor;
  stats.attempts+=Math.max(0,Math.floor(floor/BOSS_INTERVAL)-skipped);
  stats.wins+=Math.max(0,Math.floor(secured/BOSS_INTERVAL)-skipped);
  stats.gold+=run.forfeitSettled?(run.checkpoint?.gold??0):run.gold;
  stats.xp+=run.forfeitSettled?runXp(run,secured).mastery:run.masteryEarned??0;
}
