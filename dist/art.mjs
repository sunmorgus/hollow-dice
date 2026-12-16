import { SIZE, attackAnimation, stairOpen } from "./game.mjs";

const shades = {
  '.': null, k: '#10191a', a: '#273638', c: '#446361', d: '#a7d5bb',
  m: '#39664a', g: '#6ca068', l: '#a7c475', o: '#c77d44',
  y: '#ffe09a', w: '#e6debf', b: '#5f517c', p: '#a080b5',
  r: '#8f444b', t: '#b67865', s: '#6e7165', f: '#74d991', j: '#bcf8a6',
};

const sprites = {
  hero: [
    '.......kkk......','......kccck.....','.....kccccck....','....kccaddck....','...kccaaddak....','..kccccaaak.....','..kkkkkkkk......',
    '.....kwykak.....','.....ktttak.....','....kccck........','...kccccck..k...','...kcdccck.kwk..','..kccddcckkwkk..','..kcccccckwk....',
    '..kcccccckk.....','.kcccccccck.....','.kcccaaccck.....','..kkk..kkk......','..kak..kak......','.kkkk..kkkk.....',
  ],
  moss: [
    '......k...........','.....kgk..........','......kgk....k....','...kk..kggkkgk....','..kgmkggggggk.....','..kgmggggggggk....',
    '.kgmgggggllgggk...','.kgglgggggggggk...','kggggkkkkkkggggk..','kgggkykggkykgggk..','kgggkkkggkkkgggk..',
    'kmgmggggggggggmk..','kmmmgkwwwwkggmmk..','.kmmmmggggmmmmk...','..kkkkmmmmkkkk....','......kkkk........',
  ],
  bat: [
    'k..............k','kkk..........kkk','kbbkk..k..k.kkbk','kppbbkkbkbbkbppk','kbbpbbbbbbbbpbbk','.kkbbbbbbbbbbkk.',
    '...kbkybbykbk...','....kbbkkbbk....','....kbwbbwbk....','.....kkkkkk.....','......kbk.......','.....kk.kk......',
  ],
  bone: [
    '......kkkk......','.....kwwwwk.....','....kwwwwwwk....','....kwkwwkwk....','....kwkwwkwk....','.....kwwwwk.....','......kswk......',
    '....kkwwwwkk....','...kwwswwswwk...','..kwwkwwwwkwwk..','..kwkswwwwskwk..','..kw..kwwk..wk..','...k.kkssk.kk...',
    '.....kwkkwk.....','.....kwkkwk.....','.....kskksk.....','....kkkkkkkk....',
  ],
  archer: [
    '.......kkkk............',
    '......ktttrk...........',
    '.....ktttrrk...oo......',
    '....ktttrrrrk..s.y.....',
    '....krrrrrrrk..s..o....',
    '....krrrrrrkk..s...o...',
    '.....kttkwk....s...y...',
    '.....kttttk...s.....o..',
    '.....kkkttkktws.....o..',
    '....krrtttttkttttwwcyoy',
    '...krrrttkkk...s....o..',
    '...krrtttrrk...s...o...',
    '...krttttrrk...s...y...',
    '...krrrrrrrk...s..o....',
    '..krrrrrrrrk...s.o.....',
    '..krrrkkrrrk...yy......',
    '..krrk..krrk...........',
    '..kkk....kkk...........',
  ],
  caller: [
    '................f.....','.....kkkk.......fff...','....kbbpk......ffjf...','...kbbppbk.....fjkjf..',
    '..kbbbpbbbk....fjkjf..','..kbbbbbbbk.....fff...','..kbbkkkbpk......o....','...kbkwkpbk......o....',
    '...kbkjjpbk......y....','...kbbwkbbk.....yo....','..kbbkkkbbbk...kwo....','..kbbwwbbpbkk.kwko....',
    '.kbbkbwwbbpbkkwkoo....','.kbbkbwwbbppbk..o.....','.kbpkbwwbbppbk..o.....','kbppkbwwbbbpbk..o.....',
    'kbppkbwbbbbppk..o.....','kbppbbbbbbbppk..o.....','kppbbbbbbbbppk..o.....','kbpbbbbbbbbpbk..o.....',
    'kkkkkkkkkkkkkk..k.....',
  ],
  king: [
    '....k..k..k.....','....kookook.....','....kyyyyyk.....','....kkkkkkk.....','...krtttttrk....','...krkttktrk....',
    '...krtykytrk....','...krrkkkrrk....','....kktttkk.....','..kkrrrrrrrkk...','.krrtororotrrk..',
    '.krrtororotrrk..','krrrtororotrrrk.','krrrtororotrrrk.','krrrtororotrrrk.','krrrkkkkkkkrrrk.','kkkk.......kkkk.',
  ],
};

