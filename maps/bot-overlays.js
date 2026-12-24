function drawBotRoute(v,layer,start,route,occupied) {
  const c=v.ctx, cyan='#77eed6';
  c.save();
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
    if (label && occupied.some(p=>Math.abs(x-p.x)<p.w/2+12 && Math.abs(y-p.y)<p.h/2+12)) {
      search: for (const radius of [24,36,48,60]) {
        for (let i=0;i<16;i++) {
          const u=ax+radius*Math.cos(i*Math.PI/8), w=ay+radius*Math.sin(i*Math.PI/8);
          if (u<11 || w<11 || u>v.w-11 || w>v.h-11) continue;
          if (occupied.some(p=>Math.abs(u-p.x)<p.w/2+12 && Math.abs(w-p.y)<p.h/2+12)) continue;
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
  c.restore();
}

function drawSelectedStart(v,number) {
  const c=v.ctx;
  c.save();
  c.lineWidth=2;
  const selected=v.startLabels.find(s=>s.number===number);
  if (selected) {
    c.beginPath();
    c.arc(selected.x,selected.y,13,0,Math.PI*2);
    c.strokeStyle='white';
    c.stroke();
  }
  c.restore();
}

// Walk the object list in MPK order. Some objects without approaches were
// dropped by the game. Keep a sprite only if every feasible alignment agrees.
function matchObjects(map){
 const all=map.layers.flatMap((_,i)=>{
   const key=map.name.slice(0,3)+'-'+i;
   return (window.mapObjects?.[key]||[]).slice()
     .sort((a,b)=>a[5]-b[5]||a[4]-b[4]||a[6]-b[6])
     .map(([x,y,cx,cy])=>[i,cx,cy]);
 });
 const possible=map.anchors.map(()=>new Set());
 function visit(j,path){
   const i=path.length;
   if(i===map.anchors.length){path.forEach((v,k)=>possible[k].add(v));return}
   const [z,x,y]=map.anchors[i];
   for(;all.length-j>=map.anchors.length-i;j++){
     const [floor,cx,cy]=all[j];
     if(z===floor&&Math.hypot(x*32+16-cx,y*32+16-cy)<=112)visit(j+1,[...path,j]);
   }
 }
 visit(0,[]);
 return possible.map(set=>set.size===1?all[[...set][0]]:null);
}

function hidingCells(map,layer){
 const data=Uint8Array.from(atob(map.layers[layer]),c=>c.charCodeAt(0));
 const rows=[];
 for(let p=0;p<data.length;){
  const x=data[p++],y=data[p++],count=data[p++],targets=[];
  for(let i=0;i<count;i++){
   const num=data[p++] + data[p++]*256;
   targets.push({id:num>>9,score:num&511});
  }
  rows.push({x,y,targets});
 }
 const near=rows.filter(v=>v.targets.length);
 const cx=near.reduce((s,v)=>s+v.x,0)/near.length,cy=near.reduce((s,v)=>s+v.y,0)/near.length;
 const merit=v=>Math.hypot(v.x-cx,v.y-cy)+Math.abs(v.targets[0].score-180)/15+(v.targets.length>1?0:4)+(map.anchors[v.targets[0].id][0]===layer?0:20);
 const point=near.length ? near.reduce((a,b)=>merit(a)<merit(b)?a:b) : rows[Math.floor(rows.length/2)];
 return {rows,point};
}

function drawHidingSpots(v,map,layer,rows,point,objects,obstacles) {
 const ctx=v.ctx;
 const standalone=!obstacles;
 function locationOf(id){
   if(v.photo && objects[id])return objects[id];
   const [z,x,y]=map.anchors[id];
   return [z,x*32+16,y*32+16];
 }
 const {x,y,targets}=point,id=targets[0]?.id;
 const {x0,y0,scale}=v,unit=32*scale;
 const sx=v.px(x*32+16),sy=v.py(y*32+16);
 const approximate=v.photo && id!==undefined && !objects[id];
 for(const cell of rows){
   const code=cell.targets[0]?.id;
   const active=v.markers && id!==undefined && code===id;
   if((v.photo || !standalone) && !active)continue;
   ctx.fillStyle=active?(v.photo?'rgba(54,245,206,.31)':'#4cbaaa'):
     code===undefined?'#283949':['#3e677a','#345366','#40617e','#405976','#486b84'][code%5];
   const left=Math.round(x0+cell.x*unit),top=Math.round(y0+cell.y*unit);
   ctx.fillRect(left,top,Math.round(x0+(cell.x+1)*unit)-left,Math.round(y0+(cell.y+1)*unit)-top);
 }

 if(standalone)v.drawWalkable();
 if(!v.markers)return;
 obstacles ??= [];
 obstacles.push({x:sx,y:sy,w:16,h:16});
 for(let i=0;i<map.anchors.length;i++){
   const [z,a,b]=locationOf(i);
   if(z===layer)obstacles.push({x:v.px(a),y:v.py(b),w:16,h:16});
 }
 if(standalone)v.placeStarts(obstacles);
 for(let i=0;i<map.anchors.length;i++){
   const [z,a,b]=locationOf(i);
   if(z===layer && i!==id)v.pin(v.px(a),v.py(b),false,'',v.photo&&!objects[i]);
 }
 if(id!==undefined && map.anchors[id][0]===layer){
   const [,a,b]=locationOf(id);
   const ex=v.px(a),ey=v.py(b);
   ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);
   ctx.strokeStyle='#20242e';ctx.lineWidth=3.5;ctx.stroke();ctx.strokeStyle='#ffda8e';ctx.lineWidth=1.6;ctx.stroke();
   v.pin(ex,ey,true,standalone?String(id):'',approximate);
 }
 ctx.save();ctx.translate(sx,sy);ctx.rotate(Math.PI/4);ctx.fillStyle='#fff';ctx.fillRect(-5,-5,10,10);ctx.lineWidth=2;ctx.strokeStyle='#141e2a';ctx.strokeRect(-5,-5,10,10);ctx.restore();
}
