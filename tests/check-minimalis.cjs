const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = name => fs.readFileSync(path.join(__dirname,"..",name),"utf8");
const {bounds,lines} = JSON.parse(read("data/minimalis.js").split(" = ")[1].trim().slice(0,-1));
for (const key of ["main","street","minor","river","stream"]) {
  assert(lines[key].length);
  for (const way of lines[key]) {
    assert(way.length >= 2);
    for (const [lat,lon] of way) {
      assert(Number.isFinite(lat) && Math.abs(lat)<=90);
      assert(Number.isFinite(lon) && Math.abs(lon)<=180);
    }
  }
}
const html = read("index.html");
assert(html.includes("data/minimalis.js") && html.indexOf("data/minimalis.js") < html.indexOf('src="app.js"'));
assert(read("sw.js").includes("data/minimalis.js"));
const app = read("app.js");
assert(!app.includes("cartocdn.com"));
assert(app.includes("createMinimalLayer()"));
for (const feature of JSON.parse(read("data/batas-nagari-kecamatan.geojson")).features) {
  function visit(coords) {
    if (Array.isArray(coords[0])) return coords.forEach(visit);
    const [lon,lat] = coords;
    assert(lon>=bounds.minlon && lon<=bounds.maxlon && lat>=bounds.minlat && lat<=bounds.maxlat);
  }
  visit(feature.geometry.coordinates);
}
console.log("Minimalis: valid local data, boundary coverage and offline inclusion");
