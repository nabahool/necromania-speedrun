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
  const c = v.ctx;
  if (!v.photo) {
    c.fillStyle = '#263950';
    for (const [x,y] of cells) c.fillRect(v.px(x-16),v.py(y-16),32*v.scale+1,32*v.scale+1);
  }
  v.drawWalkable();
  if (!v.markers) return;
  const occupied = [];
  drawBotRoute(v,layer,start,route,occupied);
  v.placeStarts(occupied);
  drawSelectedStart(v,heroStarts[key].indexOf(start)+1);
}

level.replaceChildren(...maps.map(m=>new Option(m.name)));
const params = new URLSearchParams(location.search);
const initial = Number(params.get('level'));
level.selectedIndex = maps[initial] ? initial : 0;
level.onchange = ()=>chooseLevel();
chooseLevel(Number(params.get("start"))-1);
