import {books} from './mastery-books.mjs?v=214';
import {rolledCatalog,dropped,inherit,mods,modText} from './rolls.mjs?v=201';
import {mercenaryConfig,refundMercenaryFavors} from './mercenary.mjs';
import {expandGear,elements} from './equipment.mjs';
import {defaultGambler} from './gambler.mjs?v=201';
import {LOOT_DROP_TABLES} from './src/config/loot-drop-tables.mjs?v=201';
import {equipmentProcs,maxEnhancement,RARITY_MULTIPLIERS,SALVAGE_VALUES,SCRAP_VALUES,tiers} from './src/config/rarity-multipliers.mjs';
import {CORPSE_BLAST_DAMAGE} from './src/config/corpse-skills.mjs';
export {equipmentProcs,maxEnhancement,tiers};
// Camp progression, companions, and potion recipes.
// IDs are permanent save keys. Each class can use the same owned item independently.
export const slots = ['Weapon','Armor','Helm','Ring','Secondary'];
export const companions = {
  husky:{name:'Thteve',portrait:'thteve'},
  beagle:{name:'Hummer',portrait:'beagleFace'},
  demon:{name:'Lord Gary',portrait:'demonFace'},
};
export const ingredients = {
  moonmint:{name:'Moonmint',description:'Earn 1 from every opened chest.'},
  emberroot:{name:'Emberroot',description:'Earn 1 from each boss-floor chest.'},
};
export const POTION_RECIPES = {
  mend:{name:'Mellow Haze',cost:60,ingredients:{moonmint:2,emberroot:1},effect:'Heals 30% max HP. Auto-use at 50% HP or below.'},
  ward:{name:'Amber Ward',cost:75,ingredients:{moonmint:1,emberroot:2},effect:'Adds 25% max HP shield. Auto-use when shield is depleted.'},
  munchie:{name:'Munchie Mix',cost:80,ingredients:{moonmint:2,emberroot:2},effect:'Heals 15% max HP and adds +10% base attack for 5 swings. Auto-use at 65% HP or below.'},
};
export const petGoals=[0,12,36];
export const petSkills={
  husky:{name:'Guard Bark',cooldown:24,effect:n=>'Scatter nearby enemies and gain '+n+' shield.'},
  beagle:{name:'Treasure Howl',cooldown:20,effect:n=>'Scatter nearby enemies and shake loose '+(2*n)+' gold.'},
  demon:{name:'Royal Poop',cooldown:18,effect:n=>'Poison up to 2 enemies per cast. Each takes '+(n+1)+' damage per tick for 3 ticks.'}
};
export function petProgress(saved) {
  const result={};
  for (const id of Object.keys(companions)) {
    const entry=saved?.[id];
    const xp=Number.isSafeInteger(entry?.xp) && entry.xp>=0 ? entry.xp : 0;
    const rank=Number.isInteger(entry?.rank) && entry.rank>0 && xp>=petGoals[entry.rank-1] ? entry.rank : 0;
    result[id]={xp,rank};
  }
  return result;
}
export function trainPet(profile) {
  const pet=profile.training[profile.pet];
  if (!(pet.xp>=petGoals[pet.rank])) return false;
  pet.rank++;
  return true;
}
function earnPetXp(profile,run,cleared) {
  const pet=profile.training?.[run.petSkill?.id ?? profile.pet];
  if (pet) pet.xp+=cleared;
}
const classes = ['knight','amazon','barbarian','necromancer','druid'];
// Branch order is part of the save format. Each class earns its own XP.
export const masteryCosts=[10,25,50];
export const masterSkillCost=10;
export const masteryPaths={
  knight:[['Bulwark','defense',5,'starting shield'],['Sanctuary','prayerShield',1,'shield per Prayer']],
  amazon:[['Split shot','multishot',4,'% multishot chance'],['Wildfire','fire',1,'fire arrow damage']],
  barbarian:[['War cry','shout',1,'Shout attack'],['Echo','swings',2,'swings per Shout']],
  necromancer:[['Bone armor','minionHp',3,'minion HP'],['Soul blade','minionDamage',1,'minion attack']],
  druid:[['Oakheart','bark',2,'shield per Howl'],['Wild magic','attack',1,'attack']]
};
export const advancedSkills={
  knight:{name:'Holy Handgrenade',description:'Throw a grenade at a nearby enemy. 165% ATK blast within 2.5 tiles.'},
  amazon:{name:'Decoy',description:'A stationary copy draws nearby enemies and absorbs up to 3 attacks for 5 seconds.'},
  barbarian:{name:'Whirlwind',description:'Spin along a triangular path for 2.4s, hitting nearby enemies eight times for 80% ATK each instead of normal attacks.'},
  necromancer:{name:'Poison Nova',description:'Expanding wave reaches 6 tiles, passing through enemies and poisoning for 3 ticks of 75% ATK.'},
  druid:{name:'Bear Form',description:'8s of melee claws · +5 ATK · 25% damage reduction'}
};
export function masteryComplete(owner,ranks) {
  return masteryRanks(owner,ranks).every(rank=>rank===masteryCosts.length);
}
// Missing flag indicates a legacy save where maxing both branches unlocked the skill.
export function advancedUnlocked(owner,ranks,masterSkill) {
  return masteryComplete(owner,ranks) && (masterSkill===true || masterSkill===undefined);
}
export function trainMasterSkill(profile,owner) {
  if (!classes.includes(owner)) return false;
  const skill=profile.mastery[owner];
  if(skill.book)return false;
  if (!masteryComplete(owner,skill.ranks) || advancedUnlocked(owner,skill.ranks,skill.masterSkill) || skill.xp<masterSkillCost) return false;
  skill.xp-=masterSkillCost;
  skill.masterSkill=true;
  return true;
}
export function masteryRanks(owner,ranks) {
  return masteryPaths[owner].map((_,i)=>{
    const rank=ranks?.[i];
    return Number.isInteger(rank) && rank>=0 && rank<=masteryCosts.length ? rank : 0;
  });
}
export function masteryGain(floor) {
  return Number.isSafeInteger(floor) ? Math.max(0,floor-10) : 0;
}
export function train(profile,owner,branch) {
  if (!classes.includes(owner) || ![0,1].includes(branch)) return false;
  const skill=profile.mastery[owner];
  if(skill.book)return false;
  const cost=masteryCosts[skill.ranks[branch]];
  if (!cost || skill.xp<cost) return false;
  skill.xp-=cost;
  skill.ranks[branch]++;
  return true;
}
export function classBonuses(owner,loadout,levels,ranks,masterSkill,book) {
  const perks=bonuses(loadout,levels);
  if (owner==='barbarian' && catalog[loadout?.Secondary]?.slot==='Weapon') perks.dual=1;
  if(book && books[owner])return books[owner].specialize(perks,book);
  masteryRanks(owner,ranks).forEach((rank,i)=>{
    const [,key,amount]=masteryPaths[owner][i];
    if(rank)rank+=perks[i?"second":"first"]??0;
    if (rank) perks[key]=(perks[key]??0)+rank*amount;
  });
  if (advancedUnlocked(owner,ranks,masterSkill)) {
    if (owner==='druid') perks.bearForm=1;
    else perks.special=owner;
  }
  else delete perks.master;
  return perks;
}

