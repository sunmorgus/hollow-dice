// Original 24px icons. Draw only when a gear menu opens or changes.
const colors = {
  sun:['#b15329','#ffb739','#fff4ac'],jade:['#137360','#41d586','#d0ffba'],
  ruby:['#8f163d','#ff3762','#ffbe9a'],ice:['#395bb0','#60ceff','#deffff'],
  violet:['#612baa','#b971fe','#f9d3ff'],copper:['#873f30','#dd8052','#ffdaad'],
  night:['#302d67','#5865b9','#abffea'],
  iron:['#596489','#9cafd0','#e7f7ff'],scale:['#226061','#44ada0','#b7ffcf'],
  steel:['#3e5078','#8aadd6','#e0f1ff'],berserker:['#8c352c','#e37140','#ffca69'],
  precision:['#247778','#56ebc1','#ebffed'],might:['#aa344b','#ff6870','#fff4ba'],
  oath:['#987042','#ffd574','#ffffd4'],ember:['#a33430','#ff6c27','#ffe084'],
  blood:['#702034','#dc3a40','#ffab79'],fang:['#265f51','#49e7a0','#befcc5'],
  vow:['#483585','#9b7deb','#ffdf89'],cinder:['#932e34','#e35926','#ffb85b'],
  war:['#79432f','#d18844','#ffe4a4'],bone:['#594498','#a885e4','#cfffc5'],
  'druid-iron':['#50743c','#8ac260','#e7ffb4'],'amazon-iron':['#794129','#d48943','#ffdf8d'],'necromancer-iron':['#644994','#b891ec','#fcdeff']
};
export function drawItem(canvas,id,art) {
  if (art) id = art.shape;
  const ctx=canvas.getContext('2d');
  const [dark,mid,light]=colors[art?.palette ?? id] ?? colors.iron;
  const ink='#0c0c1a',gold='#ffca69',wood='#a76140';
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const dot=(x,y,c)=>rect(x,y,1,1,c);
  const bar=(x,y,w,h,c)=>{rect(x-1,y-1,w+2,h+2,ink);rect(x,y,w,h,c)};
  const mirror=(x,y,w,h,c)=>{rect(x,y,w,h,c);rect(24-x-w,y,w,h,c)};
  const jewel=(x,y,c)=>{bar(x-1,y-1,3,3,c);dot(x-1,y-1,'#fffbdc')};
  ctx.clearRect(0,0,24,24);
  if (id==='shield') {
    for(let y=3;y<=21;y++){
      const w=9-Math.max(0,Math.floor((y-12)*.9));
      rect(11-w,y,2*w+2,1,ink);
      rect(12-w,y,2*w,1,gold);
      if(y>4 && w>2) rect(14-w,y,2*w-4,1,dark);
      if(y>4 && w>3) rect(14-w,y,w-2,1,mid);
    }
    mirror(5,5,2,2,light);jewel(12,11,light);
  } else if(id==='focus') {
    for(let y=3;y<=20;y++){
      const w=Math.max(2,7-Math.floor(Math.abs(11-y)*.65));
      rect(11-w,y,2*w+2,1,ink);rect(12-w,y,2*w,1,dark);
      if(y>4&&y<19)rect(12-w,y,w+1,1,mid);
    }
    jewel(11,9,light);if(art?.detail==='twin') jewel(15,15,light);
  } else if(id==='druid-iron') {
    for(let j=0;j<17;j++)bar(4+Math.floor(j*.65),20-j,2,2,wood);
    bar(12,4,7,6,dark);jewel(15,6,light);
    rect(10,3,3,4,mid);rect(18,1,3,6,mid);rect(19,2,2,3,light);
  } else if(id==='tome'||id==='quiver') {
    if(id==='tome') {
      bar(4,3,16,17,dark);bar(5,17,15,4,'#f5d5a0');
      bar(4,3,16,14,mid);rect(5,3,3,14,dark);
      for(const y of [5,14])rect(4,y,4,2,gold);
      rect(10,18,8,1,'#ab7651');rect(14,19,2,4,mid);
    } else {
      for(const x of [7,12,17]){
        bar(x,3,1,10,wood);rect(x-1,x===12?1:3,3,4,mid);rect(x,x===12?1:3,1,4,light);
      }
      bar(6,9,13,12,dark);rect(8,10,5,11,mid);bar(5,8,15,2,gold);
      rect(7,20,11,2,gold);
    }
    jewel(13,id==='tome'?10:15,light);
    if(art.detail==='twin') mirror(2,11,3,3,light);
    return;
  } else if(id==='hatchet'){
    for(let j=0;j<16;j++) bar(4+Math.floor(j*.65),20-j,2,2,wood);
    bar(8,5,12,5,mid);bar(6,3,6,8,dark);rect(5,3,3,9,light);
    rect(4,5,2,5,mid);jewel(14,7,gold);
  } else if (id==='iron'||id==='scale') {
    bar(6,6,12,13,dark);bar(7,18,10,2,gold);
    mirror(3,5,6,5,mid);mirror(4,4,4,2,light);mirror(3,9,5,2,dark);
    rect(9,5,6,3,ink);rect(10,8,4,1,gold);
    mirror(7,10,4,6,mid);mirror(8,10,3,2,light);
    if (id==='scale') for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      const x=6+4*i+j%2;rect(x,10+j*3,3,2,mid);rect(x,11+j*3,3,1,light);dot(x+1,12+j*3,dark);
    }
    jewel(12,17,id==='iron'?'#fd804f':'#67f4cd');
  } else if (id==='precision'||id==='might') {
    for(let y=7;y<22;y++)for(let x=4;x<20;x++){
      const r=Math.hypot(x-11.5,y-14);
      if(r<7.7 && r>4)dot(x,y,r>7||r<4.6?ink:x<10?'#ffedaa':x>15?'#b86633':gold);
    }
    if(id==='might'){bar(6,6,12,4,gold);bar(8,4,8,7,dark);rect(9,5,6,5,mid);rect(9,5,3,2,light)}
    else for(let j=-4;j<=4;j++){const w=4-Math.abs(j);rect(11-w,6+j,2*w+2,1,j<0?light:j<2?mid:dark)}
  } else if(id==='oath'||id==='knight-iron') {
    for(let i=0;i<17;i++){rect(3+i,19-i,3,3,ink);rect(4+i,19-i,2,2,i<5?wood:mid)}
    for(let i=0;i<10;i++){rect(9+i,12-i,3,3,dark);rect(9+i,12-i,2,2,light);dot(10+i,13-i,mid)}
    for(let i=0;i<9;i++)rect(4+i,11+i,2,2,gold);
    jewel(9,16,id==='oath'?'#48dfa6':'#618ddb');bar(2,20,3,2,gold);
    if(id==='oath') {rect(12,3,1,5,light);rect(10,5,5,1,light)}
  } else if(id==='ember'||id==='amazon-iron') {
    for(let j=0;j<19;j++){
      const x=5+Math.round(9*Math.sin(j*Math.PI/18));
      rect(x,j+3,3,1,dark);rect(x,j+2,2,1,mid);dot(x,j+2,light);dot(5,2+j,'#d7c4ac');
    }
    rect(2,11,18,2,wood);rect(2,11,17,1,gold);
    for(let i=0;i<4;i++) rect(17+i,8+i,1,8-i*2,id==='ember'?mid:light);
    if(id==='ember'){rect(16,9,4,5,mid);rect(17,10,4,3,light);rect(14,6,2,3,mid);dot(18,5,gold)}
  } else if(id==='blood'||id==='barbarian-iron') {
    // The socket, grip and pommel share the same vertical centerline.
    const twin=id==='blood', x=twin ? 12 : 14;
    bar(x-1,3,3,19,wood);
    rect(x-1,4,1,17,'#e29a54');
    for (const y of [14,17]) rect(x-1,y,3,1,'#743b30');
    bar(x-2,21,5,2,dark);rect(x-1,21,3,1,gold);
    for(const side of twin ? [-1,1] : [-1]){
      for(let j=0;j<12;j++){
        const w=Math.round(Math.sin(j*Math.PI/11)*4);
        const edge=x+side*(6+w);
        rect(side<0 ? edge : x,3+j,7+w,1,dark);
        rect(side<0 ? edge : edge-3,3+j,4,1,mid);
        dot(edge,3+j,light);
      }
      if(art?.detail==='spike') rect(x+side*7,2,2,6,light);
      if(art?.detail==='fangs') {
        rect(x-8,13,3,4,light);rect(x-7,17,1,2,light);
      }
    }
    if(!twin) {
      bar(x+1,6,5,5,dark);rect(x+4,6,2,5,mid);
      rect(x+5,6,1,2,light);
    }
    if(art?.detail==='guard') rect(x-9,7,3,3,gold);
    if(art?.detail==='bolt') for(let j=0;j<4;j++) rect(8-j,4+2*j,2,3,gold);
    if (art?.pattern!==undefined) {
      for(let n=0;n<=art.pattern;n++) rect(x-5-n,6+n,2,2,light);
      if (art.pattern===3) mirror(2,2,3,5,mid);
    }
    bar(x-2,5,5,7,dark);jewel(x,8,gold);
    return;
  } else if(id==='fang'||id==='necromancer-iron') {
    for(let j=0;j<15;j++){rect(5+Math.floor(j/2),20-j,3,2,wood);dot(5+Math.floor(j/2),20-j,gold)}
    bar(10,8,9,3,dark);
    rect(9,4,2,6,gold);rect(18,4,2,6,gold);rect(12,3,5,5,mid);rect(13,2,3,6,light);
    if(id==='fang'){rect(11,5,7,5,'#d8edbd');rect(12,7,2,2,ink);rect(15,7,2,2,ink);rect(13,10,3,2,light)}
  } else if(id==='karl') {
    bar(11,5,3,17,dark);
    rect(12,4,1,18,light);
    rect(9,3,7,2,mid);
    rect(11,2,3,4,gold);
    rect(7,8,10,3,dark);
    rect(8,9,8,1,mid);
    rect(10,12,5,3,wood);
    rect(11,15,3,6,dark);
    jewel(12,6,'#d7b1ff');
    rect(9,5,2,2,'#ff3762');
  } else {
    const hood=id==='cinder';
    bar(5,7,14,11,dark);rect(7,5,10,10,mid);rect(9,4,6,3,light);
    mirror(5,9,3,11,mid);rect(7,11,10,6,ink);mirror(8,13,3,1,hood?gold:light);
    if(hood){rect(10,2,4,3,mid);mirror(3,17,6,4,dark);rect(9,18,6,3,mid)}
    else if(id==='bone'){mirror(5,3,2,8,light);rect(11,2,2,9,light);rect(6,8,12,3,mid);jewel(12,9,'#6affad');mirror(8,16,3,2,light)}
    else {
      rect(5,9,14,2,light);rect(11,10,2,8,mid);mirror(7,16,2,4,dark);
      if(id==='war'||id==='berserker'){
        mirror(3,7,4,4,gold);mirror(2,4,3,5,'#ffe7b5');mirror(1,2,2,4,'#fff4ce');
        if(id==='war'){rect(10,1,4,8,'#d83c36');rect(11,1,2,5,'#ff8a40')}
      }
      if(id==='vow'){rect(10,2,4,9,gold);jewel(12,9,mid)}
    }
  }

  if (!art) return;
  if (art.pattern!==undefined) {
    const trim=[light,gold,mid,'#fd987a','#70f7ba','#eab9ff'][art.pattern];
    mirror(6,8,2,2,trim);
    if(art.pattern%2) mirror(5,9,2,2,trim);
  }
  const accent = art.palette==='sun' ? '#e75734' : gold;
  switch (art.detail) {
    case 'guard': mirror(3,9,3,3,accent);rect(7,16,4,2,light);break;
    case 'thorn': for (let j=0;j<3;j++) rect(7+j*3,10-j*2,2,4,light);break;
    case 'cross': rect(11,9,2,9,light);rect(8,11,8,2,light);dot(11,12,accent);break;
    case 'barb': mirror(5,3,2,3,light);mirror(7,2,3,2,mid);break;
    case 'fletch': for(const y of [8,14]) {rect(2,y,6,1,light);rect(2,y-1,2,3,mid)}break;
    case 'spike': mirror(3,3,2,7,light);mirror(5,5,2,4,mid);break;
    case 'fangs': mirror(6,13,3,4,light);mirror(7,17,1,3,light);break;
    case 'bolt': for(let j=0;j<5;j++) rect(14-j,4+j*2,3,3,accent);rect(10,10,6,2,light);break;
    case 'flame': rect(10,8,5,6,'#f43b26');rect(11,5,2,5,'#ff742e');rect(11,10,3,4,gold);break;
    case 'moon': rect(13,2,7,7,light);rect(15,1,6,6,ink);break;
    case 'wings': for(let j=0;j<3;j++) mirror(1+j,4+j*2,6,2,j===1?mid:light);break;
    case 'web': for(let j=0;j<5;j++) mirror(7+j,8+j,1,6,light);break;
    case 'belt': rect(6,14,12,3,wood);jewel(12,15,accent);break;
    case 'bone': bar(9,9,6,5,'#efe7bd');mirror(10,11,1,2,ink);rect(10,14,4,2,light);break;
    case 'feather': for(let j=0;j<5;j++)rect(14+j,7-j,3,2,light);break;
    case 'dice': bar(9,4,6,6,light);dot(10,5,ink);dot(13,8,ink);break;
    case 'drop': jewel(12,15,mid);rect(11,12,2,3,light);break;
    case 'coin': bar(9,5,6,5,accent);rect(11,4,2,7,light);break;
  }
}
