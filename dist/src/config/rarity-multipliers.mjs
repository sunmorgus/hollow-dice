export const tiers = [
  {name:'Common',color:'#e3e1d9'},
  {name:'Uncommon',color:'#83e0a2'},
  {name:'Rare',color:'#76baff'},
  {name:'Epic',color:'#cc96ff'},
  {name:'Legendary',color:'#ffa552'},
  {name:'Super Legendary',color:'#fff17a'},
];

export const RARITY_MULTIPLIERS = {
  enhancement:[.10,.32,.62,.84,1,1],
  itemCost:[1,1.6,2.6,4,6],
};

export const equipmentProcs = {
  Weapon:{key:'weaponSurge',chance:[5,7,9,11,13,15],amount:.15,duration:3},
  Armor:{key:'dodgeWard',chance:[10,12,14,16,18,20],amount:.08},
  Ring:{key:'dodgeMend',chance:[10,12,14,16,18,20],amount:.05},
};

export const SALVAGE_VALUES = [15,30,55,95,160,250];
export const SCRAP_VALUES = [1,2,4,7,12,20];
export const maxEnhancement = 10;