const TILE = 25;
const THEME_HUES = [274,30,194,146,345];
const themes = new Map();
const floorLayers = new WeakMap();

function floorTheme(floor) {
  const band = Math.floor(floor/10);
  if (!band) return {
    shape:1,stone:['#302b3d','#3a3248','#352e43','#3c334c'],mortar:'#251f31',
    edge:'#574665',detail:'#b19378',wall:'#242737',
  };
  if (!themes.has(band)) {
    const hue = (THEME_HUES[(band-1)%THEME_HUES.length] + Math.floor((band-1)/THEME_HUES.length)*17) % 360;
    const color = (saturation,lightness) => `hsl(${hue},${saturation}%,${lightness}%)`;
    themes.set(band,{
      shape:(band-1)%3,
      stone:[19,21,23,25].map(light => color(27,light)),
      mortar:color(30,12),
      edge:color(39,33),
      detail:color(58,52),
      wall:color(28,14),
    });
  }
  return themes.get(band);
}

function drawDepthTile(box,left,top,variation,theme) {
  box(left,top,TILE,TILE,theme.stone[variation%4]);
  if (theme.shape === 0) {
    // Inlaid tiles form stepped diamonds.
    for (let row = 0; row < 9; row++) {
      const span = 2 + 2*Math.min(row,8-row);
      box(left+12-span,top+4+row*2,span*2+1,2,row%2 ? theme.edge : theme.mortar);
    }
    if (variation%5 === 0) box(left+11,top+11,3,3,theme.detail);
  } else if (theme.shape === 1) {
    // Scored sandstone sits in offset bands.
    box(left,top,TILE,2,theme.mortar);
    box(left,top+8,TILE,1,theme.mortar);
    box(left,top+17,TILE,1,theme.mortar);
    box(left+(variation%3)*7+4,top+2,1,6,theme.mortar);
    box(left+12,top+9,1,8,theme.mortar);
    box(left+5,top+18,1,7,theme.mortar);
    box(left+3,top+3,8,1,theme.edge);
    if (variation%7 === 0) box(left+15,top+13,7,2,theme.detail);
  } else {
    // Thin cracks cross uneven slabs.
    box(left,top,TILE,1,theme.edge);
    box(left,top,1,TILE,theme.mortar);
    box(left+8,top+2,1,7,theme.mortar);
    box(left+8,top+9,7,1,theme.mortar);
    box(left+14,top+10,1,8,theme.mortar);
    box(left+15,top+17,10,1,theme.mortar);
    if (variation%5 === 0) {
      box(left+4,top+12,3,8,theme.edge);
      box(left+5,top+13,1,4,theme.detail);
    }
  }
}

function terrainLayer(run) {
  const cached = floorLayers.get(run.map);
  if (cached) return cached;
  const surface = document.createElement('canvas');
  surface.width = surface.height = SIZE*TILE;
  const ctx = surface.getContext('2d');
  const theme = floorTheme(run.floor);
  function box(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  }
  const walkable = (x,y) => x >= 0 && x < SIZE && y >= 0 && y < SIZE && run.map[y*SIZE+x];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const left = x*TILE;
      const top = y*TILE;
      const variation = ((x*253+y*379+run.seed) ^ (x*y*17)) >>> 0;
      if (walkable(x,y)) {
        drawDepthTile(box,left,top,variation,theme);
        for (let i = 0; i < 6; i++) {
          const f = (variation + i*157) >>> 0;
          box(left+2+f%21,top+2+(f>>>6)%21,1+(f%2),1,i%2 ? '#ffffff0f' : '#100d1d28');
        }
        if (!walkable(x,y-1)) box(left,top,TILE,4,'#100e1e6e');
        continue;
      }
      const aboveFloor = walkable(x,y+1);
      if (!aboveFloor && !walkable(x,y-1) && !walkable(x+1,y) && !walkable(x-1,y)) continue;
      box(left,top,TILE,TILE,theme.wall);
      box(left,top,TILE,3,theme.edge);
      box(left,top+4,TILE,1,'#e0bda921');
      box(left,top+11,TILE,2,'#10121e');
      box(left+10+(variation%4),top+5,2,6,'#151523');
      box(left+4,top+13,2,10,'#151523');
      box(left,top+21,TILE,2,theme.edge);
      box(left,top+23,TILE,2,'#14121e');
      if (aboveFloor && variation%5 === 0) {
        box(left+8,top+10,9,12,'#121720');
        box(left+10,top+10,5,11,'#594b3f');
        box(left+9,top+7,7,7,'#418864');
        box(left+11,top+8,4,5,'#a9e987');
        box(left+12,top+5,2,6,'#73c78b');
        box(left+12,top+10,2,3,'#d2f4aa');
        const glow = ctx.createRadialGradient(left+12,top+12,1,left+12,top+12,29);
        glow.addColorStop(0,'#9cf68f45');
        glow.addColorStop(1,'#79c98900');
        box(left-17,top-17,58,58,glow);
      }
    }
  }
  floorLayers.set(run.map,surface);
  return surface;
}

