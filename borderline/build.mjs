// Builds the playable game from src/game.html + src/map-data.json.
//   index.html         standalone page: open it in any browser, or host it and "Add to Home screen" on Android
//   dist/artifact.html body-only variant used for publishing as a Claude artifact
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(dir, 'src/game.html'), 'utf8');
const map = fs.readFileSync(path.join(dir, 'src/map-data.json'), 'utf8').trim();
const page = src.replace('__MAP_DATA__', () => map);

fs.mkdirSync(path.join(dir, 'dist'), { recursive: true });
fs.writeFileSync(path.join(dir, 'dist/artifact.html'), page);
fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#141F2E">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}[hidden]{display:none!important}</style>
</head>
<body>
${page}
</body>
</html>
`);
console.log('built', (page.length / 1024).toFixed(0) + ' KB');
