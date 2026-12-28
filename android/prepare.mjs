import {cp, mkdir, readFile, writeFile, rm, copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const out='build/game', assets=out+'/assets';
await rm(out,{recursive:true,force:true});
await mkdir(out+'/res/drawable-nodpi',{recursive:true});
await cp('../dist',assets,{recursive:true});
await copyFile('../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png',out+'/res/drawable-nodpi/hollow_dice.png');

async function edit(name,pattern,replacement) {
  const path=assets+'/'+name, before=await readFile(path,'utf8');
  if (!pattern.test(before)) throw Error('Check Android integration in '+name);
  await writeFile(path,before.replace(pattern,replacement));
}
const revision=process.env.GITHUB_SHA?.slice(0,7) || 'local';
await edit('index.html',/Web · [\w.-]+/g,'Fire · '+revision);
await edit('index.html',/<script [^>]*src="install\.mjs[^"]*"[^>]*><\/script>/,
  '<script src="fire.js"></script>');
await copyFile('fire.js',assets+'/fire.js');
await edit('style.css',/dvh/g,'vh');
// WebView cannot download blob URLs. Let Android's document picker save the same JSON.
await edit('backup-ui.mjs',/const link=document\.createElement\('a'\);[\s\S]*?status.textContent='Keep the downloaded JSON file somewhere safe\.';/,
  "status.textContent='Choose where to save your backup.';\n      window.FireBackup.save(text);");
