import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import {bestiary} from '../dist/bestiary.mjs';
import {enemyType} from '../dist/game.mjs';
import {bosses,creatures} from '../dist/depths.mjs';

// Read the existing sprite declarations so documentation uses the game's art,
// without adding a browser/canvas dependency or another copy of the palette.
const source=await readFile(new URL('../dist/art.mjs',import.meta.url),'utf8');
const start=source.indexOf('const shades = {');
const end=source.indexOf('\nconst TILE =',start);
assert(start>=0 && end>start,'Sprite declarations not found in art.mjs');
const {sprites,shades}=runInNewContext(source.slice(start,end)+'\n({sprites,shades})',{bestiary});
const output=new URL('../docs/bestiary/',import.meta.url);
await mkdir(output,{recursive:true});
const entries=new Map();
function add(file,type,extra={}){entries.set(file,{...type,...extra});}
for(const index of [0,1,2,3,4,-1,-3]){
  const type=enemyType(index);
  add(type.sprite,type);
}
// Match the helper-specific tints used by drawScene in art.mjs.
const helperHues={mirror:55,twin:215};
for(const kind of Object.keys(creatures))add(kind,enemyType(0,kind),{hue:helperHues[kind]??0});
for(const type of bosses)add(type.sprite,type);
add('ascended',{name:'The Hollow God — True form',sprite:'ascended'});
for(let index=5;index<=8;index++)add('deep-'+enemyType(index).sprite,enemyType(index));
add('champion',enemyType(2,'champion'),{champion:true});

for(const [file,type] of entries){
  const rows=sprites[type.sprite];
  assert(rows?.length,`Missing sprite: ${type.sprite}`);
  const columns=Math.max(...rows.map(row=>row.length));
  const scale=Math.min(3,Math.floor(52/Math.max(columns,rows.length)));
  const left=Math.floor((64-columns*scale)/2),top=58-rows.length*scale;
  const rects=[];
  rows.forEach((row,y)=>[...row].forEach((glyph,x)=>{
    assert(Object.hasOwn(shades,glyph),`Unknown palette glyph ${glyph}`);
    const color=shades[glyph];
    if(color)rects.push(`<rect x="${left+x*scale}" y="${top+y*scale}" width="${scale}" height="${scale}" fill="${color}"/>`);
  }));
  const title=type.name.replaceAll('&','&amp;').replaceAll('<','&lt;');
  const hue=type.hue??0;
  const filter=hue?`<defs><filter id="hue" color-interpolation-filters="sRGB"><feColorMatrix type="hueRotate" values="${hue}"/></filter></defs>`:'';
  const markers=type.champion?'<path d="M6 25h3v6H6zM55 25h3v6h-3z" fill="#ffcf62"/>':'';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 64 64" role="img" aria-labelledby="title" shape-rendering="crispEdges">
<title id="title">${title}</title>
${filter}
<rect width="64" height="64" rx="4" fill="#17151e"/>
<path d="M12 58h40v3H12z" fill="#282333"/>
<g${hue?' filter="url(#hue)"':''}>${rects.join('')}</g>
${markers}
</svg>
`;
  await writeFile(new URL(file+'.svg',output),svg);
}
console.log(`Rendered ${entries.size} enemy portraits in ${fileURLToPath(output)}`);