// Base equipment designs and their generated variants.
export const catalog = rolledCatalog({});
function item(id,slot,name,cost,description,bonus,owner = null) {
  catalog[id] = {id,slot,name,cost,description,bonus,owner};
}

item('iron','Armor','Iron Breastplate',125,'+8 max HP',{health:8});
item('scale','Armor','Scale Mail',95,'+10 starting shield',{defense:10});
item('steel','Helm','Steel Helm',75,'+4 max HP',{health:4});
item('berserker','Helm','Berserker’s Helm',115,'+2 critical damage',{crit:2});
item('precision','Ring','Ring of Precision',90,'+5% accuracy',{accuracy:5});
item('might','Ring','Ring of Might',160,'+1 attack',{attack:1});

for (const [owner,name] of Object.entries({
  knight:'Tempered Sword',amazon:'Yew Longbow',barbarian:'Iron Greataxe',necromancer:'Ash Staff',druid:'Oak Staff',
})) item(owner+'-iron','Weapon',name,100,'+1 attack',{attack:1},owner);

item('oath','Weapon','Oathkeeper',165,'+4 HP per Prayer',{heal:4},'knight');
item('ember','Weapon','Emberstring Bow',145,'+2 arrows per Burn',{arrows:2},'amazon');
item('blood','Weapon','Bloodied Axe',145,'+3 swings per Shout',{swings:3},'barbarian');
item('fang','Weapon','Gravefang Staff',165,'+2 minion damage',{minionDamage:2},'necromancer');
item('vow','Helm','Sentinel’s Visor',160,'Prayer grants 3 shield',{prayerShield:3},'knight');
item('cinder','Helm','Cinder Hood',160,'+2 fire arrow attack',{fire:2},'amazon');
item('war','Helm','War Horns',160,'+2 Shout attack',{shout:2},'barbarian');
item('bone','Helm','Boneweaver’s Crown',140,'+4 minion HP',{minionHp:4},'necromancer');

// Each design pairs a silhouette with its own material and detailing.
function design(id,slot,name,cost,bonus,owner,shape,palette,detail) {
  item(id,slot,name,cost,Object.entries(bonus).map(([k,v])=>describe(k,v)).join(' · '),bonus,owner);
  catalog[id].art = {shape,palette,detail};
}

design('dawn','Weapon','Dawnblade',190,{attack:1,health:4},'knight','oath','sun','guard');
design('thorn','Weapon','Thorn Rapier',175,{speed:12,accuracy:3},'knight','knight-iron','jade','thorn');
design('breach','Weapon','Gatebreaker',205,{piercing:2,crit:3},'knight','knight-iron','ruby','guard');
design('mercy','Weapon','Mercy’s Edge',220,{prayerShield:2,heal:2},'knight','oath','ice','cross');

design('wind','Weapon','Windrunner',195,{speed:15},'amazon','amazon-iron','jade','fletch');
design('gale','Weapon','Storm Recurve',185,{critChance:6,crit:2,multishot:25},'amazon','amazon-iron','violet','barb');
design('ashfall','Weapon','Ashfall',235,{fire:2,arrows:1},'amazon','ember','ruby','fletch');
design('quill','Weapon','Steel Quill',205,{piercing:2,accuracy:4},'amazon','amazon-iron','ice','spike');

design('splitter','Weapon','Skull Splitter',175,{crit:5,accuracy:3},'barbarian','blood','sun','spike');
design('hunger','Weapon','Wolfbite',210,{speed:10,critChance:4},'barbarian','barbarian-iron','ice','fangs');
design('roar','Weapon','Thunderhead',225,{shout:2,swings:1},'barbarian','blood','violet','bolt');
design('cleaver','Weapon','Siege Cleaver',180,{piercing:2,health:4},'barbarian','barbarian-iron','jade','guard');

design('wayfarer','Weapon','Wayfarer’s Edge',215,{attack:1,speed:6},'knight','knight-iron','jade','bolt');

design('marrow','Weapon','Marrow Wand',195,{minionHp:3,minionDamage:1},'necromancer','fang','bone','fangs');
design('hex','Weapon','Hexfire Staff',200,{speed:10,piercing:1},'necromancer','necromancer-iron','ruby','flame');
design('dirge','Weapon','Staff of Dirges',185,{minionSpeed:25},'necromancer','fang','violet','wings');
design('eclipse','Weapon','Eclipse Rod',220,{critChance:8,crit:2},'necromancer','necromancer-iron','ice','moon');

design('bastion','Armor','Bastion Plate',200,{defense:8,health:5},null,'iron','sun','cross');
design('silk','Armor','Spider Silk',165,{speed:8,accuracy:2},null,'scale','violet','web');
design('ranger','Armor','Ranger’s Coat',135,{accuracy:5,health:3},null,'iron','jade','belt');
design('salve','Armor','Herbalist’s Vest',170,{tonic:7.5,health:3},null,'scale','jade','cross');
design('quarry','Armor','Miner’s Apron',145,{chestGold:6,defense:5},null,'iron','copper','belt');
design('duel','Armor','Duelist’s Mail',175,{critChance:5,defense:4},null,'scale','ruby','spike');
design('chapel','Armor','Chapel Guard',185,{heal:2,defense:6},'knight','iron','ice','cross');
design('wildfire','Armor','Wildfire Hide',195,{arrows:2,health:4},'amazon','scale','sun','flame');
design('bear','Armor','Bear Mantle',190,{swings:2,health:6},'barbarian','iron','bone','fangs');
design('shroud','Armor','Grave Shroud',210,{minionHp:4,health:4},'necromancer','scale','night','bone');

design('scout','Helm','Scout’s Hood',115,{accuracy:6},null,'cinder','jade','feather');
design('hawk','Helm','Hawk Mask',150,{critChance:6},null,'vow','copper','wings');
design('relic','Helm','Reliquary Helm',195,{heal:3,tonic:5},'knight','steel','sun','cross');
design('quiver','Helm','Falcon Crest',170,{arrows:2,speed:5},'amazon','steel','ice','feather');
design('tusk','Helm','Tusk Mask',185,{swings:2,accuracy:5},'barbarian','berserker','jade','fangs');
design('lich','Helm','Lich’s Cowl',205,{minionDamage:1,minionSpeed:15},'necromancer','cinder','violet','bone');

design('vigor','Ring','Vigor Band',105,{health:6},null,'might','jade','cross');
design('haste','Ring','Ring of Haste',195,{speed:10},null,'precision','ice','bolt');
design('luck','Ring','Gambler’s Loop',165,{critChance:7},null,'might','violet','dice');
design('brew','Ring','Amber Seal',145,{tonic:7.5},null,'precision','sun','drop');
design('tithe','Ring','Gilded Signet',155,{chestGold:8},null,'might','sun','coin');
design('flint','Ring','Flint Band',135,{piercing:1,crit:2},null,'precision','night','thorn');
design('grace','Ring','Band of Grace',165,{prayerShield:3,health:2},'knight','precision','bone','cross');
design('spark','Ring','Sparkcoil',175,{fire:2,accuracy:2},'amazon','precision','ruby','flame');
design('fury','Ring','Fury Knot',175,{shout:2,crit:2},'barbarian','might','copper','fangs');
design('pact','Ring','Pact Seal',180,{minionSpeed:20,minionHp:2},'necromancer','might','night','bone');

