export const HERO_CLASSES = {
  knight:{name:'Knight',weapon:'Sword',attack:8,health:40,accuracy:75,interval:.43,animation:'slash'},
  amazon:{name:'Amazon',weapon:'Bow',attack:6,health:34,accuracy:88,interval:.60,range:5.5,animation:'bow'},
  barbarian:{name:'Barbarian',weapon:'Axe',attack:12,health:52,accuracy:65,interval:.56,animation:'axe'},
  necromancer:{name:'Necromancer',weapon:'Green fireball',attack:6,health:32,accuracy:82,interval:.52,range:6.5,animation:'green-fire'},
  druid:{name:'Druid',weapon:'Nature bolt',attack:7,health:38,accuracy:82,interval:.58,range:5.5,animation:'nature'},
};

export const UPGRADES = {
  attack:{label:'Attack', gear:'Weapon', amount:2, effect:'+2 damage per hit'},
  health:{label:'Health', gear:'Vitality gear', amount:8, healPercent:30, effect:'+8 max HP and heal 30% of max HP'},
  accuracy:{label:'Accuracy', gear:'Scope', amount:2, effect:'+2 percentage points to hit chance'},
  defense:{label:'Defense', gear:'Armor', amount:16, effect:'+16 shield to absorb enemy damage'},
};
