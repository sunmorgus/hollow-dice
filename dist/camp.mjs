// The fixed map is painted on camp entry; ambient motion is a separate canvas.
// Building footprints match the percentage hit areas in style.css.
export const CAMP_HEROES = [
  {id:"knight",x:70,y:191}, {id:"amazon",x:89,y:170},
  {id:"barbarian",x:120,y:148}, {id:"necromancer",x:151,y:170},
  {id:"druid",x:170,y:191},
];

export function drawClearing(ctx,pet) {
  const ink='#151326',wood='#67383a',oak='#b46641',sun='#ffd17b',cream='#fff4b4';
  let seed=141;
  const rand=n=>Math.floor(((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)*n);
  function box(x,y,w,h,c) {
    ctx.fillStyle=c;
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function oval(x,y,w,h,c) {
    for(let i=-h;i<=h;i++) {
      const r=Math.round(w*Math.sqrt(1-i*i/(h*h)));
      box(x-r,y+i,r*2+1,1,c);
    }
  }
  function line(x,y,u,v,c,size=1) {
    const n=Math.max(Math.abs(u-x),Math.abs(v-y),1);
    for(let i=0;i<=n;i++) box(x+(u-x)*i/n,y+(v-y)*i/n,size,size,c);
  }
  function glow(x,y,r) {
    for(let i=r;i>1;i-=3) oval(x,y,i,i,'#ff992713');
  }
  function lantern(x,y) {
    glow(x,y,13);
    box(x-3,y-4,7,9,ink);box(x-2,y-3,5,6,'#d46329');
    box(x-1,y-2,3,4,cream);box(x-1,y-5,3,1,oak);
  }
  function pine(x,y,h) {
    box(x-2,y-h,5,h,ink);
    for(let j=0;j<4;j++) {
      const top=y-h+j*h*.18;
      const layers=5+j;
      for(let k=0;k<layers;k++) {
        const r=Math.round((k+1)*h/32);
        box(x-r,top+k*2,2*r+1,4,ink);
        box(x-r+1,top+k*2,2*r-1,2,k<2?'#345054':'#1c343f');
        box(x-r+1,top+k*2,Math.max(1,r-1),1,'#36585a');
      }
    }
  }
  // Dusk skyline and the wooded perimeter.
  box(0,0,240,352,'#23383c');
  ['#18182f','#2d2444','#493358','#79415d','#ae5856','#e5865c'].forEach((c,i)=>box(0,7*i,240,7,c));
  for(let i=0;i<74;i++) box(rand(240),rand(29),1,1,i%3?sun:cream);
  oval(181,18,11,11,sun);oval(177,14,10,10,'#493358');
  for(let x=0;x<240;x++) {
    const y=23+Math.floor(Math.abs((x+9)%51-26)*.78);
    box(x,y,1,53-y,'#392d49');
  }
  for(let x=-5;x<250;x+=6) pine(x,60+rand(12),27+rand(16));
  for(let y=60;y<353;y+=9) for(const x of [rand(23),239-rand(23)]) pine(x,y,32+rand(22));
  for(let i=0;i<1850;i++) {
    const x=rand(240),y=58+rand(294);
    box(x,y,1+rand(4),1,['#365348','#192738','#293f48','#406050'][rand(4)]);
  }
  // Well-worn paths meet in a ring of flagstones.
  for(const [u,v] of [[120,65],[48,134],[193,134],[48,265],[193,265],[120,348]]) {
    for(let i=0;i<=100;i++) {
      const x=120+(u-120)*i/100,y=178+(v-178)*i/100;
      oval(x,y,9+rand(4),6,'#45343f');
    }
    for(let i=0;i<350;i++) {
      const t=rand(100)/100;
      box(120+(u-120)*t+rand(21)-11,178+(v-178)*t+rand(14)-7,1+rand(4),1,rand(2)?'#80534b':'#583e40');
    }
  }
  oval(120,178,57,30,'#46313a');oval(120,178,51,27,'#644039');
  for(let i=0;i<260;i++) {
    const t=rand(360)*Math.PI/180,r=rand(46);
    box(120+Math.sin(t)*r,178+Math.cos(t)*r*.55,3,1,rand(2)?'#875544':'#503340');
  }
  for(let i=0;i<28;i++) {
    const a=i*Math.PI/14,x=120+Math.cos(a)*54,y=178+Math.sin(a)*28;
    oval(x,y,4,2,ink);box(x-3,y-1,7,2,'#79605a');
  }
  for(let i=0;i<52;i++){
    const x=rand(240),y=70+rand(215);
    if(Math.abs(x-120)<55) continue;
    box(x,y,1,3,'#668462');box(x-1,y-1,3,2,rand(2)?'#b97a96':'#ffb25f');
  }
  function flag(x,y) {
    box(x-1,y,2,20,ink);box(x,y,1,19,oak);
    box(x-1,y-1,3,3,sun);
  }
  function tent(x,y,royal) {
    const colors=royal ? ['#512d61','#85468a','#d490ad','#ce8456'] : ['#853539','#c75432','#ef8544','#f4b95c'];
    oval(x,y,42,6,ink);
    flag(x,y-54);
    for(const side of [-1,1]) {
      line(x,y-39,x+side*43,y,'#cb9066');
      box(x+side*43-1,y-4,3,7,wood);
    }
    for(let j=0;j<=40;j++) {
      const w=Math.floor(j*.78+j*j*.003);
      const top=y-40+j;
      box(x-w-2,top,2*w+5,2,ink);
      box(x-w,top,w*2+1,1,colors[0]);
      box(x-w,top,w,1,colors[1]);
      for(let k=-3;k<=3;k++) {
        const u=Math.round(w*k/4);
        box(x+u,top,royal?Math.ceil(w/8):2,1,colors[k%2?2:3]);
      }
      if(j>=11) {
        const door=Math.floor((j-11)*.5);
        box(x-door-2,top,2*door+5,1,sun);
        box(x-door,top,2*door+1,1,ink);
        if(j>20) box(x-door+2,top,door-2,1,'#78333a');
      }
    }
    box(x-35,y,71,3,ink);
    for(const side of [-1,1]) lantern(x+side*27,y-7);
    if(royal) {
      box(x-7,y-30,15,15,ink);box(x-6,y-29,13,13,'#452c59');
      // Branching skill tree on the purple tent.
      box(x-1,y-23,3,6,sun);
      box(x-4,y-24,9,2,sun);
      for(const u of [-4,4]) box(x+u-1,y-27,3,4,cream);
      box(x-1,y-28,3,4,'#91ffcd');
    } else {
      box(x-5,y-31,11,11,ink);box(x-4,y-30,9,9,'#377485');
      box(x-1,y-30,3,10,sun);box(x-4,y-27,9,2,sun);
    }
  }
  function lodge(x,y,kennel) {
    oval(x,y,40,6,ink);
    box(x-32,y-33,65,35,ink);
    for(let i=0;i<8;i++){
      box(x-30,y-32+4*i,61,3,i%2?wood:'#884537');
      box(x-29,y-32+4*i,60,1,oak);
    }
    if(!kennel) {
      box(x-25,y-56,12,29,ink);box(x-23,y-54,8,23,'#796274');
      for(let j=0;j<5;j++) box(x-24,y-53+j*4,10,1,'#413549');
    }
    for(let j=0;j<=24;j++) {
      const w=1+Math.floor(j*1.5);
      box(x-w-2,y-53+j,w*2+5,4,ink);
      box(x-w,y-53+j,w*2+1,1,kennel?'#26525a':'#6b303b');
      if(j%5===0) box(x-w,y-53+j,2*w+1,1,kennel?'#508885':'#ae5040');
      for(let k=-w+4;k<w;k+=9) box(x+k,y-53+j,2,1,kennel?'#39716c':'#934041');
      box(x-w,y-53+j,3,1,kennel?'#94c2a2':'#ee9053');
      box(x+w-2,y-53+j,3,1,kennel?'#618e83':'#b46144');
    }
    for(const side of [-1,1]) {
      const u=x+side*24;
      box(u-5,y-22,11,14,ink);box(u-4,y-20,9,10,sun);
      box(u,y-20,1,10,wood);box(u-4,y-16,9,1,wood);
      box(u-7,y-9,15,2,oak);glow(u,y-15,11);
    }
    oval(x,y-15,13,11,ink);box(x-13,y-15,27,16,ink);
    if(kennel) {
      box(x-8,y-38,17,4,cream);
      for(const side of [-1,1]) for(const j of [0,4]) oval(x+side*8,y-38+j,2,2,cream);
      oval(x,y-1,9,3,'#ad5644');oval(x,y-3,7,2,'#ffbc63');
      for(let i=0;i<4;i++) box(x+13+5*i,y-7,3,10,oak);
      box(x+12,y-4,21,2,sun);
    } else {
      for(let i=0;i<3;i++) oval(x,y-8,11-i*3,7-i,'#e34720');
      for(let i=0;i<5;i++) box(x-8+i*4,y-11-rand(7),3,15,i%2?sun:'#ff872b');
      glow(x,y-10,24);
      box(x-12,y-5,25,6,'#443547');
      box(x-12,y-16,25,5,ink);box(x-8,y-11,14,7,ink);
      box(x-13,y-17,27,2,'#b2b1bb');box(x-7,y-11,11,2,'#716378');
      line(x+2,y-20,x+13,y-39,oak,3);
      line(x+6,y-40,x+15,y-35,'#eee2cb',5);
    }
  }
  function greenhouse(x,y) {
    oval(x,y,40,6,ink);
    for(let j=0;j<49;j++) {
      const w=Math.min(32,Math.round(j*1.55));
      box(x-w-2,y-49+j,w*2+5,3,ink);
      box(x-w,y-49+j,w*2+1,1,j<22?'#589493':'#285665');
      if(j<22) box(x-w,y-49+j,3,1,'#c0e6c2');
      for(let k=-3;k<=3;k++) box(x+Math.round(k*w/3),y-49+j,2,1,'#a18d64');
    }
    for(let i=0;i<50;i++){
      const u=x+rand(57)-28,v=y-rand(14)-4;
      box(u,v,2,5,'#528b4b');box(u-1,v,3,2,rand(3)?'#96bc63':'#f18b89');
    }
    for(const v of [-27,-16,-3]) box(x-34,y+v,69,3,wood);
    box(x-10,y-24,21,24,ink);box(x-8,y-22,17,20,'#296462');
    box(x-3,y-38,7,9,cream);oval(x,y-27,7,7,cream);oval(x,y-26,5,4,'#9e55ab');
    box(x-4,y-39,9,2,oak);lantern(x-15,y-15);
  }
  // Nathan's log cabin sits at the south end of the central path.
  function gamblingCabin(x,y) {
    oval(x,y,39,7,ink);
    // Stone foundation, stacked horizontal logs, and pale cut log ends.
    box(x-31,y-33,63,34,ink);
    box(x-30,y-4,61,5,'#68606b');
    for(let i=0;i<7;i++) {
      const v=y-33+i*4;
      box(x-30,v,61,3,i%2?'#8b5540':'#ac7149');
      box(x-28,v,57,1,'#d49560');
      for(const side of [-1,1]) {
        const u=x+side*30;
        box(u-2,v,5,4,'#5b3535');box(u-1,v,3,3,'#e1a56c');
        box(u,v+1,1,1,'#9c6448');
      }
      box(x-17+(i%3)*10,v+2,7,1,'#82503b');
    }
    // Tall masonry chimney, a gabled shingle roof, and a broad eave.
    box(x+22,y-58,11,26,ink);box(x+24,y-56,7,23,'#75606c');
    for(let i=0;i<5;i++) box(x+23,y-55+i*4,9,1,'#493c4b');
    box(x+20,y-59,15,4,'#413847');box(x+21,y-59,13,1,'#a08788');
    for(let i=0;i<=24;i++) {
      const w=2+Math.floor(i*1.4),v=y-55+i;
      box(x-w-2,v,w*2+5,3,ink);
      box(x-w,v,w*2+1,1,i%5===0?'#826b91':'#523b64');
      box(x-w,v,3,1,'#b18baf');box(x+w-2,v,3,1,'#3c294e');
      for(let j=-w+5+(i%5===0?0:3);j<w;j+=8) box(x+j,v,1,1,'#6a537c');
    }
    box(x-36,y-31,73,3,ink);box(x-34,y-31,69,1,'#c38a67');
    // Ivory dice sign on the blue-purple gable.
    box(x-12,y-46,25,12,ink);box(x-11,y-45,23,10,'#733f4d');
    for(const [u,face] of [[x-8,2],[x+2,3]]) {
      box(u,y-44,7,7,'#ecd5a5');box(u+1,y-43,1,1,ink);box(u+5,y-39,1,1,ink);
      if(face===3) box(u+3,y-41,1,1,ink);
    }
    // Warm windows, a planked door, and entrance steps.
    for(const side of [-1,1]) {
      const u=x+side*19;
      box(u-6,y-25,13,16,ink);box(u-4,y-23,9,11,sun);
      box(u,y-23,1,11,wood);box(u-4,y-18,9,1,wood);
      box(u-7,y-10,15,2,'#d49b65');glow(u,y-17,11);
    }
    box(x-9,y-26,19,27,ink);box(x-7,y-24,15,23,'#58384a');
    for(let i=0;i<3;i++) box(x-6+i*5,y-23,1,21,'#8c5f68');
    box(x-7,y-5,15,1,'#ae805d');box(x+4,y-12,2,2,sun);
    box(x-11,y,23,3,'#795748');box(x-14,y+3,29,3,'#ac7956');
    lantern(x-29,y-11);lantern(x+29,y-11);
  }
  tent(120,68,false);
  lodge(48,135,false);lodge(192,135,true);
  tent(48,265,true);greenhouse(192,265);
  gamblingCabin(120,324);
  for(const x of [83,157]) {
    box(x,104,3,17,wood);lantern(x+1,103);
    box(x,260,3,17,wood);lantern(x+1,259);
  }
  for(const x of [0,17,33,207,223,239]) pine(x,360,25+rand(14));
  // Ring of stones around the fire, flanked by the current party.
  glow(120,179,34);
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    oval(120+Math.cos(a)*13,183+Math.sin(a)*5,3,2,'#a47b65');
  }
  // Charred logs remain fixed while the flames and embers dance above.
  line(111,180,129,184,'#30222b',3);
  line(110,184,127,180,'#6f4435',3);
  box(110,184,4,2,'#a9734a');box(127,183,3,2,'#a9734a');
  for(const {x,y} of CAMP_HEROES) oval(x,y,11,3,ink);
  oval(218,151,10,3,ink);
  ctx.drawImage(pet,218-Math.floor(pet.width/2),151-pet.height);
}


// Pixel-aligned ambient art, deliberately separate from the expensive map paint.
// t is elapsed seconds since the camp was entered; no gameplay state or RNG.
export function drawCampAmbient(ctx,elapsed=0) {
  // Let the campsite breathe: keep the paint cadence but slow ambient motion.
  const t=elapsed*.7;
  ctx.clearRect(0,0,240,352);
  ctx.imageSmoothingEnabled=false;
  const box=(x,y,w,h,c)=>{
    if (w<=0 || h<=0) return;
    ctx.fillStyle=c;
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  };
  const oval=(x,y,w,h,c)=>{
    for (let i=-h;i<=h;i++) {
      const r=Math.round(w*Math.sqrt(1-i*i/(h*h)));
      box(x-r,y+i,2*r+1,1,c);
    }
  };

  let daylight=0;
  const dayNightStart=8*60,phaseDuration=12*60,transitionDuration=60;
  if(elapsed>=dayNightStart) {
    const cycleTime=elapsed-dayNightStart;
    const phase=Math.floor(cycleTime/phaseDuration);
    const from=phase===0?0:phase%2===1?1:-.7;
    const to=phase%2===0?1:-.7;
    const progress=Math.min(1,(cycleTime%phaseDuration)/transitionDuration);
    const eased=progress*progress*(3-2*progress);
    daylight=from+(to-from)*eased;
  }
  if(daylight>0) {
    box(0,0,240,352,`rgba(255, 225, 175, ${(daylight*.14).toFixed(3)})`);
    box(0,0,240,24,`rgba(107, 181, 197, ${(daylight*.92).toFixed(3)})`);
    oval(180,14,8,8,`rgba(255, 216, 112, ${daylight.toFixed(3)})`);
  } else if(daylight<0) {
    box(0,0,240,352,`rgba(11, 24, 58, ${(-daylight*.38).toFixed(3)})`);
  }

  // A wispy cloud crosses the upper sky, followed by a quiet interval.
  const cloudTime=(t+1)%39;
  if (cloudTime>=5 && cloudTime<22) {
    const x=-52+(cloudTime-5)*18;
    const y=8;
    for (const [dx,dy,w,h] of [[0,3,15,2],[10,0,11,3],[23,2,14,3],[37,4,9,1]]) {
      oval(x+dx,y+dy,w,h,'#51445fba');
    }
    box(x-9,y+3,30,1,'#8e758b75');
    box(x+6,y-1,16,1,'#b296a15a');
    box(x+21,y+4,17,1,'#8e758b75');
  }

  // Two cloth flags wave independently; their poles belong to the map.
  for (const [x,y,c,edge,phase] of [[120,14,'#e45830','#ff9556',0],[48,211,'#da789e','#ffc0c2',1.4]]) {
    for (let i=0;i<15;i++) {
      const wave=Math.round(Math.sin(i*.48-t*4+phase)*Math.min(2.5,i*.3));
      const h=i>9 ? 6-Math.min(i-9,4) : 7;
      box(x+1+i,y+1+wave,1,h,c);
      if (i%3!==2) box(x+1+i,y+1+wave,1,1,edge);
    }
  }

  // Aiden’s chimney: small translucent puffs rise, spread and drift off.
  for (let i=0;i<6;i++) {
    const p=(t*.36+i/6)%1;
    const x=28+p*17+Math.sin(p*6+i)*2;
    const y=76-p*35;
    const r=2+Math.floor(p*5);
    const opacity=Math.round((1-p)*174).toString(16).padStart(2,'0');
    oval(x,y,r,Math.max(1,Math.floor(r*.58)), '#c3a4b5'+opacity);
    if (p<.7) box(x-Math.floor(r/2),y-1,r,1,'#e0c6cd'+opacity);
  }

  // Nathan's chimney smoke rises above his cabin.
  for (let i=0;i<5;i++) {
    const p=(t*.33+i/5)%1;
    const x=147+p*12+Math.sin(p*6+i)*2,y=263-p*22;
    const r=2+Math.floor(p*4);
    const opacity=Math.round((1-p)*132).toString(16).padStart(2,'0');
    oval(x,y,r,Math.max(1,Math.floor(r*.58)),'#c3a4b5'+opacity);
  }
  // Warm, staggered pulses from the lanterns and lodge windows.
  const lamps=[[93,61],[147,61],[21,258],[75,258],[177,250],
    [84,103],[158,103],[84,259],[158,259],[91,313],[149,313]];
  const windows=[[24,120],[72,120],[168,120],[216,120],[101,307],[139,307]];
  for (const [i,[x,y]] of [...lamps,...windows].entries()) {
    const pulse=(Math.sin(t*2.6+i*1.79)+1)/2;
    const r=5+Math.round(pulse*4);
    oval(x,y,r,r,'#ffae2710');
    oval(x,y,r-2,r-2,'#ffbb3820');
    if (i<lamps.length) box(x-1,y-2,3,4,pulse>.48?'#fff9c4':'#ffd17b');
    else box(x-3,y-4,2,3,pulse>.48?'#ffe2a0':'#ffc16c');
  }

  // A low-resolution log fire: three flickering tongues and rising embers.
  const firePulse=(Math.sin(t*4.3)+1)/2;
  const r=18+Math.round(firePulse*4);
  oval(120,176,r,Math.round(r*.65),'#ff7c1e13');
  oval(120,177,r-5,Math.round((r-5)*.62),'#ff9a2031');
  for (let j=0;j<3;j++) {
    const x=113+j*7;
    const h=(j===1?23:14)+Math.round(Math.sin(t*9+j*2.1)*2);
    for (let k=0;k<h;k++) {
      const w=Math.floor((h-k)*.32);
      const lean=Math.round(Math.sin(k*.35+t*5+j)*Math.min(2,k*.15));
      const color=k<h*.34?'#fff4b4':k<h*.66?'#ffb52c':'#e85321';
      box(x-w+lean,181-k,2*w+1,1,color);
    }
  }
  for (let i=0;i<7;i++) {
    const p=(t*.65+i*.143)%1;
    const x=111+i*3+Math.sin(p*8+i)*3;
    const y=163-p*24;
    const opacity=Math.round((1-p)*220).toString(16).padStart(2,'0');
    box(x,y,1,p<.4?2:1,'#ffd17b'+opacity);
  }
}