design('grovestaff','Weapon','Verdant Staff',180,{bark:2,accuracy:3},'druid','druid-iron','jade','thorn');
design('rootcaller','Weapon','Rootcaller',200,{attack:1,piercing:1,bark:1},'druid','druid-iron','bone','thorn');
design('sunbranch','Weapon','Sunbranch',215,{speed:12,tonic:5},'druid','druid-iron','sun','cross');
design('wildwood','Weapon','Wildwood',230,{bark:3,health:4},'druid','druid-iron','copper','thorn');
design('leafmail','Armor','Living Leafmail',190,{bark:3,health:5},'druid','scale','jade','thorn');
design('oakguard','Armor','Oakguard Vest',200,{defense:8,health:4},'druid','iron','copper','guard');
design('antlers','Helm','Pelt of the Stag',185,{bark:2,defense:4},'druid','war','jade','thorn');
design('mosshood','Helm','Mossweaver Hood',180,{speed:6,health:4},'druid','cinder','jade','thorn');
design('groveband','Ring','Groveheart Band',180,{bark:3,tonic:5},'druid','precision','jade','thorn');
design('amberroot','Ring','Amberroot Seal',195,{attack:1,health:4},'druid','might','sun','cross');

expandGear((...args)=>{
  design(...args);
  const item=catalog[args[0]];
  if (item.slot!=='Secondary' && item.art.shape!=='hatchet') item.art.pattern=Number(item.id.split('-').at(-1));
});

const traits = {
  Secondary:['reserve','Start with 6 extra shield'],
  Weapon:['siphon','Heal 2 HP every 5 kills'],
  Armor:['ward','Gain 3 shield on descent'],
  Helm:['aegis','Successful skills grant 2 shield'],
  Ring:['fortune','Double gold from chests'],
};
const originals = Object.values(catalog);
const increment = {tonic:2.5,health:3,defense:4,accuracy:2,minionHp:2,speed:3,minionSpeed:5,critChance:2,chestGold:3};
function describe(key,value) {
  if(Object.hasOwn(mods,key))return modText([key,value]);
  const unique={venom:'Poison · 2 damage per second for 3 ticks',
    freeze:'Freeze · stop non-boss enemies for 0.6s, once every 3s per target',
    ignite:'Fire · 3 extra damage on hit',blast:`Corpse Explosion · marked enemies explode on death for ${CORPSE_BLAST_DAMAGE} nearby damage; chains`};
  if (unique[key]) return unique[key];
  if(key==='weaponSurge')return value+'% on weapon hit: +15% base ATK for 3s';
  if(key==='dodgeWard')return value+'% on dodge: gain 8% max HP as shield';
  if(key==='dodgeMend')return value+'% on dodge: restore 5% max HP';
  const effects = {speed:'% attack speed',minionSpeed:'% minion attack speed',
    critChance:'% crit chance',multishot:'% Multishot chance',tonic:'% max HP per tonic',chestGold:'gold per chest',piercing:'armor penetration',health:'max HP',defense:'starting shield',accuracy:'% accuracy',crit:'critical damage',
    heal:'HP per Prayer',arrows:'arrows per Burn',swings:'swings per Shout',minionDamage:'minion damage',
    prayerShield:'shield per Prayer',bark:'shield per Howl',fire:'fire arrow attack',shout:'Shout attack',minionHp:'minion HP',attack:'attack'};
  return '+'+value+(effects[key].startsWith('%')?'':' ')+effects[key];
}

// Each design keeps its temper across rarity upgrades and shared loadouts.
// Enhancement stats and passive bonuses.
export function enhancementLevel(item,levels) {
  const level=levels?.[item?.base];
  return Number.isInteger(level) && level>0 && level<=maxEnhancement ? level : 0;
}
function enhancementStats(item,level,slot) {
  // Rarity controls how much each + level contributes. Keep the actual level
  // on the design, so forging immediately unlocks the higher return.
  if (!level) return {};
  const factor=RARITY_MULTIPLIERS.enhancement[item.tier];
  const raw=temperStats(item,level);
  for(const key of Object.keys(raw)){
    const value=raw[key]*factor;
    raw[key]=['speed','accuracy','critChance','attack'].includes(key)
      ? Math.round(value*100)/100 : Math.round(value);
  }
  // A defensive temper always gives at least one whole point per level.
  if(item.slot==='Secondary')raw.health=level;
  if(item.slot==='Armor')raw.health=Math.max(raw.health,level+1);
  if(item.slot==='Helm')raw.defense=Math.max(raw.defense,level+1);
  if(slot==='Secondary' && item.slot==='Weapon'){
    for(const key in raw) raw[key]/=2;
  }
  return raw;
}
function temperStats(item,level){
  const milestones=Number(level>=3)+Number(level>=6)+Number(level>=10);
  switch (item.slot) {
    case 'Secondary': return {health:level,crit:milestones};
    case 'Weapon': return {
      speed:level*2,attack:milestones,
      ...(item.owner==='barbarian' ? {accuracy:level} : {}),
      ...(item.owner==='necromancer' ? {minionDamage:milestones, minionHp:milestones*3} : {}),
      ...(item.owner==='druid' ? {bark:milestones} : {})
    };
    case 'Armor': return {health:level*2,defense:milestones*3};
    case 'Helm': return {defense:level*2,health:milestones*3};
    case 'Ring': return {critChance:level,crit:milestones*2};
  }
}
function statText(stats) {
  return Object.entries(stats).filter(([,n])=>n).map(([key,n])=>describe(key,n)).join(' · ');
}
export function gearDetails(item,levels,slot) {
  const level=enhancementLevel(item,levels);
  if (!level) return item;
  return {...item,name:item.name+' +'+level,description:item.description+' · '+statText(enhancementStats(item,level,slot))};
}
export function enhancementOffer(profile,id) {
  const item=catalog[id];
  if (!item || !profile.copies[id]) return null;
  const level=enhancementLevel(item,profile.enhancements);
  if (level===maxEnhancement) return null;
  const gold=60+level*25, scrap=1+Math.floor(level/2);
  const before=enhancementStats(item,level);
  function gain(target,from) {
    const result=enhancementStats(item,target);
    for (const key in result) result[key]=Math.round((result[key]-(from[key]??0))*1000)/1000;
    return statText(result);
  }
  const milestone=[3,6,10].find(n=>n>level);
  return {level:level+1,gold,scrap,ready:profile.gold>=gold && profile.scrap>=scrap,
    gain:gain(level+1,before),milestone,preview:gain(milestone,enhancementStats(item,milestone-1))};
}
export function enhance(profile,id) {
  const offer=enhancementOffer(profile,id);
  if (!offer?.ready) return false;
  profile.gold-=offer.gold;
  profile.scrap-=offer.scrap;
  profile.enhancements[catalog[id].base]=offer.level;
  if(catalog[id].rolls&&!profile.tempered.includes(id))profile.tempered.push(id);
  return true;
}

