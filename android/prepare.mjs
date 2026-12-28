import {appendFile, cp, mkdir, readFile, writeFile, rm, copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const out='build/game', assets=out+'/assets';
await rm(out,{recursive:true,force:true});
await mkdir(out+'/res/drawable-nodpi',{recursive:true});
await cp('../dist',assets,{recursive:true});
// Use the iOS artwork for both the launcher and the in-game header in the Android copy only.
const nativeIcon='../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png';
await copyFile(nativeIcon,out+'/res/drawable-nodpi/hollow_dice.png');
await copyFile(nativeIcon,assets+'/icon-512.png');

async function edit(name,pattern,replacement) {
  const path=assets+'/'+name, before=await readFile(path,'utf8');
  if (!pattern.test(before)) throw Error('Check Android integration in '+name);
  await writeFile(path,before.replace(pattern,replacement));
}
const version='1.0.'+(process.env.GITHUB_RUN_NUMBER || '1');
await edit('index.html',/Web · [\w.-]+/g,'v'+version);
await edit('index.html',/<script [^>]*src="install\.mjs[^"]*"[^>]*><\/script>/,
  '<script src="fire.js"></script>');
await copyFile('fire.js',assets+'/fire.js');
await edit('style.css',/dvh/g,'vh');
// The WebView is the game window even above the phone breakpoint.
// Keep the HUD and footer at their natural heights and let the map fill the rest.
await appendFile(assets+'/style.css', `
html, body {
  height:100%;
  min-height:0;
  overflow:hidden;
  overscroll-behavior:none;
}
.game {
  display:grid;
  grid-template-columns:minmax(0,1fr);
  grid-template-rows:auto auto minmax(0,1fr) auto;
  width:100%;
  height:100%;
  min-height:0;
  margin:0;
}
.game .viewport {height:auto;min-height:0}
`);
// WebView cannot download blob URLs. Let Android's document picker save the same JSON.
await edit('backup-ui.mjs',/const link=document\.createElement\('a'\);[\s\S]*?status.textContent='Keep the downloaded JSON file somewhere safe\.';/,
  "status.textContent='Choose where to save your backup.';\n      window.FireBackup.save(text);");
