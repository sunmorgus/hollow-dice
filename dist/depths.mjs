// Persistent region and monster keys. Old Champion indices resolve on imported runs.
export const regions=['Forgotten Halls','Rotting Depths','Infernal Forge','Frozen Crypt','Hollow Abyss'];
export const regionIndex=floor=>Math.floor((floor-1)/12)%5;
export const nightmare=floor=>Math.floor((floor-1)/60);
export const regionName=floor=>(nightmare(floor)?'Nightmare '+nightmare(floor)+' · ':'')+regions[regionIndex(floor)];
export const bosses=[
  ['The Hollow King','king','Royal guard','Crownfall'],
  ['The Broodmother','brood','Egg clutch','Hatching frenzy'],
  ['The Plague Doctor','doctor','Plague flask','Corpse clouds'],
  ['The Devourer','devour','Feeding time','Ravenous feast'],
  ['The Iron Colossus','colossus','Iron plating','Ground slam'],
  ['The Ashen Twins','twins','Ember bond','Ash inheritance'],
  ['The Frost Queen','queen','Ice mirrors','Frozen ground'],
  ['The Shattered Knight','shattered','Reflect','Shield rupture'],
  ['The Dicekeeper','keeper','Fate die','Loaded die'],
  ['The Hollow God','god','Stolen crown','Eclipse','True form']
].map(([name,sprite,...moves],id)=>({id,name,sprite,moves,strike:7+Math.floor(id/3),armor:id===4?4:1,interval:1.15,hp:33}));
export const bossIndex=floor=>-10-((floor/6-1)%10);
export const bossType=e=>e?.kind==='boss'?bosses[-10-e.index]:undefined;
export const creatures={
  shaman:['Bone Shaman','shaman',7,'Heal pack'],breaker:['Shieldbreaker','breaker',9,'Crack shield'],
  rat:['Plague Rat','rat',13,'Infect'],mimic:['Mimic','mimic',15,'Ambush'],
  bomb:['Bomb Goblin','bomb',21,'Detonate'],warden:['Iron Warden','warden',25,'Guard allies'],
  frost:['Frost Wraith','wraith',37,'Chill'],assassin:['Shadow Assassin','assassin',32,'Shadow step'],
  leech:['Soul Leech','leech',40,'Drain life'],void:['Void Caller','void',49,'Portal'],
  double:['Doppelgänger','double',52,'Imitate'],
  egg:['Brood egg','egg'],mirror:['Ice mirror','queen'],twin:['Cinder twin','twins'],
  royal:['Royal Guard','bone'],spawn:['Voidling','bat']
};
// Floor population and room-specific enemy placement.
const families=Object.keys(creatures).filter(k=>creatures[k][2]);
export function populate(floor,enemies,chests,random) {
  const cycle=nightmare(floor);
  const available=families.filter(key=>creatures[key][2]<=floor && key!=='mimic');
  const basic=enemies.filter(e=>!e.kind && e.index>=0);
  // Shuffle independently of the map and loot streams.
  for(let i=basic.length-1;i>0;i--){
    const j=random(i+1);
    [basic[i],basic[j]]=[basic[j],basic[i]];
  }
  if(basic.length && floor>=7 && random(6)===0) {
    const champion=basic.pop();
    champion.kind='champion';
    champion.hp=champion.maxHp=Math.ceil(champion.hp*1.6);
  }
  if(floor>=15 && floor%6 && chests.length>1 && random(5)===0){
    const chest=chests[1+random(chests.length-1)];
    chest.mimic=true;
  }
  if(available.length){
    const n=Math.min(basic.length,1+Math.floor(Math.min(floor,48)/16));
    for(let i=0;i<n;i++){
      const e=basic[i];
      e.kind=i===0 && floor-creatures[available.at(-1)][2]<4 ? available.at(-1):available[random(available.length)];
      e.sentry=false;
    }
  }
  for(const e of enemies){
    if(cycle)e.mod=['Frenzied','Armored','Vampiric'][random(3)];
    // Increase endurance gradually in the Crypt and Abyss, without a cliff on 61.
    if(floor>36)e.hp=e.maxHp=Math.ceil(e.hp*(1+.012*Math.min(24,floor-36)+.08*cycle));
    if(bossType(e)) e.stage=0;
  }
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(e,r)=>r && e.x>=r.left && e.x<r.left+r.width && e.y>=r.top && e.y<r.top+r.height;
function spot(room,p,dx,dy){
  return {x:Math.max(room.left+.6,Math.min(room.left+room.width-.6,p.x+dx)),
    y:Math.max(room.top+.6,Math.min(room.top+room.height-.6,p.y+dy))};
}
export function helper(run,kind,pos,hp,extra={}){
  const e={...pos,kind,index:0,hp,maxHp:hp,hit:0,cooldown:.75,raised:true,...extra};
  run.enemies.push(e);
  return e;
}
// Boss phases, telegraphs, and special attacks.
function zone(run,pos,type,delay,radius,damage){
  (run.hero.zones??=[]).push({x:pos.x,y:pos.y,type,delay,radius,damage,life:delay+(type==='slam'?.22:3),tick:0});
}
export function specialTick(run,room,dt,{flash,hurtHero,onDodge}){
  const h=run.hero;
  for(const key of ['sick','chill','stun']) if(h[key]>0) h[key]-=dt;
  if(h.zones?.length){
    for(const z of h.zones){
      const wasWarning=z.delay>0;
      z.delay-=dt;z.life-=dt;z.tick-=dt;
      if(wasWarning && z.delay<=0 && z.evaded && distance(h,z)>z.radius)onDodge?.();
      if(z.delay>0 || z.tick>0 || distance(h,z)>z.radius) continue;
      z.tick=1;
      if(z.type==='ice') h.chill=1.4;
      else hurtHero(run,z.damage,z.source);
      if(run.phase!=='running')return;
    }
    h.zones=h.zones.filter(z=>z.life>0);
    const danger=h.zones.find(z=>!z.evaded && z.delay>0 && distance(h,z)<z.radius);
    if(room && danger && !h.reposition && !(h.stun>0)){
      danger.evaded=true;
      const side=h.x>room.x?-1:1;
      h.reposition=spot(room,h,side*(danger.radius+.35),0);
    }
  }
  if(!room)return;
  for(const e of run.enemies){
    if(!e.hp || !inside(e,room) || e.seated || e.rising || e.scared>0 || e.frozen>0)continue;
    if(e.kind==='champion' && !e.enraged && e.hp<=e.maxHp*.5){
      e.enraged=true;
      flash(run,e,'Champion rage','#ffd273');
    }
    if(e.reflect>0)e.reflect-=dt;
    if(e.open>0)e.open-=dt;
    if(!creatures[e.kind])continue;
    const d=distance(h,e);
    e.timer=(e.timer??.45)-dt;
    if(e.timer>0)continue;
    e.timer=3;
    switch(e.kind){
      case 'shaman': {
        const ally=run.enemies.find(a=>a!==e && a.hp && a.hp<a.maxHp && inside(a,room));
        if(!ally){e.timer=.25;break;}
        ally.hp=Math.min(ally.maxHp,ally.hp+Math.ceil(ally.maxHp*.18));
        flash(run,ally,'Mend','#8bffab');break;
      }
      case 'assassin':
        if(e.blinked)break;
        e.blinked=true;Object.assign(e,spot(room,h,-(h.facing||1)*1.1,.25));
        flash(run,e,'Shadow step','#da9aff');break;
      case 'bomb':
        if(d>2.6){e.timer=.1;break;}
        if(!e.fuse){e.fuse=true;e.timer=.75;flash(run,e,'Fuse!','#ff9754');break;}
        if(d<3)hurtHero(run,6+Math.ceil(run.floor/4),e);
        e.hp=0;run.goal=null;run.path=[];
        run.effects.push({x:e.x,y:e.y,burst:true,time:.32});break;
      case 'void':
        if(e.portals>=2)break;
        e.portals=(e.portals??0)+1;
        flash(run,e,'Portal','#e5abff');
        helper(run,'spawn',spot(room,e,1,0),8+Math.ceil(run.floor*.5),{rising:.6});break;
      case 'egg':
        e.kind='spawn';e.hp=e.maxHp=8+Math.floor(run.floor*.4);
        helper(run,'spawn',spot(room,e,1,0),e.hp);
        flash(run,e,'Hatched','#e9faae');break;
      case 'mirror':
        zone(run,h,'ice',.8,1,0);break;
      case 'double':
        if(d<=6 && ['necromancer','amazon','druid'].includes(run.classId)){
          hurtHero(run,Math.max(2,Math.ceil(run.power*.26)),e);
          flash(run,e,run.classId==='amazon'?'Echo arrow':run.classId==='druid'?'Echo nature':'Echo flame','#cdadff');
        }else e.timer=.6;
        break;
      case 'twin':
        zone(run,h,'fire',.85,1.55,5+Math.floor(run.floor/8));break;
    }
    if(run.phase!=='running')return;
  }
}
export function onStrike(run,e,damage,flash) {
  const h=run.hero;
  if(e.kind==='breaker' && run.defense>0){damage+=Math.min(run.defense,Math.ceil(damage*.6));flash(run,e,'Crack','#ffcd72');}
  if(e.kind==='rat'){h.sick=8;flash(run,h,'Infected','#c2dc66');}
  if(e.kind==='frost'){h.chill=2.5;flash(run,h,'Chilled','#8bd6fa');}
  if(e.kind==='leech'||e.mod==='Vampiric')
    e.hp=Math.min(e.maxHp,e.hp+Math.ceil(damage*.4));
  if(e.kind==='mimic' && !e.bit){damage+=5;e.bit=true;}
  if(e.kind==='double'){
    damage+=Math.ceil(run.power*.15);
    if(run.classId==='barbarian')damage+=Math.ceil(damage*.2);
    if(run.classId==='knight')e.plating=5;
  }
  if(e.inherited)damage+=4;
  return damage;
}
export function nextGate(b){
  const type=bossType(b);
  if(!type)return 0;
  if(type.id===5 && !b.inherited)return 0;
  const left=type.moves.length-1-(b.stage??0);
  return Math.ceil(b.maxHp*left/type.moves.length);
}
export function incoming(run,e,damage){
  if(e.mod==='Armored')damage-=2;
  if(e.plating>0){
    const absorb=Math.min(e.plating,Math.floor(damage*.55));
    e.plating-=absorb;damage-=absorb;
    if(!e.plating)e.open=2;
  }
  if(e.open>0)damage=Math.ceil(damage*1.4);
  if(e.reflect>0) {
    run.hero.reflection=(run.hero.reflection??0)+Math.min(7,Math.ceil(damage*.18));
    damage=Math.ceil(damage*.55);
  }
  if(e.kind!=='warden' && run.enemies.some(a=>a.kind==='warden'&&a.hp&&distance(a,e)<4))damage=Math.ceil(damage*.7);
  return Math.min(Math.max(1,damage),Math.max(0,e.hp-nextGate(e)));
}
export function beginFight(run,b,room,flash) {
  const type=bossType(b);
  if(!type || b.begun)return;
  b.begun=true;b.castTimer=type.id===8?.9:2.8;
  if(nightmare(run.floor))zone(run,run.hero,'rift',.9,2,10);
  const at=(dx,dy)=>spot(room,b,dx,dy);
  const hp=10+Math.floor(run.floor*.45);
  switch(type.id){
    case 0:helper(run,'royal',at(1,1),12);break;
    case 1:for(const x of [-1,1])helper(run,'egg',at(x,1),7,{timer:3});break;
    case 2:zone(run,run.hero,'poison',1,1.7,4);break;
    case 3:for(const x of [-1,1])helper(run,'spawn',at(x,1),hp);break;
    case 4:b.plating=Math.ceil(b.maxHp*.15);break;
    case 5:
      b.hp=b.maxHp=Math.ceil(b.maxHp*.62);
      helper(run,'twin',at(2,1),b.maxHp,{index:b.index,raised:false});break;
    case 6:for(const x of [-2,2])helper(run,'mirror',at(x,1),hp);break;
    case 7:b.reflect=1.35;break;
    case 8:b.die=1+Math.abs(run.seed+run.floor)%6;break;
    case 9:helper(run,'royal',at(1,1),hp);b.plating=25;break;
  }
  flash(run,b,type.moves[0],'#ffd175');
}
// D6 phase reactions use the same pending roll and save cursor as boss tactics.
export function reaction(b,value) {
  const move=bossType(b).moves[b.stage];
  return {face:'guard',value,amount:[1,1,.75,.5,0,0][value-1],
    text:move+' · '+['Full hit and stun','Full hit','25% blocked','50% blocked','Dodged','Counter · armor broken'][value-1]};
}
export function resolvePhase(run,b,room,outcome,flash,hurtHero){
  const {value,amount}=outcome;
  const type=bossType(b);
  const h=run.hero;
  const damage=Math.ceil((3+run.floor*.37)*amount);
  if(value===1)h.stun=.55;
  if(value===6){b.plating=0;b.reflect=0;b.open=3;}
  if(value>=5){
    const side=h.y>room.y?-1:1;
    h.reposition=spot(room,h,0,side*1.8);
    flash(run,h,value===6?'Counter':'Dodge','#95edce');
  }
  switch(type.id){
    case 0:if(amount)helper(run,'royal',spot(room,b,-1,1),8);break;
    case 1:if(amount)for(const x of [-1,1])helper(run,'egg',spot(room,h,x,1),8,{timer:2});break;
    case 2:for(const corpse of run.enemies.filter(e=>!e.hp).slice(-4))zone(run,corpse,'poison',.6,2,4);break;
    case 3:if(amount)feed(run,b,flash);break;
    case 4:b.plating=0;b.open=value===6?3:1.8;break;
    case 5:b.inherited=true;break;
    case 6:for(let i=-1;i<=1;i++)zone(run,spot(room,h,i*2,0),'ice',.65,1.35,0);break;
    case 7:run.defense-=Math.floor(run.defense*.3*amount);break;
    case 8:b.die=7-value;b.castTimer=.35;break;
    case 9:
      if(b.stage===1){b.reflect=value===6?0:1;zone(run,h,'ice',.9,2,0);}
      else {b.transformed=true;b.enraged=true;helper(run,'mirror',spot(room,b,1,0),28);}
      break;
  }
  if(damage)hurtHero(run,damage,b);
}
function feed(run,b,flash){
  const food=run.enemies.find(e=>e.hp && e.kind==='spawn');
  if(!food)return;
  food.hp=0;run.goal=null;run.path=[];
  b.hp=Math.min(b.maxHp,b.hp+Math.ceil(b.maxHp*.1));
  b.growth=(b.growth??0)+1;
  flash(run,b,'Devour','#ffb791');
}
export function bossPulse(run,b,room,random,flash,hurtHero){
  const type=bossType(b),h=run.hero;
  const pos=(x,y)=>spot(room,b,x,y);
  b.castTimer=b.enraged?3:4;
  b.casts=(b.casts??0)+1;
  if(nightmare(run.floor))zone(run,h,'rift',1.1,1.8,8+nightmare(run.floor)*2);
  switch(type.id){
    case 0:if(b.casts<=2)helper(run,'royal',pos(1,0),10);break;
    case 1:if(b.casts<=3)helper(run,'egg',pos(-1,0),9,{timer:2});break;
    case 2:zone(run,h,'poison',.8,1.7,4);break;
    case 3:feed(run,b,flash);break;
    case 4:zone(run,h,'slam',1,2,9);b.open=1.5;break;
    case 5:zone(run,h,'fire',.85,b.inherited?2.4:1.5,8);break;
    case 6:zone(run,h,'ice',.65,2,0);break;
    case 7:b.reflect=1;break;
    case 8:{
      const die=b.die??1+Math.floor(random()*6);
      b.die=null;
      flash(run,b,'d6 '+die,'#ffcf64');
      if(die===1)b.open=2;
      if(die===2)helper(run,'spawn',pos(1,0),18);
      if(die===3)h.chill=2;
      if(die===4)zone(run,h,'fire',.6,2,10);
      if(die===5)b.reflect=1;
      if(die===6)hurtHero(run,16,b);
      break;
    }
    case 9:zone(run,h,b.stage===0?'poison':'fire',.8,2,10);
      if(b.transformed)run.defense-=Math.floor(run.defense*.15);break;
  }
}