// Combine permanent gear stats without including workshop upgrades or temporary tactics.
export function bonusSources(loadout,key,levels) {
  return Object.values(loadout).filter(id=>{
    const item=catalog[id];
    return item && (item.bonus[key] || enhancementStats(item,enhancementLevel(item,levels))[key]);
  });
}
export function passiveBonuses(loadout,levels) {
  const totals = bonuses(loadout,levels);
  const stats = ['attack','speed','health','defense','accuracy','critChance','crit','piercing','multishot',
    'minionSpeed','minionDamage','minionHp','dodgeWard','dodgeMend',...Object.keys(mods).filter(k=>!['speed','critChance','crit','health','defense','piercing','first','second','master'].includes(k))];
  return [...stats.filter(key=>totals[key]).map(key=>({
    text:describe(key,Math.abs(totals[key])).replace(/^\+/,totals[key]<0?"−":"+"),
    sources:bonusSources(loadout,key,levels).map(id=>gearDetails(catalog[id],levels).name)
  })),...Object.entries(loadout??{}).filter(([,id])=>catalog[id]?.bonus.weaponSurge).map(([slot,id])=>({
    text:describe('weaponSurge',catalog[id].bonus.weaponSurge)+' · '+(slot==='Secondary'?'Off-hand':'Weapon'),
    sources:[gearDetails(catalog[id],levels,slot).name]
  }))];
}

// Base IDs stay unchanged so existing purchases, saves and loadouts remain valid.
for (const base of originals) {
  base.tier = 0;
  base.base = base.id;
  const key = Object.keys(base.bonus)[0];
  for (let tier=1;tier<=4;tier++) {
    const id = base.id+'-'+tier;
    const bonus = {...base.bonus};
    bonus[key] += increment[key] ?? 1;
    if (bonus.multishot) bonus.multishot += 5*tier;
    if (tier >= 2) {
      if (bonus.health && !bonus.defense) bonus.defense = 5;
      else bonus.health = (bonus.health ?? 0)+4;
    }
    if (tier >= 3) {
      if (base.slot==='Weapon') bonus.attack = (bonus.attack ?? 0)+1;
      if (base.slot==='Armor') bonus.health = (bonus.health ?? 0)+5;
      if (bonus.crit && !bonus.accuracy) bonus.accuracy = 3;
      else bonus.crit = (bonus.crit ?? 0)+2;
    }
    const lines = Object.entries(bonus).map(([k,v])=>describe(k,v));
    if (base.id === 'pact') {
      bonus.bossPact = 1;
      lines.push('Raise or fully heal your minion on entering a boss floor');
    }
    if (tier === 4) {
      const [trait,effect] = traits[base.slot];
      bonus[trait] = 1;
      lines.push(effect);
    }
    catalog[id] = {...base,id,tier,bonus,cost:Math.round(base.cost*RARITY_MULTIPLIERS.itemCost[tier]/5)*5,description:lines.join(' · ')};
  }
}

// Each ascension inherits the Legendary trait and its design's enhancement.
const supers=[];
function ascend(base,name,extra) {
  const source=catalog[base+'-4'];
  const id=base+'-5', bonus={...source.bonus};
  for (const [key,n] of Object.entries(extra)) bonus[key]=(bonus[key]??0)+n;
  const effects={...Object.fromEntries(Object.values(traits)),bossPact:'Raise or fully heal your minion on entering a boss floor'};
  const description=Object.entries(bonus).map(([key,n])=>effects[key]??describe(key,n)).join(' · ');
  catalog[id]={...source,id,name,bonus,description,tier:5,cost:100000,art:{...source.art,palette:'night'}};
  supers.push(id);
}
ascend('dawn','Sunfall',{attack:5,defense:16,prayerShield:6});
ascend('gale','Eye of the Storm',{multishot:30,speed:18,attack:3});
ascend('hunger','Fenrir’s Maw',{attack:4,crit:8,swings:3});
ascend('hex','Soulfire',{minionDamage:4,minionHp:18,attack:3});
ascend('shield-rime','Winterhold',{defense:25,health:18});
ascend('quiver-venom','Hydra’s Fang',{attack:3,critChance:12,multishot:15});
ascend('tome-freeze','Book of Endless Winter',{speed:20,minionSpeed:40,minionDamage:2});
ascend('roar','Worldbreaker',{shout:5,attack:4,piercing:3});
ascend('bastion','Last Citadel',{health:30,defense:20});
ascend('hawk','Starwatch',{accuracy:12,critChance:10,crit:6});
ascend('haste','Hourglass of Eternity',{speed:25,attack:3});
ascend('vigor','Heart of the Hollow',{health:28,tonic:10});

// No lower-tier design or forge path exists for K.A.R.L.
design('karl-5','Weapon','K.A.R.L.',0,{attack:11,speed:30,health:22,defense:11,accuracy:15,critChance:15,crit:10,piercing:5},null,'karl','night','bolt');
const karl=catalog['karl-5'];
Object.assign(karl,{base:'karl',tier:5});
karl.bonus.siphon=1;
karl.description+=' · '+traits.Weapon[1];
supers.push(karl.id);

// Nathan's unique Epic prizes are not included in dungeon/stock pools.
for(const [id,slot,name,bonus,shape,palette,detail] of [
  ['loaded-dice','Ring','Loaded Dice',{critChance:10,crit:3},'might','violet','dice'],
  ['fortunes-favor','Ring','Fortune’s Favor',{accuracy:7,chestGold:8},'precision','jade','coin'],
  ['lucky-coin','Ring','Lucky Coin',{chestGold:14},'might','sun','coin'],
  ['high-roller','Armor','High Roller’s Vest',{health:14,defense:8},'scale','copper','guard']
]){
  design(id+'-3',slot,name,400,bonus,null,shape,palette,detail);
  Object.assign(catalog[id+'-3'],{base:id,tier:3,gamblerExclusive:true});
}
// Slot-specific affixes are deterministic by rarity, including existing owned designs.
for(const gear of Object.values(catalog)){
  const effect=equipmentProcs[gear.slot];
  if(!effect)continue;
  const value=effect.chance[gear.tier];
  gear.bonus[effect.key]=value;
  gear.description+=' · '+describe(effect.key,value);
}

// Dungeon drops, owned copies, and salvage.
const dropPools=slots.map(slot=>originals.filter(i=>i.slot===slot));
function dropTier(roll,table) {
  for (const entry of table) if (entry.below===undefined || roll<entry.below) return entry.tier;
  return 0;
}
export function rollDrop(run,source,random) {
  const boss = source === 'boss';
  if (!boss && source!=='champion' && random() >= LOOT_DROP_TABLES.sourceChance[source === 'chest' ? 'chest' : 'other']*(1+(run.perks?.luck??0)/100)) return;
  const roll = random();
  const tier = dropTier(roll,LOOT_DROP_TABLES.tiers[source==='champion'?'champion':boss?'boss':'regular']);
  // Equal slot odds keep the larger weapon pool from drowning out off-hands.
  const selection=random();
  const pick=selection*slots.length;
  const pool=dropPools[Math.floor(pick)];
  const base=pool[Math.floor((pick%1)*pool.length)];
  const superDrop=LOOT_DROP_TABLES.superLegendary;
  const design = boss && roll<(run.floor>superDrop.floor?superDrop.deep:superDrop.regular) ? supers[Math.floor(selection*supers.length)]
    : tier ? base.id+'-'+tier : base.id;
  // Separate deterministic stream: affixes don't move combat or drop rolls.
  let state=(run.seed^Math.imul(run.floor,2654435761)^Math.imul((run.drops?.length??0)+1,2246822519)^Math.floor(selection*4294967296))>>>0;
  const id=dropped(catalog[design],()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296));
  (run.drops ??= []).push(id);
  run.dropNotice = {id,time:4};
}

