// IDs are permanent save keys. Each class can use the same owned item independently.
export const slots = ['Weapon','Armor','Helm','Ring'];
const classes = ['knight','amazon','barbarian','necromancer'];
export const catalog = {};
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
  knight:'Tempered Sword',amazon:'Yew Longbow',barbarian:'Iron Greataxe',necromancer:'Ash Staff',
})) item(owner+'-iron','Weapon',name,100,'+1 attack',{attack:1},owner);

item('oath','Weapon','Oathkeeper',165,'+4 HP per Prayer',{heal:4},'knight');
item('ember','Weapon','Emberstring Bow',145,'+2 arrows per Burn',{arrows:2},'amazon');
item('blood','Weapon','Bloodied Axe',145,'+3 swings per Shout',{swings:3},'barbarian');
item('fang','Weapon','Gravefang Staff',165,'+2 minion damage',{minionDamage:2},'necromancer');
item('vow','Helm','Sentinel’s Visor',160,'Prayer grants 3 shield',{prayerShield:3},'knight');
item('cinder','Helm','Cinder Hood',160,'+2 fire arrow attack',{fire:2},'amazon');
item('war','Helm','War Horns',160,'+2 Shout attack',{shout:2},'barbarian');
item('bone','Helm','Boneweaver’s Crown',140,'+4 minion HP',{minionHp:4},'necromancer');

export const tiers = [
  {name:'Common',color:'#e3e1d9'},
  {name:'Uncommon',color:'#83e0a2'},
  {name:'Rare',color:'#76baff'},
  {name:'Epic',color:'#cc96ff'},
  {name:'Legendary',color:'#ffa552'},
];
const traits = {
  Weapon:['siphon','Heal 2 HP every 5 kills'],
  Armor:['ward','Gain 3 shield on descent'],
  Helm:['aegis','Successful skills grant 2 shield'],
  Ring:['fortune','Double gold from chests'],
};
const originals = Object.values(catalog);
const increment = {health:3,defense:4,accuracy:2,minionHp:2};
function describe(key,value) {
  const effects = {health:'max HP',defense:'starting shield',accuracy:'% accuracy',crit:'critical damage',
    heal:'HP per Prayer',arrows:'arrows per Burn',swings:'swings per Shout',minionDamage:'minion damage',
    prayerShield:'shield per Prayer',fire:'fire arrow attack',shout:'Shout attack',minionHp:'minion HP',attack:'attack'};
  return '+'+value+(key==='accuracy'?'':' ')+effects[key];
}

// Base IDs stay unchanged so existing purchases, saves and loadouts remain valid.
for (const base of originals) {
  base.tier = 0;
  base.base = base.id;
  const key = Object.keys(base.bonus)[0];
  for (let tier=1;tier<tiers.length;tier++) {
    const id = base.id+'-'+tier;
    const bonus = {...base.bonus};
    bonus[key] += increment[key] ?? 1;
    if (tier >= 2) {
      if (key === 'health') bonus.defense = 5;
      else bonus.health = 4;
    }
    if (tier >= 3) {
      if (key === 'crit') bonus.accuracy = 3;
      else bonus.crit = 2;
    }
    const lines = Object.entries(bonus).map(([k,v])=>describe(k,v));
    if (tier === 4) {
      const [trait,effect] = traits[base.slot];
      bonus[trait] = 1;
      lines.push(effect);
    }
    catalog[id] = {...base,id,tier,bonus,description:lines.join(' · ')};
  }
}

export function rollDrop(run,source,random) {
  const boss = source === 'boss';
  if (!boss && random() >= (source === 'chest' ? .06 : .02)) return;
  const roll = random();
  const tier = boss ? (roll < .05 ? 4 : roll < .30 ? 3 : 2)
    : (roll < .005 ? 4 : roll < .04 ? 3 : roll < .18 ? 2 : roll < .5 ? 1 : 0);
  const base = originals[Math.floor(random()*originals.length)];
  const id = tier ? base.id+'-'+tier : base.id;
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

export const salvageValue = item => [15,30,55,95,160][item.tier];
export function salvage(profile,id) {
  if (!Object.hasOwn(catalog,id) || !(profile.copies[id] > 1)) return false;
  profile.copies[id]--;
  profile.gold += salvageValue(catalog[id]);
  return true;
}

export function choices(owner,slot) {
  return originals.filter(i => i.slot === slot && (!i.owner || i.owner === owner));
}

export function readProfile(saved) {
  const owned = [...new Set((Array.isArray(saved?.owned) ? saved.owned : [])
    .filter(id => typeof id === 'string' && Object.hasOwn(catalog,id)))];
  const loadouts = {};
  for (const owner of classes) {
    loadouts[owner] = {};
    for (const slot of slots) {
      const id = saved?.loadouts?.[owner]?.[slot];
      if (owned.includes(id) && catalog[id].slot === slot && (!catalog[id].owner || catalog[id].owner === owner)) loadouts[owner][slot] = id;
    }
  }
  const copies = {};
  for (const id of owned) {
    const count = saved?.copies?.[id];
    copies[id] = Number.isSafeInteger(count) && count > 0 ? count : 1;
  }
  const lastClass = classes.includes(saved?.lastClass) ? saved.lastClass : null;
  return {version:2,lastClass,copies,gold:Number.isSafeInteger(saved?.gold) && saved.gold >= 0 ? saved.gold : 0,owned,loadouts};
}

// Save this marker together with the wallet so reloads never pay the same kill twice.
export function bank(profile,run) {
  const earned = run.gold - (run.banked ?? 0);
  if (earned > 0) {
    profile.gold += earned;
    run.banked = run.gold;
  }
}

export function equip(profile,owner,id) {
  if (!classes.includes(owner) || !Object.hasOwn(catalog,id)) return false;
  const gear = catalog[id];
  if (gear.owner && gear.owner !== owner) return false;
  const loadout = profile.loadouts[owner];
  if (!profile.owned.includes(id)) {
    if (gear.tier || profile.gold < gear.cost) return false;
    profile.gold -= gear.cost;
    profile.owned.push(id);
    profile.copies[id] = 1;
  }
  if (loadout[gear.slot] === id) delete loadout[gear.slot];
  else loadout[gear.slot] = id;
  return true;
}

export function bonuses(loadout) {
  const total = {};
  for (const id of Object.values(loadout ?? {})) {
    for (const [key,value] of Object.entries(catalog[id]?.bonus ?? {})) total[key] = (total[key] ?? 0)+value;
  }
  return total;
}
