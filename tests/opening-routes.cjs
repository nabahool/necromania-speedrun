// Run with node tests/opening-routes.cjs. No game files required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '../maps', file), 'utf8');
const {openings,closedDoors,heroStarts,maps} = vm.runInNewContext(
  ['bot-paths.js','hero-starts.js','bot-levels.js'].map(read).join('\n') +
  '\n({openings,closedDoors,heroStarts,maps})'
);
const levels = JSON.parse(read('key-starts.html').split('const keyMaps=')[1].split('];')[0]+']');

// Separating axes of the segment and the padded rectangle. This also catches
// a diagonal clipping a doorway with both sample points outside it.
function crosses([x,y,z],[u,v,w],[floor,left,top,right,bottom]) {
  if (floor!==z && floor!==w) return false;
  const dx=u-x, dy=v-y;
  const a=x+u-left-right, b=y+v-top-bottom;
  const width=right-left+16, height=bottom-top+16;
  return Math.abs(a)<=width+Math.abs(dx) && Math.abs(b)<=height+Math.abs(dy) &&
    Math.abs(a*dy-b*dx)<=width*Math.abs(dy)+height*Math.abs(dx);
}

let stops=0, starts=0, doors=0;
for (const level of levels) {
  const name=level.title.slice(0,3);
  const gates=closedDoors[name];
  const {anchors}=maps.find(m=>m.name.startsWith(name));
  for (const [id,entry] of Object.entries(level.keys)) {
    if (!entry.door) continue;
    assert.equal(gates[id][0],entry.door[0]);
    doors++;
  }
  assert.equal(openings[name].length,heroStarts[name].length);
  for (const [i,start] of heroStarts[name].entries()) {
    starts++;
    let previous=start;
    assert.equal(openings[name][i].length,3);
    for (const {target,path} of openings[name][i]) {
      stops++;
      for (const [x,y,z] of path) {
        const next=[32*x+16,32*y+16,z];
        for (const [id,box] of Object.entries(gates)) {
          assert(!crosses(previous,next,box),name+' start '+(i+1)+' crosses door '+id);
        }
        previous=next;
      }
      assert.equal(previous[2],anchors[target][0]);
    }
  }
}
assert.equal(openings['1-1'][3][0].target,26);
assert.equal(starts,141);
assert.equal(doors,99);
console.log({starts,doors,stops});