// Claim on returning to camp. The saved cursor prevents repeat awards after reload.
export function collectDrops(profile,run) {
  if (!run.drops?.length) return;
  for (const id of run.drops.slice(run.claimed ?? 0)) {
    if (!Object.hasOwn(catalog,id)) continue;
    if (!profile.owned.includes(id)) profile.owned.push(id);
    profile.copies[id] = (profile.copies[id] ?? 0)+1;
  }
  run.claimed = run.drops.length;
}

export const salvageValue = item => SALVAGE_VALUES[item.tier];
export const scrapValue = item => SCRAP_VALUES[item.tier];
// Shared gear can serve multiple classes. Two occupied hands need two copies.
function protectedCopies(profile,id) {
  if(profile.locked?.includes(id))return profile.copies[id];
  const enhanced=catalog[id].rolls?profile.tempered?.includes(id):!!enhancementLevel(catalog[id],profile.enhancements);
  return Math.max(Number(!!enhanced),
    ...Object.values(profile.loadouts).map(set=>Object.values(set).filter(value=>value===id).length),Object.values(profile.mercenary?.loadout??{}).filter(value=>value===id).length);
}
export function canSalvage(profile,id) {
  return Object.hasOwn(catalog,id) && profile.copies[id]>protectedCopies(profile,id);
}
export function returnKarl(profile) {
  const id='wayfarer-4';
  if (!profile.canReturnKarl || !canSalvage(profile,id)) return false;
  removeCopy(profile,id);
  delete profile.canReturnKarl;
  return true;
}
function removeCopy(profile,id) {
  if (--profile.copies[id]===0) {
    delete profile.copies[id];
    profile.tempered=profile.tempered.filter(x=>x!==id);
    profile.owned=profile.owned.filter(key=>key!==id);
    if (id==='wayfarer-4') delete profile.canReturnKarl;
  }
}
export function salvage(profile,id,allowLast=false) {
  if (!canSalvage(profile,id) || (profile.copies[id]===1 && !allowLast)) return false;
  removeCopy(profile,id);
  profile.gold += salvageValue(catalog[id]);
  profile.scrap += scrapValue(catalog[id]);
  return true;
}


function matchesSlot(item,slot) {
  if (slot==='Arm') return item.slot==='Armor' || item.slot==='Helm';
  return !slot || item.slot===slot;
}

// One preview drives manual bulk salvage and automatic salvage, so gold,
// scrap and protected-copy counts cannot diverge from the confirmation.
export function salvagePreview(profile,maxTier=0,slot=null,projectId=null) {
  const items=[];
  let count=0, gold=0, scrap=0;
  if (!Number.isInteger(maxTier) || maxTier<0 || maxTier>3) return {items,count,gold,scrap};
  for (const id of profile.owned) {
    const item=catalog[id];
    if (item.tier>maxTier || !matchesSlot(item,slot)) continue;
    const quantity=profile.copies[id]-Math.max(protectedCopies(profile,id),Number(id===projectId));
    if (quantity<1) continue;
    items.push({id,quantity});
    count+=quantity;
    gold+=quantity*salvageValue(item);
    scrap+=quantity*scrapValue(item);
  }
  return {items,count,gold,scrap};
}

function executeSalvage(profile,sale) {
  for (const {id,quantity} of sale.items) {
    profile.copies[id]-=quantity;
    if (!profile.copies[id]) delete profile.copies[id];
  }
  profile.owned=profile.owned.filter(id=>profile.copies[id]);
  profile.gold+=sale.gold;
  profile.scrap+=sale.scrap;
}

export function commonSalvage(profile,slot=null) {
  const {items,count,gold}=salvagePreview(profile,0,slot);
  return {items,count,gold};
}

export function salvageCommons(profile,slot=null) {
  const sale=salvagePreview(profile,0,slot);
  executeSalvage(profile,sale);
  const {items,count,gold}=sale;
  return {items,count,gold};
}

// Legendary and Super Legendary items are never eligible for bulk salvage.
export function salvageThroughTier(profile,maxTier=0,slot=null,projectId=null) {
  const sale=salvagePreview(profile,maxTier,slot,projectId);
  executeSalvage(profile,sale);
  const {count,gold,scrap}=sale;
  return {count,gold,scrap};
}

export function inventoryItems(profile,slot=null) {
  const direction=profile.commonsFirst ? 1 : -1;
  return profile.owned.map(id=>catalog[id]).filter(item=>matchesSlot(item,slot))
    .sort((a,b)=>direction*(a.tier-b.tier) || a.name.localeCompare(b.name));
}

export function choices(owner,slot) {
  return originals.filter(i=>fitsSlot(owner,i,slot));
}

// Forge progression, shop rotation, and run rewards.
// XP is shared across classes. Only cleared floors count, so restarting
// in the entrance cannot advance the forge.
const ranks = [
  {xp:0,   low:0, high:1, epic:.05, next:'Uncommon forging'},
  {xp:10,  low:1, high:1, epic:.08, next:'Rare in every slot'},
  {xp:30,  low:1, high:2, epic:.12, next:'Epic forging'},
  {xp:65,  low:2, high:2, epic:.30, next:'Epic in every slot'},
  {xp:120, low:2, high:3, epic:.50},
];
export function forgeRank(profile) {
  const index = ranks.findLastIndex(r=>profile.forgeXp>=r.xp);
  return {...ranks[index],level:index+1,goal:ranks[index+1]?.xp};
}

// Forge one owned copy into the next missing rarity.
export function forgeOffer(profile,id) {
  const item=catalog[id];
  if (!item || !profile.owned.includes(id)) return null;
  if(profile.locked?.includes(id))return null;
  const target=tier=>{
    const base=catalog[item.base+'-'+tier];
    return base&&catalog[inherit(item,base)];
  };
  if (item.tier===4) {
    const next=target(5);
    if (next && !profile.copies[next.id]) return {next,level:5,scrap:2500,requiredEnhancement:maxEnhancement};
  }
  for (let tier=item.tier+1;tier<=3;tier++) {
    const next=target(tier);
    if (next&&!profile.owned.includes(next.id)) return {next,level:tier+1};
  }
  return null;
}

export function canForge(profile,offer) {
  return !!offer && forgeRank(profile).level>=offer.level && profile.gold>=offer.next.cost &&
    profile.scrap>=(offer.scrap??0) && enhancementLevel(offer.next,profile.enhancements)>=(offer.requiredEnhancement??0);
}
export function forge(profile,owner,id) {
  const offer=forgeOffer(profile,id);
  if (!canForge(profile,offer) || !classes.includes(owner)) return false;
  const {next}=offer;
  if ((next.owner && next.owner!==owner) || profile.gold<next.cost) return false;
  if (!profile.copies[id]) return false;
  profile.gold-=next.cost;
  profile.scrap-=offer.scrap??0;
  if(next.rolls&&profile.enhancements[catalog[id].base])profile.tempered.push(next.id);
  removeCopy(profile,id);
  profile.owned.push(next.id);
  profile.copies[next.id]=1;
  // Shared loadouts follow the upgraded item. Leave unrelated slots alone.
  for (const set of Object.values(profile.loadouts)) {
    const slot=slots.find(key=>set[key]===id);
    if (slot) set[slot]=next.id;
  }
  for(const [slot,equipped] of Object.entries(profile.mercenary?.loadout??{})){
    if(equipped!==id)continue;
    if(next.tier<=3)profile.mercenary.loadout[slot]=next.id;
    else if(!profile.copies[id])delete profile.mercenary.loadout[slot];
  }
  return true;
}

