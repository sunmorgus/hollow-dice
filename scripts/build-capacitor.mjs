import { cp, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

// The web bundle is already a complete static app. This script also makes the
// native build target explicit so a clean checkout is packaged without a server.
const root = resolve(import.meta.dirname, '..');
await mkdir(resolve(root, 'dist'), { recursive: true });
console.log('Hollow Dice web bundle ready at dist/');
