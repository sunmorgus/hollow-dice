// Permanent IDs use the collection and pattern keys, independent of display text.
export const secondaryTypes={knight:'Shield',amazon:'Quiver',barbarian:'Off-hand',necromancer:'Tome',druid:'Focus'};
export const elementColors={venom:'#a6f64a',freeze:'#8deaff',ignite:'#ff822e',blast:'#ff5a86'};
export const elements=Object.keys(elementColors);

export function expandGear(design) {
  const series=[
    ['brine','Saltwind','ice',{accuracy:4},'wings'],
    ['briar','Briar','jade',{piercing:1},'thorn'],
    ['sol','Sunforged','sun',{health:5},'guard'],
    ['dusk','Dusk','violet',{critChance:5},'moon'],
    ['wolf','Wolfpack','bone',{speed:8},'fangs']
  ];
  const weapons={
    knight:['knight-iron','oath',[
      ['Sabre',{speed:6}],['Longsword',{attack:1}],['Falchion',{crit:3}],['Estoc',{accuracy:3,defense:3}],['Consecrator',{heal:2,prayerShield:1}]]],
    amazon:['amazon-iron','ember',[
      ['Shortbow',{speed:7,accuracy:1}],['Warbow',{attack:1}],['Greatbow',{crit:3}],['Twinstring',{multishot:14}],['Firebrand',{fire:2,arrows:1}]]],
    barbarian:['barbarian-iron','blood',[
      ['Bearded Axe',{speed:6}],['Headsman',{attack:1}],['Labrys',{crit:4}],['Broad Axe',{defense:6}],['Warhowl',{swings:1,shout:1}]]],
    necromancer:['necromancer-iron','fang',[
      ['Sceptre',{attack:1}],['Crook',{minionHp:4}],['Bone Rod',{minionDamage:1}],['Soulstaff',{minionSpeed:18}],['Hex Wand',{crit:3,speed:4}]]],
    druid:['druid-iron','druid-iron',[
      ['Branch',{attack:1}],['Rootstaff',{bark:2}],['Wildrod',{speed:8}],['Greenwood Crook',{health:4,defense:2}],['Grove Sceptre',{crit:3,accuracy:2}]]]
  };
  const merge=(a,b)=>{
    const stats={...a};
    for (const [key,value] of Object.entries(b)) stats[key]=(stats[key]??0)+value;
    return stats;
  };
  for (const [owner,[plain,ornate,patterns]] of Object.entries(weapons)) {
    for (const [key,name,palette,bonus,detail] of series) {
      patterns.forEach(([type,stats],i)=>design(owner+'-'+key+'-'+i,'Weapon',name+' '+type,145+i*20,
        merge(bonus,stats),owner,i%2?ornate:plain,palette,[detail,'bolt','spike','wings','cross'][i]));
    }
  }

  const materials=[
    ['rime','Rime','ice',{defense:5}],['moss','Mossbound','jade',{tonic:5}],
    ['royal','Royal','sun',{chestGold:5}],['bloodstone','Bloodstone','ruby',{critChance:4}],
    ['shade','Nightfall','night',{speed:6}],['ivory','Ivory','bone',{health:5}],
    ['storm','Storm','violet',{accuracy:4}],['bronze','Bronze','copper',{piercing:1}]
  ];
  const patterns={
    Armor:[
      ['Hauberk','scale','belt',{health:6}],['Cuirass','iron','guard',{defense:7}],
      ['Brigandine','iron','spike',{crit:3}],['Jerkin','scale','web',{speed:5,accuracy:2}],
      ['Surcoat','iron','cross',{heal:2},'knight'],['Hunting Vest','scale','feather',{arrows:2},'amazon']],
    Helm:[
      ['Sallet','steel','cross',{defense:6}],['Crown','vow','wings',{crit:3}],
      ['Half Mask','cinder','moon',{accuracy:3}],['Greathelm','steel','spike',{health:5}],
      ['Horns','war','fangs',{shout:2},'barbarian'],['Death Mask','bone','bone',{minionHp:4},'necromancer']],
    Ring:[
      ['Loop','precision','drop',{tonic:7.5}],['Knot','might','bolt',{speed:7}],
      ['Signet','might','coin',{chestGold:6}],['Band','precision','dice',{critChance:5}],
      ['Seal','might','cross',{health:4,defense:3}],['Coil','precision','thorn',{crit:2,accuracy:3}]]
  };
  for (const [slot,styles] of Object.entries(patterns)) {
    for(const [key,name,palette,stats] of materials) {
      styles.forEach(([type,shape,detail,bonus,owner],i)=>design(slot.toLowerCase()+'-'+key+'-'+i,
        slot,name+' '+type,120+i*15,merge(stats,bonus),owner??null,shape,palette,detail));
    }
  }

  const shields=[
    ['Tower Shield',{defense:12}],['Mirror Guard',{defense:7,accuracy:4}],
    ['Oaken Wall',{defense:8,health:4}],['Pilgrim’s Shield',{defense:5,heal:2}],
    ['Sun Disc',{defense:6,prayerShield:2}],['Iron Buckler',{defense:5,speed:6}],
    ['Ramshield',{defense:6,piercing:1}],['Blood Ward',{defense:6,critChance:4}]
  ];
  const axes=[
    ['Hook Axe',{accuracy:4}],['Fang Hatchet',{crit:3}],['Reaver',{speed:6}],
    ['Bone Splitter',{piercing:1}],['Rage Hawk',{shout:1}],['Trail Axe',{health:5}],
    ['Storm Hatchet',{swings:1}],['Red Talon',{critChance:4}]
  ];
  for(const [i,[key,,palette]] of materials.entries()){
    const mark=['bolt','moon','thorn','cross','guard','wings','spike','fangs'][i];
    design('shield-'+key,'Secondary',shields[i][0],145+i*10,shields[i][1],'knight','shield',palette,mark);
    design('hatchet-'+key,'Weapon',axes[i][0],155+i*10,axes[i][1],'barbarian','hatchet',palette,mark);
  }
  const magic=[
    ['venom','Viper','jade',{accuracy:4,speed:4},{minionHp:3,accuracy:3}],
    ['freeze','Glacier','ice',{speed:6,defense:3},{defense:4,minionSpeed:10}],
    ['ignite','Cinder','ember',{fire:1,arrows:1},{attack:1,health:3}],
    ['blast','Rupture','ruby',{critChance:4,crit:2},{piercing:1,crit:2}]
  ];
  for(const [effect,name,palette,bow,staff] of magic) {
    design('focus-'+effect,'Secondary',name+' Focus',180,{bark:1,health:3,[effect]:1},'druid','focus',palette,'plain');
    design('focus-'+effect+'-twin','Secondary',name+' Wildstone',225,{speed:5,accuracy:2,[effect]:1},'druid','focus',palette,'twin');
    for(const [owner,shape,stats] of [['amazon','quiver',bow],['necromancer','tome',staff]]) {
      const title=secondaryTypes[owner];
      design(shape+'-'+effect,'Secondary',name+' '+title,180,{...stats,[effect]:1},owner,shape,palette,'plain');
      const alt=owner==='amazon'?{multishot:10,health:3}:{minionDamage:1,speed:4};
      design(shape+'-'+effect+'-twin','Secondary',name+(owner==='amazon'?' Split Quiver':' Grimoire'),225,
        {...alt,[effect]:1},owner,shape,palette,'twin');
    }
  }
}