function variant(profile,base,tier,minimum) {
  const ids=[];
  for (let n=tier;n<=3;n++) ids.push(n ? base+'-'+n : base);
  for (let n=tier-1;n>=minimum;n--) ids.push(n ? base+'-'+n : base);
  return ids.find(id=>!profile.owned.includes(id)) ?? ids[0];
}

// One stock list per visit. Shared offers are identical for all five classes.
function restock(profile,random) {
  const rank = forgeRank(profile);
  const old = new Set((profile.stock ?? []).map(id=>catalog[id]?.base));
  const stock = [];
  function offer(slot,owner,basic = false) {
    const first=slot==='Secondary' && !basic ? catalog[stock.at(-1)] : null;
    const element=first && elements.find(key=>first.bonus[key]);
    const available = originals.filter(i=>i.slot===slot && i.owner===owner && !old.has(i.id)
      && !(element && i.bonus[element])
      && !stock.some(id=>catalog[id].base===i.id));
    const base = available[Math.floor(random()*available.length)];
    const roll = random();
    const minimum = basic ? rank.low : rank.high;
    const tier = basic ? minimum : Math.max(minimum,roll < rank.epic ? 3 : roll < .28 ? 2 : 1);
    stock.push(variant(profile,base.id,tier,minimum));
  }
  for (const owner of classes) {
    offer('Weapon',owner,true);
    offer('Weapon',owner);
    const offhand=owner==='barbarian'?'Weapon':'Secondary';
    offer(offhand,owner,true);
    offer(offhand,owner);
  }
  for (const slot of ['Armor','Helm','Ring']) {
    offer(slot,null,true);
    // Each class has two signature helms and one signature chest and ring.
    if (slot==='Helm' || (profile.rotation%2===0)===(slot==='Armor')) {
      for (const owner of classes) offer(slot,owner);
    } else offer(slot,null);
  }
  profile.stock = stock;
}

// Checkpoints use absolute dungeon floors. Rewards only cover floors played.
export function runXp(run,through=Math.max(run.floor-1,run.checkpoint?.floor ?? 0)) {
  const start=run.startFloor ?? 1;
  return {cleared:Math.max(0,through-start+1),
    mastery:Math.max(0,masteryGain(through+1)-masteryGain(start))};
}

export function finishRun(profile,run,random = Math.random,safeExit=false) {
  if (run.shopRefreshed || run.forfeitSettled) return;
  bankIngredients(profile,run);
  returnUnusedPotions(profile,run);
  refundMercenaryFavors(profile,run);
  collectDrops(profile,run);
  const {cleared,mastery}=runXp(run);
  profile.forgeXp += cleared;
  earnPetXp(profile,run,cleared);
  if ((run.phase==='lost' || safeExit) && classes.includes(run.classId)) {
    run.masteryEarned=mastery;
    profile.mastery[run.classId].xp+=run.masteryEarned;
  }
  profile.rotation++;
  restock(profile,random);
  run.shopRefreshed = true;
}

// Only rewards earned after the most recent boss checkpoint are forfeited.
export function forfeitSummary(run) {
  const checkpoint=run.checkpoint ?? {floor:0,gold:0,drops:0};
  const secured=runXp(run,checkpoint.floor);
  const total=runXp(run);
  return {
    checkpoint,
    gold:Math.max(0,run.gold-checkpoint.gold),
    drops:Math.max(0,(run.drops?.length ?? 0)-checkpoint.drops),
    ingredients:Object.fromEntries(Object.keys(ingredients).map(id=>[id,Math.max(0,(run.ingredients?.earned?.[id]??0)-(checkpoint.ingredients?.[id]??0))])),
    potions:Object.fromEntries(Object.keys(POTION_RECIPES).map(id=>[id,Math.min(run.potionInventory?.[id]??0,run.unsecuredPotions?.[id]??0)])),
    forgeXp:total.cleared-secured.cleared,
    masteryXp:total.mastery-secured.mastery,
  };
}
export function forfeitRun(profile,run) {
  if (run.forfeitSettled || run.shopRefreshed) return null;
  const {checkpoint,gold,ingredients:lostIngredients}=forfeitSummary(run);
  bank(profile,run);
  bankIngredients(profile,run);
  for (const [id,count] of Object.entries(lostIngredients)) {
    if (profile.ingredients) profile.ingredients[id]=Math.max(0,(profile.ingredients[id]??0)-count);
  }
  returnUnusedPotions(profile,run,true);
  refundMercenaryFavors(profile,run);
  profile.gold=Math.max(0,profile.gold-gold);
  const drops=(run.drops ?? []).slice(0,checkpoint.drops);
  if (checkpoint.floor) {
    collectDrops(profile,{...run,drops});
    const {cleared,mastery}=runXp(run,checkpoint.floor);
    profile.forgeXp+=cleared;
    earnPetXp(profile,run,cleared);
    if (classes.includes(run.classId)) profile.mastery[run.classId].xp+=mastery;
  }
  run.forfeitSettled=true;
  return {checkpoint,drops};
}

export function shopOffers(profile,owner) {
  return slots.flatMap(slot=>profile.stock.map(id=>catalog[id])
    .filter(item=>item.slot===slot && (!item.owner || item.owner===owner)));
}

export function fitsSlot(owner,item,slot) {
  return !!item && (item.slot==='Weapon' ? (item.base==='karl' || item.owner===owner) : (!item.owner || item.owner===owner)) &&
    (item.slot===slot || (owner==='barbarian' && slot==='Secondary' && item.slot==='Weapon'));
}

// Legacy lower-tier K.A.R.L. becomes Wayfarer's Edge; owned copies stay intact.
const replaceLegacy=id=>typeof id==='string' ? id.replace(/^karl(?=$|-[1-4]$)/,'wayfarer') : id;
function migrateLegacyGear(data) {
  if (!data) return data;
  const owned=Array.isArray(data.owned)?data.owned:[];
  const sets=data.loadouts ? Object.values(data.loadouts) : [data.loadout];
  const ids=[...owned,...sets.flatMap(set=>Object.values(set??{})),...(Array.isArray(data.drops)?data.drops:[]),data.dropNotice?.id];
  if (!ids.some(id=>replaceLegacy(id)!==id)) return data;
  const result=structuredClone(data);
  if (owned.length) {
    result.owned=[...new Set(owned.map(replaceLegacy))];
    result.copies??={};
    for (const id of new Set(owned)) {
      const next=replaceLegacy(id);
      if (next===id) continue;
      result.copies[next]=(result.copies[next]??0)+(result.copies[id]??1);
      delete result.copies[id];
    }
  }
  for (const set of result.loadouts ? Object.values(result.loadouts) : [result.loadout]) {
    for (const [key,id] of Object.entries(set??{})) set[key]=replaceLegacy(id);
  }
  if (result.drops) result.drops=result.drops.map(replaceLegacy);
  if (result.dropNotice) result.dropNotice.id=replaceLegacy(result.dropNotice.id);
  if (result.enhancements?.karl && [...owned,...Object.values(data.loadout??{})].some(id=>replaceLegacy(id)!==id)) {
    result.enhancements.wayfarer=Math.max(result.enhancements.wayfarer??0,result.enhancements.karl);
    if (!ids.includes('karl-5')) delete result.enhancements.karl;
  }
  return result;
}

