// Original 24px icons. Draw only when a gear menu opens or changes.
const colors = {
  iron:['#596489','#9cafd0','#e7f7ff'],scale:['#226061','#44ada0','#b7ffcf'],
  steel:['#3e5078','#8aadd6','#e0f1ff'],berserker:['#8c352c','#e37140','#ffca69'],
  precision:['#247778','#56ebc1','#ebffed'],might:['#aa344b','#ff6870','#fff4ba'],
  oath:['#987042','#ffd574','#ffffd4'],ember:['#a33430','#ff6c27','#ffe084'],
  blood:['#702034','#dc3a40','#ffab79'],fang:['#265f51','#49e7a0','#befcc5'],
  vow:['#483585','#9b7deb','#ffdf89'],cinder:['#932e34','#e35926','#ffb85b'],
  war:['#79432f','#d18844','#ffe4a4'],bone:['#594498','#a885e4','#cfffc5'],
  'amazon-iron':['#794129','#d48943','#ffdf8d'],'necromancer-iron':['#644994','#b891ec','#fcdeff']
};
export function drawItem(canvas,id) {
  const ctx=canvas.getContext('2d');
  const [dark,mid,light]=colors[id] ?? colors.iron;
  const ink='#0c0c1a',gold='#ffca69',wood='#a76140';
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const dot=(x,y,c)=>rect(x,y,1,1,c);
  const bar=(x,y,w,h,c)=>{rect(x-1,y-1,w+2,h+2,ink);rect(x,y,w,h,c)};
  const mirror=(x,y,w,h,c)=>{rect(x,y,w,h,c);rect(24-x-w,y,w,h,c)};
  const jewel=(x,y,c)=>{bar(x-1,y-1,3,3,c);dot(x-1,y-1,'#fffbdc')};
  ctx.clearRect(0,0,24,24);
  if (id==='iron'||id==='scale') {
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
    for(let i=0;i<15;i++){rect(3+i,19-i,3,3,wood);dot(3+i,19-i,gold)}
    for(let j=0;j<12;j++){
      const w=Math.round(Math.sin(j*Math.PI/11)*4);
      rect(8-w,3+j,6+w,1,dark);rect(7-w,3+j,3,1,mid);rect(6-w,3+j,1,1,light);
      if(id==='blood'){rect(15,3+j,3+w,1,mid);rect(18+w,3+j,1,1,light)}
    }
    rect(11,7,4,3,wood);jewel(14,8,gold);
  } else if(id==='fang'||id==='necromancer-iron') {
    for(let j=0;j<15;j++){rect(5+Math.floor(j/2),20-j,3,2,wood);dot(5+Math.floor(j/2),20-j,gold)}
    bar(10,8,9,3,dark);
    rect(9,4,2,6,gold);rect(18,4,2,6,gold);rect(12,3,5,5,mid);rect(13,2,3,6,light);
    if(id==='fang'){rect(11,5,7,5,'#d8edbd');rect(12,7,2,2,ink);rect(15,7,2,2,ink);rect(13,10,3,2,light)}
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
}
