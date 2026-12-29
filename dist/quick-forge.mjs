import {catalog,enhance,enhancementLevel,forge,forgeOffer,canForge,maxEnhancement} from './armory.mjs?v=201';

// Run the normal smith actions on a draft. Each step uses the previous
// result, so skipped tiers, inherited rolls and shared loadouts work exactly
// as they do when the player buys one step at a time.
function simulate(p,owner,id,mode){
  const item=catalog[id];
  if(!item || !p.copies[id] || !p.loadouts[owner] || (item.owner && item.owner!==owner)) return null;
  const draft={...p,enhancements:{...p.enhancements},tempered:[...p.tempered]};
  let next=id,steps=0;
  if(mode==='enhance'){
    while(steps<maxEnhancement && enhance(draft,id)) steps++;
  } else if(mode==='upgrade'){
    if(!canForge(p,forgeOffer(p,id))) return null;
    draft.copies={...p.copies};
    draft.owned=[...p.owned];
    draft.loadouts=Object.fromEntries(Object.entries(p.loadouts).map(([key,set])=>[key,{...set}]));
    if(p.mercenary) draft.mercenary={...p.mercenary,loadout:{...p.mercenary.loadout}};
    while(steps<5){
      const offer=forgeOffer(draft,next);
      if(!offer || !forge(draft,owner,next)) break;
      next=offer.next.id;
      steps++;
    }
  }
  if(!steps) return null;
  const quote={owner,id,mode,next,steps,level:enhancementLevel(catalog[next],draft.enhancements),
    gold:p.gold-draft.gold,scrap:p.scrap-draft.scrap};
  return {draft,quote};
}

export function quickQuote(p,owner,id,mode){
  return simulate(p,owner,id,mode)?.quote??null;
}

export function applyQuickForge(p,quote){
  if(!quote) return false;
  const result=simulate(p,quote.owner,quote.id,quote.mode);
  if(!result || Object.entries(result.quote).some(([key,value])=>quote[key]!==value)) return false;
  const {draft}=result;
  Object.assign(p,draft);
  if(!draft.canReturnKarl) delete p.canReturnKarl;
  return true;
}
