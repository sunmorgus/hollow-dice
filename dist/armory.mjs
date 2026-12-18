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

export function choices(owner,slot) {
  return Object.values(catalog).filter(i => i.slot === slot && (!i.owner || i.owner === owner));
}

export function readProfile(saved) {
  const owned = [...new Set((Array.isArray(saved?.owned) ? saved.owned : [])
    .filter(id => typeof id === 'string' && Object.hasOwn(catalog,id)))];
  const loadouts = {};
  for (const owner of classes) {
    loadouts[owner] = {};
    for (const slot of slots) {
      const id = saved?.loadouts?.[owner]?.[slot];
      if (owned.includes(id) && choices(owner,slot).some(i => i.id === id)) loadouts[owner][slot] = id;
    }
  }
  return {version:1,gold:Number.isSafeInteger(saved?.gold) && saved.gold >= 0 ? saved.gold : 0,owned,loadouts};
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
    if (profile.gold < gear.cost) return false;
    profile.gold -= gear.cost;
    profile.owned.push(id);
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
