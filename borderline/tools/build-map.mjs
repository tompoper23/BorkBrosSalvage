// Regenerates src/map-data.json from Natural Earth 110m country shapes.
// Needs: npm i world-atlas@2.0.2 topojson-client@3.1.0 topojson-simplify@3.0.3
// Usage: node build-map.mjs <path-to-node_modules> <out.json>
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const [modules, out] = process.argv.slice(2);
const require = createRequire(path.resolve(modules) + '/');
const topojson = { ...require('topojson-client'), ...require('topojson-simplify') };
let topo = JSON.parse(fs.readFileSync(path.join(modules, 'world-atlas/countries-110m.json'), 'utf8'));

topo = topojson.presimplify(topo);
topo = topojson.simplify(topo, topojson.quantile(topo, 0.42));

// Equirectangular, 1000 units wide, cropped to latitudes 75N..58S.
const X = lon => ((lon + 180) * 1000 / 360);
const Y = lat => ((75 - Math.max(-58, Math.min(75, lat))) * 1000 / 360);
const f = n => (Math.round(n * 10) / 10).toString();
const ring = (pts, close) => {
  const lons = pts.map(p => p[0]);
  if (Math.max(...lons) - Math.min(...lons) > 180) return ''; // drop slivers that wrap the antimeridian
  let d = '', px = null, py = null;
  for (const [lon, lat] of pts) {
    const x = f(X(lon)), y = f(Y(lat));
    if (x === px && y === py) continue;
    d += (d ? 'L' : 'M') + x + ' ' + y;
    px = x; py = y;
  }
  return d + (close ? 'Z' : '');
};
const polyPath = geom => {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  return polys.map(p => p.map(r => ring(r, true)).join('')).join('');
};

const all = topo.objects.countries.geometries.filter(g => g.id !== '010'); // no Antarctica
const land = polyPath(topojson.merge(topo, all));
const borders = topojson.mesh(topo, { type: 'GeometryCollection', geometries: all }, (a, b) => a !== b)
  .coordinates.map(l => ring(l, false)).join('');

const game = { US: '840', MX: '484', CO: '170', BR: '076', GB: '826', NL: '528', ES: '724', MA: '504',
  TR: '792', NG: '566', ZA: '710', IN: '356', TH: '764', CN: '156', JP: '392', AU: '036' };
const countries = {};
for (const [code, id] of Object.entries(game)) {
  const g = all.find(g => g.id === id);
  if (!g) throw new Error('missing ' + code);
  countries[code] = polyPath(topojson.feature(topo, g).geometry);
}
fs.writeFileSync(out, JSON.stringify({ land, borders, countries }));
console.log('bytes', fs.statSync(out).size, 'land', land.length, 'borders', borders.length);