// Earlier builds allowed Wayfarer's Edge in every class. K.A.R.L. remains universal.
// Remove incompatible equipped legacy weapons, not owned copies or enhancements.
export function migrateGear(input) {
  const data=migrateLegacyGear(input);
  if(!data)return data;
  const incompatible=(owner,id)=>owner!=='knight' && catalog[id]?.base==='wayfarer';
  const sets=data.loadouts ? Object.entries(data.loadouts) : [[data.classId,data.loadout]];
  if(!sets.some(([owner,set])=>owner&&Object.values(set??{}).some(id=>incompatible(owner,id))))return data;
  const result=structuredClone(data);
  if(result.loadouts){
    for(const [owner,set] of Object.entries(result.loadouts))
      for(const [slot,id] of Object.entries(set??{}))if(incompatible(owner,id))delete set[slot];
  } else if(result.loadout && classes.includes(result.classId)){
    const before=bonuses(result.loadout,result.enhancements);
    for(const [slot,id] of Object.entries(result.loadout))if(incompatible(result.classId,id))delete result.loadout[slot];
    const after=bonuses(result.loadout,result.enhancements);
    const removed=key=>(before[key]??0)-(after[key]??0);
    if(Number.isFinite(result.power))result.power=Math.max(1,result.power-removed('attack'));
    if(Number.isFinite(result.maxHp)){
      result.maxHp=Math.max(1,result.maxHp-removed('health'));
      result.hp=Math.min(result.hp,result.maxHp);
    }
    if(Number.isFinite(result.defense))result.defense=Math.max(0,result.defense-removed('defense'));
    if(Number.isFinite(result.shieldCapacity))result.shieldCapacity=Math.max(result.defense??0,result.shieldCapacity-removed('defense'));
    if(Number.isFinite(result.baseAccuracy)){
      const defaultAccuracy={knight:75,amazon:88,barbarian:65,necromancer:82,druid:82}[result.classId];
      result.baseAccuracy=Math.min(100,defaultAccuracy+(after.accuracy??0));
    }
    if(result.hero?.followUp && !result.loadout.Secondary)delete result.hero.followUp;
    if(!after.weaponSurge)delete result.weaponSurgeTime;
  }
  return result;
}

// Save normalization and camp purchases.
export function readProfile(saved,random = Math.random,best = 0) {
  saved=migrateGear(saved);
  const owned = [...new Set((Array.isArray(saved?.owned) ? saved.owned : [])
    .filter(id => typeof id === 'string' && Object.hasOwn(catalog,id)))];
  const loadouts = {};
  for (const owner of classes) {
    loadouts[owner] = {};
    for (const slot of slots) {
      const id = saved?.loadouts?.[owner]?.[slot];
      if (owned.includes(id) && fitsSlot(owner,catalog[id],slot) &&
        (slot!=='Secondary' || id!==loadouts[owner].Weapon || (Number.isSafeInteger(saved.copies?.[id]) && saved.copies[id]>=2))) loadouts[owner][slot] = id;
    }
  }
  const copies = {};
  for (const id of owned) {
    const count = saved?.copies?.[id];
    copies[id] = Number.isSafeInteger(count) && count > 0 ? count : 1;
  }
  const lastClass = classes.includes(saved?.lastClass) ? saved.lastClass : null;
  const rotation = Number.isSafeInteger(saved?.rotation) && saved.rotation >= 0 ? saved.rotation : 0;
  const pet = typeof saved?.pet==='string' && Object.hasOwn(companions,saved.pet) ? saved.pet : 'husky';
  // Existing players get a one-time head start based on their saved record.
  const legacy = !Number.isSafeInteger(saved?.forgeXp) || saved.forgeXp<0;
  const forgeXp = legacy ? (best>=12 ? 65 : best>=7 ? 30 : best>=5 ? 10 : 0) : saved.forgeXp;
  const scrap=Number.isSafeInteger(saved?.scrap) && saved.scrap>=0 ? saved.scrap : 0;
  const enhancements={};
  for (const id of owned) {
    const level=enhancementLevel(catalog[id],saved?.enhancements);
    if (level) enhancements[catalog[id].base]=level;
  }
  const mastery={};
  for (const owner of classes) {
    const {xp,ranks,masterSkill}=saved?.mastery?.[owner]??{};
    mastery[owner]={xp:Number.isSafeInteger(xp) && xp>=0 ? xp : 0,ranks:masteryRanks(owner,ranks),masterSkill:advancedUnlocked(owner,ranks,masterSkill)};
  }
  for(const [owner,tree] of Object.entries(books)){
    const skill=mastery[owner],book=saved?.mastery?.[owner]?.book;
    if(!book) continue;
    skill.book=tree.cleanBook(book,skill.xp);
    skill.ranks=[0,0];skill.masterSkill=false;
  }
  const gambler=defaultGambler(saved);
  const profile = {version:3,training:petProgress(saved?.training),mastery,forgeXp,scrap,enhancements,pet,commonsFirst:saved?.commonsFirst===true,rotation,lastClass,copies,gold:Number.isSafeInteger(saved?.gold) && saved.gold >= 0 ? saved.gold : 0,owned,loadouts,gambler};
  for(const key of ["locked","tempered"]) profile[key]=[...new Set(Array.isArray(saved?.[key])?saved[key]:[])].filter(id=>copies[id]>0&&Object.hasOwn(copies,id));
  profile.mercenary=mercenaryConfig(saved?.mercenary,catalog,owned,copies);
  // The old claim flag was also set for legitimate owners. Never delete on load.
  if (copies['wayfarer-4'] && (saved?.karlLegendaryGiftClaimed===true || saved?.canReturnKarl===true)) {
    profile.canReturnKarl=true;
  }
  const stock = saved?.stock;
  const oldStock=stock?.length===20;
  const legacyClassStock=oldStock||stock?.length===28;
  const stockClasses=legacyClassStock?classes.filter(id=>id!=='druid'):classes;
  if (Array.isArray(stock) && (legacyClassStock || stock.length===34) && stock.every(id=>typeof id==='string' && Object.hasOwn(catalog,id) && catalog[id].tier<4)
    && new Set(stock.map(id=>catalog[id].base)).size===stock.length
    && stockClasses.every(owner=>slots.every(slot=>stock.filter(id=> {
      const item = catalog[id];
      return item.slot===slot && (!item.owner || item.owner===owner);
    }).length===(slot==='Secondary' && (oldStock || owner==='barbarian') ? 0 : !oldStock && owner==='barbarian' && slot==='Weapon' ? 4 : 2)))) {
    profile.stock = [...stock];
    if (legacy && forgeXp) {
      // Preserve the designs of the current rotation while raising its tiers.
      const rank=forgeRank(profile);
      const first=new Set();
      profile.stock=stock.map(id=>{
        const {slot,owner,base,tier}=catalog[id];
        const group=slot==='Weapon' || slot==='Secondary' ? slot+owner : slot;
        const minimum=first.has(group) ? rank.high : rank.low;
        first.add(group);
        return tier>=minimum ? id : variant(profile,base,minimum,minimum);
      });
    }
    if (oldStock) {
      const rank=forgeRank(profile);
      for (const owner of stockClasses) {
        const pool=choices(owner,'Secondary').filter(i=>i.owner===owner && !profile.stock.some(id=>catalog[id].base===i.id));
        for (const [i,tier] of [rank.low,rank.high].entries()) {
          profile.stock.push(variant(profile,pool[(rotation*2+i*3)%pool.length].id,tier,tier));
        }
      }
    }
    if (legacyClassStock) {
      const rank=forgeRank(profile);
      for (const slot of slots) {
        const needed=slot==='Weapon'||slot==='Secondary'?2:2-profile.stock.filter(id=>catalog[id].slot===slot && !catalog[id].owner).length;
        const pool=originals.filter(i=>i.owner==='druid' && i.slot===slot);
        for(let i=0;i<needed;i++) {
          const base=pool[(rotation+(slot==='Secondary'?2:1)*i)%pool.length];
          const tier=i?rank.high:rank.low;
          profile.stock.push(variant(profile,base.id,tier,tier));
        }
      }
    }
  } else restock(profile,random);
  const ingredientStock={moonmint:0,emberroot:0};
  for (const id of Object.keys(ingredientStock)) {
    const count=saved?.ingredients?.[id];
    ingredientStock[id]=Number.isSafeInteger(count)&&count>=0 ? count : 0;
  }
  profile.ingredients=ingredientStock;
  profile.potions={mend:0,ward:0,munchie:0};
  for (const id of Object.keys(profile.potions)) {
    const count=saved?.potions?.[id];
    profile.potions[id]=Number.isSafeInteger(count)&&count>=0 ? count : 0;
  }
  return profile;
}

