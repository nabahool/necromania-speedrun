const $ = id => document.getElementById(id);
const level = $('level'), floors = $('floor'), spawns = $('spawns');
const view = new MapView($('view'), draw, pick);
let cells, map, key, start, route, layer;

function chooseLevel(requested) {
  map = maps[level.selectedIndex];
  key = map.name.slice(0,3);
  fillFloors(floors, map.layers, chooseLayer);
  fillChoices(spawns, heroStarts[key].map((_,i)=>i), i=>i+1, chooseStart);
  chooseStart(heroStarts[key][requested] ? requested : key === '1-1' ? 5 : 0);
}

function chooseLayer(index) {
  layer = index;
  markChoice(floors, layer);
  const query = '?level='+level.selectedIndex+'&layer='+layer;
  $('keys').href = 'key-starts.html'+query;
  $('hide').href = 'ai-keys.html'+query;
  const data = atob(map.layers[layer]);
  cells = [];
  for (let i=0; i<data.length; i+=3+2*data.charCodeAt(i+2)) {
    cells.push([32*data.charCodeAt(i)+16,32*data.charCodeAt(i+1)+16]);
  }
  view.load(map.name, layer, cells);
}

function chooseStart(i) {
  start = heroStarts[key][i];
  route = openings[key][i];
  markChoice(spawns, i);
  $('source').textContent = 'Start '+(i+1)+' · Floor '+(start[2]+1);
  $('steps').replaceChildren(...route.map(({target,path},j)=>{
    const dest = path.at(-1)[2];
    const button = document.createElement('button');
    button.innerHTML = '<strong>'+(j+1)+'</strong> Object #'+target+' <span>Floor '+(dest+1)+'</span>';
    button.onclick = ()=>chooseLayer(dest);
    return button;
  }));
  chooseLayer(start[2]);
}

function pick(x,y) {
  const label = view.startLabels.find(s=>Math.hypot(s.x-x,s.y-y)<=12);
  if (label) chooseStart(label.number-1);
}

function draw(v) {
  const c = v.ctx, cyan = '#77eed6';
  if (!v.photo) {
    c.fillStyle = '#263950';
    for (const [x,y] of cells) c.fillRect(v.px(x-16),v.py(y-16),32*v.scale+1,32*v.scale+1);
  }
  v.drawWalkable();
  if (!v.markers) return;
  c.save();
  const occupied = [];
  function line(points,color) {
    c.beginPath();
    let connected = false;
    for (const [x,y,z] of points) {
      if (z!==layer) {connected=false; continue}
      if (connected) c.lineTo(v.px(x),v.py(y));
      else c.moveTo(v.px(x),v.py(y));
      connected = true;
    }
    c.lineJoin = 'round';
    c.lineWidth = 5;
    c.strokeStyle = '#04121bb0';
    c.stroke();
    c.setLineDash([7,4]);
    c.lineWidth = 2.5;
    c.strokeStyle = color;
    c.stroke();
    c.setLineDash([]);
  }
  function dot([a,b,z],color,label) {
    if (z!==layer) return;
    const ax=v.px(a), ay=v.py(b);
    let x=ax, y=ay;
    if (label && occupied.some(p=>Math.hypot(x-p.x,y-p.y)<22)) {
      search: for (const radius of [24,36,48,60]) {
        for (let i=0;i<16;i++) {
          const u=ax+radius*Math.cos(i*Math.PI/8), w=ay+radius*Math.sin(i*Math.PI/8);
          if (u<11 || w<11 || u>v.w-11 || w>v.h-11) continue;
          if (occupied.some(p=>Math.hypot(u-p.x,w-p.y)<22)) continue;
          x=u; y=w;
          break search;
        }
      }
      c.beginPath();
      c.moveTo(ax,ay);
      c.lineTo(x,y);
      c.strokeStyle=color;
      c.lineWidth=1;
      c.stroke();
    }
    c.beginPath();
    c.arc(x,y,label?10:5,0,Math.PI*2);
    c.fillStyle=color;
    c.fill();
    c.strokeStyle='#07121a';
    c.lineWidth=2;
    c.stroke();
    if (label) {
      c.fillStyle='#06181c';
      c.font='bold 13px system-ui';
      c.textAlign='center';
      c.textBaseline='middle';
      c.fillText(label,x,y);
    }
    occupied.push({x,y,w:20,h:20});
  }
  const paths = route.map(step=>step.path.map(([x,y,z])=>[x*32+16,y*32+16,z]));
  paths[0].unshift(start);
  const transitions = [];
  for (const path of paths) {
    line(path,cyan);
    for (let i=1;i<path.length;i++) {
      const [x,y,z]=path[i], [a,b,f]=path[i-1];
      if (z!==f) {
        transitions.push(path[i-1],path[i]);
      } else if (z===layer && i===Math.floor(path.length/2)) {
        c.save();
        c.translate(v.px(x),v.py(y));
        c.rotate(Math.atan2(y-b,x-a));
        c.fillStyle=cyan;
        c.fill(new Path2D('M5 0L-6 -5L-6 5Z'));
        c.restore();
      }
    }
  }
  transitions.forEach(point=>dot(point,cyan,'↕'));
  paths.forEach((path,i)=>dot(path.at(-1),cyan,i+1));
  dot(start,'#ff9bd1');
  v.placeStarts(occupied);
  const selected=v.startLabels.find(s=>s.number===heroStarts[key].indexOf(start)+1);
  if (selected) {
    c.beginPath();
    c.arc(selected.x,selected.y,13,0,Math.PI*2);
    c.strokeStyle='white';
    c.stroke();
  }
  c.restore();
}

level.replaceChildren(...maps.map(m=>new Option(m.name)));
const params = new URLSearchParams(location.search);
const initial = Number(params.get('level'));
level.selectedIndex = maps[initial] ? initial : 0;
level.onchange = ()=>chooseLevel();
chooseLevel(Number(params.get("start"))-1);
