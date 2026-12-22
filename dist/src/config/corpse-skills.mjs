export const SHOUT_ATTACKS = 5;
export const MINION_HP = 3;
export const MINION_ATTACK = 3;
export const FIRE_ARROWS = 5;
export const FIRE_ATTACK = 3;
export const BEAR_SECONDS = 8;
export const BEAR_ATTACK = 5;
export const KNIGHT_HEAL = 3;
export const BARBARIAN_SHOUT_ATTACK = 3;
export const DRUID_BARK_SHIELD = 5;

export const CORPSE_CHANCE = .25;
export const CORPSE_LIFETIME = 3;
export const CORPSE_ROLL_SIDES = 6;
export const CORPSE_SKILL_SUCCESS_ROLL = 4;
export const CORPSE_NOTICE_SECONDS = 5;
export const CORPSE_BLAST_DAMAGE = 6;
export const CORPSE_BLAST_RADIUS = 2.8;
export const CORPSE_EXPLOSION_EFFECT_SECONDS = .32;

export const ACTIONS = {
  knight:['Prayer',`+${KNIGHT_HEAL} HP`,'#ffda78'],
  barbarian:['Shout',`+${BARBARIAN_SHOUT_ATTACK} ATK · ${SHOUT_ATTACKS} swings`,'#ff9276'],
  amazon:['Burn',`${FIRE_ARROWS} fire arrows · +${FIRE_ATTACK} ATK`,'#ffc16c'],
  necromancer:['Raise',`Minion · ${MINION_HP} HP`,'#88ffc0'],
  druid:['Howl',`+${DRUID_BARK_SHIELD} shield`,'#b7df78'],
};

export const SPECIAL_RULES = {
  knight:{range:5,duration:.45,radius:2.5,multiplier:1.65},
  amazon:{range:5.5,duration:5,hits:3},
  barbarian:{range:3.5,duration:2.4,radius:2.3,pulses:8,multiplier:.80},
  necromancer:{range:6,duration:.65,ticks:3,multiplier:.75},
};