export const potionBatches=Object.freeze([1,10,100]);
export function potionQuote(profile,id,quantity=1) {
  if (!Object.hasOwn(POTION_RECIPES,id) || !potionBatches.includes(quantity)) return null;
  const recipe=POTION_RECIPES[id];
  const gold=recipe.cost*quantity;
  const materials=Object.entries(recipe.ingredients).map(([key,n])=>[key,n*quantity]);
  const ready=profile.gold>=gold && materials.every(([key,n])=>profile.ingredients?.[key]>=n)
    && Number.isSafeInteger((profile.potions[id]??0)+quantity);
  return {gold,materials,ready};
}

export function craftPotion(profile,id,quantity=1) {
  const quote=potionQuote(profile,id,quantity);
  if (!quote?.ready) return false;
  profile.gold-=quote.gold;
  for (const [key,n] of quote.materials) profile.ingredients[key]-=n;
  profile.potions[id]=(profile.potions[id]??0)+quantity;
  return true;
}
export function preparePotions(profile) {
  const prepared={mend:0,ward:0,munchie:0};
  if (!profile?.potions) return prepared;
  for (const id of Object.keys(prepared)) {
    prepared[id]=Number.isSafeInteger(profile.potions[id])?Math.max(0,profile.potions[id]):0;
    profile.potions[id]=0;
  }
  return prepared;
}
export function returnUnusedPotions(profile,run,forfeit=false) {
  if (!profile?.potions || !run?.potionInventory) return;
  for (const id of Object.keys(POTION_RECIPES)) {
    const count=run.potionInventory[id]??0;
    const lost=forfeit?Math.min(count,run.unsecuredPotions?.[id]??0):0;
    profile.potions[id]=(profile.potions[id]??0)+count-lost;
    run.potionInventory[id]=0;
  }
  run.unsecuredPotions={};
}
export function bankIngredients(profile,run) {
  if (!profile?.ingredients || !run) return;
  const earned=run.ingredients?.earned ?? {moonmint:0,emberroot:0};
  const banked=run.ingredients?.banked ?? {moonmint:0,emberroot:0};
  for (const id of Object.keys(profile.ingredients)) {
    const gain=Math.max(0,(earned[id]??0)-(banked[id]??0));
    profile.ingredients[id]=(profile.ingredients[id]??0)+gain;
    banked[id]=(banked[id]??0)+gain;
  }
  run.ingredients={...run.ingredients,earned:{...earned},banked:{...banked}};
}

// Save this marker together with the wallet so reloads never pay the same kill twice.
export function bank(profile,run) {
  const earned = run.gold - (run.banked ?? 0);
  if (earned > 0) {
    profile.gold += earned;
    run.banked = run.gold;
  }
  const m=run.mercenary;
  if(m&&m.hireSpent>(m.hireBanked??0)){profile.gold=Math.max(0,profile.gold-(m.hireSpent-(m.hireBanked??0)));m.hireBanked=m.hireSpent;}
}

export function equip(profile,owner,id,slot=catalog[id]?.slot) {
  if (!classes.includes(owner) || !Object.hasOwn(catalog,id)) return false;
  const gear = catalog[id];
  if (!fitsSlot(owner,gear,slot)) return false;
  const loadout = profile.loadouts[owner];
  if (loadout[slot]!==id && Object.values(loadout).includes(id) && !(profile.copies[id]>=2)) return false;
  if (!profile.owned.includes(id)) {
    if (!profile.stock.includes(id) || gear.tier>=4 || profile.gold < gear.cost) return false;
    profile.gold -= gear.cost;
    profile.owned.push(id);
    profile.copies[id] = 1;
  }
  if (loadout[slot] === id) delete loadout[slot];
  else loadout[slot] = id;
  return true;
}

export function bonuses(loadout,levels) {
  const total = {};
  for (const [slot,id] of Object.entries(loadout ?? {})) {
    const item=catalog[id];
    if (!item) continue;
    const level=enhancementLevel(item,levels);
    for (const stats of [item.bonus,enhancementStats(item,level,slot)]) {
      for (const [key,value] of Object.entries(stats)) if (value) total[key]=(total[key] ?? 0)+value;
    }
  }
  return total;
}


// Compare the same bonuses that combat uses, including permanent enhancements.
export function gearDeltas(item,current,levels,slot=item.slot) {
  const before=bonuses({[slot]:current?.id},levels), after=bonuses({[slot]:item.id},levels);
  const effects={bossPact:'boss minion revival/heal',...Object.fromEntries(Object.values(traits))};
  const result=[];
  for (const key of new Set([...Object.keys(after),...Object.keys(before)])) {
    const change=Math.round(((after[key]??0)-(before[key]??0))*1000)/1000;
    if (!change) continue;
    const label=effects[key] ? '+ '+effects[key] : describe(key,Math.abs(change));
    result.push({change,text:label.startsWith('+') ? (change>0 ? label : label.replace('+','-')) : (change>0?'+ ':'- ')+label});
  }
  return result;
}
