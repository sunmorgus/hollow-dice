export const BOSS_HIRING_TOKEN_CHANCE = 1 / 20;

export const WILD_POTION_CHANCE = 1 / 200;

export const LOOT_DROP_TABLES = {
  sourceChance:{chest:.06,other:.02},
  tiers:{
    champion:[{below:.15,tier:3},{below:.6,tier:2},{tier:1}],
    boss:[{below:.05,tier:4},{below:.30,tier:3},{tier:2}],
    regular:[{below:.005,tier:4},{below:.04,tier:3},{below:.18,tier:2},{below:.5,tier:1},{tier:0}],
  },
  superLegendary:{floor:60,regular:.001,deep:.003},
};
