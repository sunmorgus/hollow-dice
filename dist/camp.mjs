// The map is painted on camp entry, never in the dungeon animation loop.
// Building footprints match the percentage hit areas in style.css.
export function drawClearing(ctx,hero,pet) {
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
  box(0,0,240,290,'#23383c');
  ['#18182f','#2d2444','#493358','#79415d','#ae5856','#e5865c'].forEach((c,i)=>box(0,7*i,240,7,c));
  for(let i=0;i<74;i++) box(rand(240),rand(29),1,1,i%3?sun:cream);
  oval(181,18,11,11,sun);oval(177,14,10,10,'#493358');
  for(let x=0;x<240;x++) {
    const y=23+Math.floor(Math.abs((x+9)%51-26)*.78);
    box(x,y,1,53-y,'#392d49');
  }
  for(let x=-5;x<250;x+=6) pine(x,60+rand(12),27+rand(16));
  for(let y=60;y<291;y+=9) for(const x of [rand(23),239-rand(23)]) pine(x,y,32+rand(22));
  for(let i=0;i<1850;i++) {
    const x=rand(240),y=58+rand(232);
    box(x,y,1+rand(4),1,['#365348','#192738','#293f48','#406050'][rand(4)]);
  }
  // Well-worn paths meet in a ring of flagstones.
  for(const [u,v] of [[120,65],[48,134],[193,134],[48,247],[193,247],[120,296]]) {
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
  function flag(x,y,c) {
    box(x-1,y,2,20,ink);box(x,y,1,19,oak);
    for(let i=0;i<15;i++) box(x+1+i,y+1+Math.round(Math.sin(i*.4)),1,i>9?6-Math.min(i-9,4):7,c);
    box(x-1,y-1,3,3,sun);
  }
  function tent(x,y,royal) {
    const colors=royal ? ['#512d61','#85468a','#d490ad','#ce8456'] : ['#853539','#c75432','#ef8544','#f4b95c'];
    oval(x,y,42,6,ink);
    flag(x,y-54,royal?'#da789e':'#e45830');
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
      for(let j=0;j<5;j++) oval(x-20-j*2,y-60-j*4,3+j,2+j,'#c29caa75');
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
  tent(120,68,false);
  lodge(48,135,false);lodge(192,135,true);
  tent(48,247,true);greenhouse(192,247);
  for(const x of [83,157]) {
    box(x,104,3,17,wood);lantern(x+1,103);
    box(x,226,3,17,wood);lantern(x+1,225);
  }
  for(const x of [0,17,33,207,223,239]) pine(x,298,25+rand(14));
  // Ring of stones around the fire, flanked by the current party.
  glow(120,179,34);
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    oval(120+Math.cos(a)*13,183+Math.sin(a)*5,3,2,'#a47b65');
  }
  for(let j=0;j<3;j++) {
    const x=113+j*7;
    const h=j===1?25:15;
    for(let k=0;k<h;k++) {
      const w=Math.floor((h-k)*.31);
      box(x-w+Math.sin(k*.38)*2,184-k,w*2+1,1,k<h*.38?cream:k<h*.68?'#ffae29':'#e85321');
    }
  }
  for(let i=0;i<9;i++) box(111+rand(19),149+rand(16),1,2,sun);
  for(const [image,x] of [[hero,88],[pet,152]]) {
    oval(x,185,12,3,ink);
    ctx.drawImage(image,x-Math.floor(image.width/2),185-image.height);
  }
}