const spriteImages = new Map();
const lightingLayers = new WeakMap();
const effectImages = new Map();

function spriteImage(key,scale,facing,hue,hit) {
  const cacheKey = [key,scale,facing < 0,hue || 0,hit].join(',');
  const cached = spriteImages.get(cacheKey);
  if (cached) return cached;
  const rows = sprites[key];
  const columns = Math.max(...rows.map(row => row.length));
  const image = document.createElement('canvas');
  image.width = columns*scale;
  image.height = rows.length*scale;
  const ctx = image.getContext('2d');
  if (hue) ctx.filter = `hue-rotate(${hue}deg)`;
  if (hit) ctx.filter = hue ? ctx.filter+' brightness(1.6)' : 'brightness(1.6)';
  for (let line=0;line<rows.length;line++) {
    for (let col=0;col<rows[line].length;col++) {
      const color = shades[rows[line][col]];
      if (!color) continue;
      ctx.fillStyle = color;
      const x = facing < 0 ? rows[0].length-1-col : col;
      ctx.fillRect(x*scale,line*scale,scale,scale);
    }
  }
  // Bound memory across long runs with many enemy color variants.
  if (spriteImages.size >= 96) spriteImages.delete(spriteImages.keys().next().value);
  spriteImages.set(cacheKey,image);
  return image;
}

function effectImage(text,color) {
  const key = color+'|'+text;
  const cached = effectImages.get(key);
  if (cached) return cached;
  const image = document.createElement('canvas');
  const ctx = image.getContext('2d');
  ctx.font = 'bold 14px system-ui';
  image.width = Math.ceil(ctx.measureText(text).width)+8;
  image.height = 26;
  ctx.font = 'bold 14px system-ui';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#10191b';
  ctx.lineWidth = 3;
  ctx.fillStyle = color;
  ctx.strokeText(text,image.width/2,18);
  ctx.fillText(text,image.width/2,18);
  if (effectImages.size >= 96) effectImages.delete(effectImages.keys().next().value);
  effectImages.set(key,image);
  return image;
}

function lightingLayer(canvas) {
  const radius = Math.ceil(Math.max(canvas.width,canvas.height)*.64);
  const cached = lightingLayers.get(canvas);
  if (cached?.radius === radius) return cached;
  const image = document.createElement('canvas');
  image.width = image.height = radius*2;
  const ctx = image.getContext('2d');
  const glow = ctx.createRadialGradient(radius,radius,12,radius,radius,radius);
  glow.addColorStop(0,'#e4bd9b22');
  glow.addColorStop(.48,'#121e2600');
  glow.addColorStop(1,'#0b1019c9');
  ctx.fillStyle = glow;
  ctx.fillRect(0,0,image.width,image.height);
  const layer = {image,radius};
  lightingLayers.set(canvas,layer);
  return layer;
}

