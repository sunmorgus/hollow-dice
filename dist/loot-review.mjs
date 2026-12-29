import {catalog,canSalvage,salvageValue,scrapValue,salvageThroughTier,gearDeltas,fitsSlot} from './armory.mjs?v=201';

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
  const ledger={enabled:data?.enabled===true,reviewed:data?.reviewed===true};
  for(const k of ['runs','floor','found','duplicates','auto','gold','scrap'])
    ledger[k]=Number.isSafeInteger(data?.[k])&&data[k]>=0?data[k]:0;
  ledger.ids=Array.isArray(data?.ids)?[...new Set(data.ids.filter(id=>typeof id==='string'&&Object.hasOwn(p.copies,id)))]:[];
  return ledger;
}
export function recordCleanup(ledger,p,sale){
  ledger.duplicates+=sale.count;
  ledger.gold+=sale.gold;
  ledger.scrap+=sale.scrap;
  ledger.ids=ledger.ids.filter(id=>p.copies[id]);
}
export function recordRun(l,p,drops,floor,autoTier){
  if(l.reviewed) Object.assign(l,readLedger({enabled:l.enabled},p));
  l.runs++;
  l.floor=Math.max(l.floor,floor);
  l.found+=drops.length;
  const ids=new Set(l.ids);
  for(const id of drops) if(p.copies[id]) ids.add(id);
  l.ids=[...ids];
  const auto=autoTier==null?{count:0,gold:0,scrap:0}:salvageThroughTier(p,autoTier);
  l.auto+=auto.count;
  l.gold+=auto.gold;
  l.scrap+=auto.scrap;
  const sale=l.enabled?consolidate(p):{count:0,gold:0,scrap:0};
  recordCleanup(l,p,sale);
  return {count:auto.count+sale.count,gold:auto.gold+sale.gold,scrap:auto.scrap+sale.scrap};
}

export function reviewRows(l,p,owner){
  const set=p.loadouts[owner];
  return l.ids.filter(id=>p.copies[id]).map(id=>{
    const item=catalog[id];
    const fits=fitsSlot(owner,item,item.slot);
    const changes=fits?gearDeltas(item,catalog[set[item.slot]],p.enhancements):[];
    const upgrade=changes.length>0 && changes.every(d=>d.change>0);
    return {item,upgrade,changes,fits};
  }).sort((a,b)=>Number(b.upgrade)-Number(a.upgrade)||Number(b.fits)-Number(a.fits)||b.item.tier-a.item.tier||a.item.name.localeCompare(b.item.name));
}
