export function createTree(owner,trees){
  const triggers={auto:'In range',crowd:'3+ foes or boss',boss:'Boss only'};
  const paths=Object.keys(trees);
  const spent=(book,key)=>trees[key].skills.reduce((sum,[id])=>sum+(book?.levels?.[id]||0),0);
  const total=b=>paths.reduce((n,k)=>n+spent(b,k),0);
  // Point 1 is free. Each new point costs another 10 XP more than the last.
  const threshold=n=>5*n*(n-1);
  const points=xp=>Math.min(45,Math.floor((1+Math.sqrt(1+.8*xp))/2));
  const ultimateCost=10;
  const missing=(b,key)=>trees[key].skills.slice(3).filter(([id])=>!b.levels[id]);
  const unlocked=(b,key)=>Object.hasOwn(b.unlocks,key);
  // XP spent on ultimates still counts toward lifetime skill points.
  const invested=b=>paths.reduce((sum,key)=>sum+(b?.unlocks?.[key]===ultimateCost?ultimateCost:0),0);
  const earned=s=>s.xp+invested(s.book);
  const budget=s=>points(earned(s));
  const legacyBuild=s=>total(s.book)>budget(s);
  const available=s=>Math.max(0,budget(s)-total(s.book));
  function progress(s){
   const held=Math.max(budget(s),total(s.book));
   if(held>=45)return null;
   const start=threshold(held),end=threshold(held+1);
   return {next:held+1,remaining:end-earned(s),current:Math.max(0,earned(s)-start),cost:end-start};
  }
  function unlock(s,key){
   const b=s.book;
   if(!b||!paths.includes(key)||unlocked(b,key)||missing(b,key).length||s.xp<ultimateCost)return false;
   s.xp-=ultimateCost;
   b.unlocks[key]=ultimateCost;
   b.active=key;
   return true;
  }
  const parent=(key,index)=>index?trees[key].skills[index<3?0:index-2]:null;
  function cleanBook(input,xp){
   const b={levels:{},unlocks:{},active:null,trigger:Object.hasOwn(triggers,input?.trigger)?input.trigger:'auto'};
   // Loading a paid-for build may exceed the new budget. Only learn() awards
   // new ranks. Never truncate a live run or choose which skills to remove.
   const lifetime=xp+invested(input);
   const loadLimit=owner==='necromancer'?Math.min(45,1+Math.floor(lifetime/8)):points(lifetime);
   for(const key of paths)trees[key].skills.forEach(([id],i)=>{
     const rank=input?.levels?.[id],need=parent(key,i);
     if(Number.isInteger(rank)&&rank>0&&rank<=5&&(!need||b.levels[need[0]])&&total(b)+rank<=loadLimit)b.levels[id]=rank;
   });
   // Previously earned 20-point ultimates cost nothing to keep and refund no XP.
   for(const key of paths){
     if(owner==='necromancer'&&spent(b,key)>=20&&(input?.unlocks===undefined||input.unlocks?.[key]===0))b.unlocks[key]=0;
     else if(input?.unlocks?.[key]===ultimateCost&&!missing(b,key).length)b.unlocks[key]=ultimateCost;
   }
   b.active=paths.find(k=>k===input?.active&&unlocked(b,k))??paths.find(k=>unlocked(b,k))??null;
   return b;
  }
  // Import legacy training once when opening the new game client. Live runs
  // have independent snapshots, including previously charged ultimates.
  function enroll(s){
   if(s.book)return 0;
   const keepSpin=owner==='barbarian'&&s.masterSkill;
   const refund=s.ranks.reduce((sum,rank)=>sum+[0,10,35,85][rank],s.masterSkill?10:0);
   s.xp=Math.min(Number.MAX_SAFE_INTEGER,s.xp+refund);
   s.ranks=[0,0];s.masterSkill=false;s.book=cleanBook(null,s.xp);
   if(keepSpin){
     // The old 3/3 + 3/3 + Whirlwind build cost 180 XP, enough for
     // six points. Allocate the five prerequisites and keep its paid ultimate.
     for(let i=0;i<5;i++)learn(s,'fury',i);
     unlock(s,'fury');
   }
   return refund;
  }
  function learn(s,key,i){
   const row=trees[key]?.skills?.[i],b=s.book;
   if(!row||!b||available(s)<1)return false;
   const [id]=row,previous=parent(key,i);
   if((previous&&!b.levels[previous[0]])||b.levels[id]>=5)return false;
   b.levels[id]=(b.levels[id]??0)+1;
   return true;
  }
  const resetCost=100;
  function respec(p){
   const s=p.mastery[owner];
   const price=legacyBuild(s)?0:resetCost;
   if(!total(s.book)||p.gold<price)return false;
   p.gold-=price;s.xp=earned(s);s.book=cleanBook(null,s.xp);return true;
  }
  return {triggers,paths,spent,total,threshold,points,ultimateCost,missing,unlocked,earned,budget,legacyBuild,available,progress,unlock,parent,cleanBook,enroll,learn,resetCost,respec};
}
