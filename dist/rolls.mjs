// Stable, bounded save format: design~affix.value,...~gem. Only catalog
// designs are enumerable, so rolls never change the original drop pools.
export const mods={
 recovery:['Tempo','% faster pet cooldown',8,16],warding:['Ash','% fireball resistance',10,25],speed:['Frenzy','% attack speed',4,12],critChance:['Precision','% crit chance',3,8],
 piercing:['Fangs',' armor penetration',1,3],leech:['the Vampire','% weapon life steal',2,5],
 health:['Vigor',' max HP',5,15],defense:['Fortitude',' starting shield',6,16],
 dodge:['Mist','% dodge',3,7],block:['Stone','% block (half damage)',6,14],
 resist:['Iron','% damage reduction',4,9],thorns:['Briars',' thorns damage',1,4],
 regen:['Renewal',' HP per 10s in combat',1,3],stride:['Wind','% movement speed',5,12],
 chestGold:['Fortune',' gold per chest',3,10],luck:['Discovery','% more drop chance',10,25],
 potion:['Remedies','% potion strength',10,25],crit:['Ruin',' critical damage',2,6],
 element:['Embers',' elemental damage',1,3],first:['Discipline',' rank to first learned path',1,1],
 second:['Insight',' rank to second learned path',1,1],master:['Mastery','% master skill effect',10,25]
};
const pools={Weapon:'speed critChance piercing leech crit first second master',
 Armor:'health defense dodge resist thorns regen stride block warding',Helm:'health defense luck critChance potion first second master',
 Ring:'speed leech crit luck potion chestGold dodge regen recovery',Secondary:'block defense speed crit piercing first second master'};
export const gems={ruby:['Ruby','crit',4],jade:['Jade','health',10],opal:['Opal','speed',8]};
export const weights={Light:{speed:6,dodge:4},Medium:{defense:8},Heavy:{defense:18,speed:-7}};
function armorWeight(i){
 if(i.slot!=='Armor')return null;
 if(/Silk|Vest|Jerkin|Hide|Robe/i.test(i.name))return 'Light';
 if(i.base==='bastion'||/Plate|Bastion|Cuirass|Hauberk|Iron/i.test(i.name))return 'Heavy';
 return 'Medium';
}
export function weightText(i){
 const weight=armorWeight(i);
 return weight+' · '+({Light:'+6% attack speed · +4% dodge',Medium:'+8 shield',Heavy:'+18 shield · −7% attack speed'})[weight];
}
export const capacity=t=>[1,2,3,4,4,4][t];
const pool=i=>pools[i.slot].split(' ').concat(i.slot==='Secondary'&&(i.bonus.ignite||i.bonus.venom||i.bonus.blast)?['element']:[]);
export const modText=([k,n])=>'+'+n+mods[k][1];
const encode=(id,list,gem='')=>id+'~'+list.map(x=>x.join('.')).join(',')+'~'+gem;
function draw(i,list,random,old){
 const options=pool(i).filter(k=>!list.some(x=>x[0]===k)&&k!==old);
 const key=options[Math.floor(random()*options.length)], [,,lo,hi]=mods[key];
 return [key,lo+Math.floor(random()*(hi-lo+1))];
}
export function dropped(i,random){
 if(!i.tier||i.tier===5)return i.id;
 const list=[];
 while(list.length<Math.min(3,i.tier))list.push(draw(i,list,random));
 return encode(i.id,list);
}
export function inherit(i,next){
 return i.rolls?encode(next.id,i.rolls,i.gem):next.id;
}
function decode(base,id){
 if(typeof id!=='string'||id.length>160||!id.includes('~'))return;
 const [design,data,gem,...extra]=id.split('~'),i=base[design];
 if(!Object.hasOwn(base,design)||!i?.slot||extra.length||gem===undefined||gem&&!Object.hasOwn(gems,gem)||!data&&!gem)return;
 const rolls=data?data.split(',').map(x=>x.split('.')):[];
 if(rolls.length>capacity(i.tier)||new Set(rolls.map(x=>x[0])).size!==rolls.length)return;
 for(const row of rolls){
   const [k,v]=row;
   if(row.length!==2||!pool(i).includes(k)||!/^\d{1,2}$/.test(v)||+v<mods[k][2]||+v>mods[k][3])return;
   row[1]=+v;
 }
 if(encode(design,rolls,gem)!==id)return;
 const bonus={...i.bonus},lines=rolls.map(modText);
 const add=(k,n)=>bonus[k]=(bonus[k]??0)+n;
 for(const [k,n] of rolls)add(k,n);
 if(gem){const [name,k,n]=gems[gem];add(k,n);lines.push(name+' · '+modText([k,n]));}
 const weight=armorWeight(i);
 if(weight){
   for(const [k,n] of Object.entries(weights[weight]))add(k,n);
   lines.unshift(weightText(i));
 }
 const name=i.name+(rolls.length?' of '+mods[rolls[0][0]][0]:'');
 return {...i,id,weight,design,rolls,gem,bonus,name,description:[i.description,...lines].join(' · ')};
}
export function rolledCatalog(base){
 const cache=new Map();
 function lookup(key){
   if(cache.has(key))return cache.get(key);
   const value=decode(base,key);
   if(value){if(cache.size>=4096)cache.clear();cache.set(key,value);}
   return value;
 }
 return new Proxy(base,{
   get:(obj,key)=>obj[key]??lookup(key),
   getOwnPropertyDescriptor:(obj,key)=>Reflect.getOwnPropertyDescriptor(obj,key)||
     (lookup(key)?{value:lookup(key),configurable:true,enumerable:false}:undefined)
 });
}
export const prices={reforge:[120,4],enchant:[250,8],socket:[180,6]};
export function smith(p,i,mode,choice,random=Math.random){
 if(!i||!p.copies[i.id]||!Object.hasOwn(prices,mode)||p.locked?.includes(i.id))return;
 const [gold,scrap]=prices[mode];
 if(p.gold<gold||p.scrap<scrap)return;
 const list=[...i.rolls??[]];let gem=i.gem;
 if(mode==='enchant'){
   if(list.length>=capacity(i.tier))return;
   list.push(draw(i,list,random));
 }else if(mode==='reforge'){
   if(!Number.isInteger(choice)||!list[choice])return;
   list[choice]=draw(i,list,random,list[choice][0]);
 }else{
   if(!Object.hasOwn(gems,choice)||choice===gem)return;
   gem=choice;
 }
 const id=encode(i.design??i.id,list,gem);
 p.gold-=gold;p.scrap-=scrap;
 if(!--p.copies[i.id]){delete p.copies[i.id];p.owned=p.owned.filter(x=>x!==i.id);}
 if(!p.copies[id])p.owned.push(id);
 if(i.id==="wayfarer-4"&&!p.copies[i.id])delete p.canReturnKarl;
 p.copies[id]=(p.copies[id]??0)+1;
 for(const set of [...Object.values(p.loadouts),p.mercenary?.loadout??{}]){
   const slot=Object.keys(set).find(s=>set[s]===i.id);
   if(slot)set[slot]=id;
 }
 if(p.enhancements[i.base])p.tempered=[...new Set([...(p.tempered??[]).filter(x=>x!==i.id),id])];
 return id;
}