export function drawScene(canvas,run,camera,time,enemyType,reducedMotion = false) {
  const ctx = canvas.getContext('2d');
  const {width,height} = canvas;
  ctx.imageSmoothingEnabled = false;
  const hero = run?.hero;
  const origin = {x:Math.round(camera.x-width/2),y:Math.round(camera.y-height/2+8)};
  function box(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  box(0,0,width,height,'#100e19');
  if (!hero) return;
  ctx.drawImage(terrainLayer(run),-origin.x,-origin.y);

  function coordinates(item) {
    return [Math.round(item.x*TILE-origin.x),Math.round(item.y*TILE-origin.y)];
  }
  function visible(item) {
    const x = item.x*TILE-origin.x;
    const y = item.y*TILE-origin.y;
    return x >= -100 && x <= width+100 && y >= -100 && y <= height+120;
  }
  const [hx,hy] = coordinates(hero);
  const light = lightingLayer(canvas);
  const lightLeft = hx-light.radius;
  const lightTop = hy-light.radius;
  ctx.drawImage(light.image,lightLeft,lightTop);
  if (lightLeft > 0) box(0,0,lightLeft,height,'#0b1019c9');
  if (lightTop > 0) box(0,0,width,lightTop,'#0b1019c9');
  if (lightLeft+light.image.width < width) box(lightLeft+light.image.width,0,width-lightLeft-light.image.width,height,'#0b1019c9');
  if (lightTop+light.image.height < height) box(0,lightTop+light.image.height,width,height-lightTop-light.image.height,'#0b1019c9');
  function health(x,y,ratio,color) {
    box(x-14,y,28,5,'#10191b');
    if (ratio > 0) box(x-13,y+1,Math.ceil(26*ratio),3,color);
  }

  function drawAttack(x,y,attack,scale) {
    const progress = attack.time / attack.duration;
    const angle = Math.atan2(attack.dy,attack.dx);
    const size = scale / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1,(1-progress)*2.4);
    if (attack.kind === 'spell') {
      const radius = (reducedMotion ? 14 : 8+progress*16)*size;
      for (let i=0;i<8;i++) {
        const turn = i*Math.PI/4 + (reducedMotion ? 0 : progress*.6);
        box(x+Math.cos(turn)*radius-1,y-3+Math.sin(turn)*radius*.48,3,3,
          i%2 ? '#62c38e' : '#c7fac1');
      }
    } else if (attack.kind === 'fireball') {
      const reach = (reducedMotion ? 8 : 5+progress*14)*size;
      for (let i=-1;i<=1;i++) {
        const spread = angle+i*.45;
        box(x+Math.cos(spread)*reach-1,y-13+Math.sin(spread)*reach-1,3,3,
          i === 0 ? '#fff2ae' : '#f08040');
      }
    } else {
      const slash = attack.kind === 'slash';
      const sweep = reducedMotion ? 0 : (progress-.35)*1.5;
      const radius = (slash ? 20 : 15)*size;
      const weight = slash ? 3 : 2;
      const edge = slash ? '#fff0be' : '#ffaf9d';
      const trail = slash ? '#d09557' : '#a65257';
      for (let i=-4;i<=4;i++) {
        const arc = angle+sweep+i*.17;
        const px = x+Math.cos(arc)*radius;
        const py = y-12*size+Math.sin(arc)*radius*.72;
        box(px-weight/2,py-weight/2,weight+1,weight,Math.abs(i) < 3 ? edge : trail);
      }
    }
    ctx.restore();
  }

  function sprite(item,key,scale,bob,face,hue) {
    const [x,y] = coordinates(item);
    if (x < -60 || x > width+60 || y < -10 || y > height+100) return;
    box(x-10,y-1,20,3,'#141e22');
    const rows = sprites[key];
    const silhouette = rows[0].length;
    const attack = attackAnimation(item);
    const progress = attack ? attack.time / attack.duration : 1;
    const recoil = !attack || reducedMotion ? 0 : (1-progress)**2*scale;
    const direction = attack && Math.hypot(attack.dx,attack.dy);
    const push = attack?.kind === 'fireball' ? -1.5 : 2.5;
    const shiftX = direction && attack.kind !== 'spell' ? attack.dx/direction*recoil*push : 0;
    const shiftY = direction && attack.kind !== 'spell' ? attack.dy/direction*recoil*push : 0;
    const facing = attack && Math.abs(attack.dx) > .06 ? Math.sign(attack.dx) : face;
    const top = y-rows.length*scale+bob+shiftY;
    const image = spriteImage(key,scale,facing,hue,item.hit > 0);
    ctx.drawImage(image,Math.round(x+shiftX-silhouette*scale/2),Math.round(top));
    if (attack) drawAttack(x,y,attack,scale);
    return {x,y:top};
  }

  const [ex,ey] = coordinates(run.exit);
  const open = stairOpen(run);
  box(ex-10,ey-9,20,18,'#141f25');
  for (let i = 0; i < 4; i++) box(ex-8,ey-7+i*4,16,2,open ? '#80c7a7' : '#465a60');
  for (const chest of run.chests) {
    if (!visible(chest)) continue;
    const [x,y] = coordinates(chest);
    box(x-10,y-14,20,14,'#141d20');
    box(x-8,y-11,16,9,chest.opened ? '#69543e' : '#986135');
    box(x-8,y-13,16,3,chest.opened ? '#a07c50' : '#e4b468');
    if (!chest.opened) box(x-2,y-8,4,4,'#f6d893');
  }
  const pendingCorpse = run.pendingRoll?.kind === 'revive' ? run.enemies[run.pendingRoll.target] : null;
  for (const item of run.enemies) {
    if (item.hp || !visible(item) || !['minion','bossMinion'].includes(item.kind)) continue;
    const [x,y] = coordinates(item);
    box(x-11,y-5,22,5,'#181423');
    box(x-9,y-5,13,2,'#8f8478');
    box(x-5,y-7,2,5,'#b2a18a');
    box(x+4,y-9,6,5,'#c1ad91');
    box(x+7,y-8,1,2,'#302735');
    if (item === pendingCorpse) {
      box(x-9,y-12,2,3,'#65bd85');
      box(x+5,y-15,2,4,'#abea94');
      box(x+2,y-10,2,2,'#83dc99');
    }
  }
  for (const item of run.enemies) {
    if (!item.rising || !visible(item)) continue;
    const [x,y] = coordinates(item);
    const progress = 1-item.rising/.95;
    const radius = Math.round(8+progress*15);
    ctx.save();
    ctx.globalAlpha = Math.min(1,item.rising*2);
    ctx.beginPath();
    ctx.ellipse(x,y-2,radius,Math.round(radius*.42),0,0,Math.PI*2);
    ctx.strokeStyle = '#9cf9ac';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#61eea6';
    ctx.shadowBlur = 10;
    ctx.stroke();
    for (let i=0;i<7;i++) {
      const shift = ((i*13)%27)-13;
      const rise = (progress*38+i*7)%36;
      box(x+shift,y-5-rise,2,3,i%2 ? '#9bffc2' : '#55bd91');
    }
    ctx.restore();
  }
  const entities = [hero,...run.enemies.filter(enemy => enemy.hp && visible(enemy))].sort((a,b) => a.y-b.y);
  for (const item of entities) {
    if (item === hero) {
      const pos = sprite(hero,'hero',2,hero.walking ? -Math.round(2*Math.abs(Math.sin(time*18))) : 0,hero.facing);
      if (pos) health(pos.x,pos.y-7,run.hp/run.maxHp,'#9bdfb4');
    } else {
      const type = enemyType(item.index,item.kind);
      const bob = type.sprite === 'bat' ? -4-Math.round(3*Math.sin(time*7+item.x))
        : item.walking ? -Math.round(2*Math.abs(Math.sin(time*13))) : 0;
      const boss = item.kind === 'boss';
      const scale = boss ? 4 : 2;
      const rise = item.rising ? Math.round(item.rising*16) : 0;
      if (item.rising) ctx.globalAlpha = Math.max(.35,1-item.rising*.55);
      const pos = sprite(item,type.sprite,scale,bob+rise,
        item.facing ?? (hero.x < item.x ? -1 : 1),type.hue);
      ctx.globalAlpha = 1;
      if (pos) {
        health(pos.x,pos.y-6,item.hp/item.maxHp,item.kind === 'leader' ? '#b0e792'
          : boss && !item.enraged ? '#ffc578' : '#ee8a7e');
        if (boss) {
          const crown = item.enraged ? '#ff9576' : '#ffc578';
          box(pos.x-5,pos.y-12,10,2,crown);
          for (const dx of [-5,-1,3]) box(pos.x+dx,pos.y-15,2,3,crown);
        }
        if (item.fleeing) {
          const x = pos.x + (boss ? 19 : 0);
          box(x-1,pos.y-18,3,5,'#f5d88c');
          box(x-1,pos.y-11,3,2,'#f5d88c');
        }
      }
    }
  }
  for (const arrow of run.arrows) {
    if (!visible(arrow)) continue;
    const [x,y] = coordinates(arrow);
    const pulse = Math.floor(time*22)%3;
    for (let i = 4; i > 0; i--) {
      const spread = ((i+pulse)%3)-1;
      const trailX = x-arrow.dx*i*4+arrow.dy*spread*2;
      const trailY = y-13-arrow.dy*i*4-arrow.dx*spread*2;
      const size = 6-i;
      box(trailX-size/2,trailY-size/2,size,size,i > 2 ? '#b8442d' : '#ee7132');
    }
    box(x-5,y-16,10,6,'#d95627');
    box(x-3,y-18,6,10,'#d95627');
    box(x-3,y-16,6,6,'#ffab47');
    box(x-1,y-15,3,4,'#fff2ae');
  }
  for (const effect of run.effects) {
    if (!visible(effect)) continue;
    const [x,y] = coordinates(effect);
    ctx.globalAlpha = Math.min(1,effect.time*4);
    const image = effectImage(effect.text,effect.color);
    const top = y-41-(.72-effect.time)*27;
    ctx.drawImage(image,Math.round(x-image.width/2),Math.round(top-18));
  }
  ctx.globalAlpha = 1;
}
