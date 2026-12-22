import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// The web bundle is already a complete static app. This script also makes the
// native build target explicit so a clean checkout is packaged without a server.
const root = resolve(import.meta.dirname, '..');
await mkdir(resolve(root, 'dist'), { recursive: true });
await copyFile(
  resolve(root,'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'),
  resolve(root,'dist/icon-ios.png')
);
let revision = process.env.GITHUB_SHA;
if (!revision) {
  try { revision = execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim(); }
  catch { /* A source archive may have no Git metadata. */ }
}
const short = /^[a-f0-9]{40}$/i.test(revision ?? '') ? revision.slice(0,7) : 'dev';
const index = resolve(root,'dist/index.html');
const html = await readFile(index,'utf8');
await writeFile(index,html.replace(/Web · (dev|[a-f0-9]{7})/g,'Web · '+short));
console.log('Hollow Dice web bundle ready at dist/');
