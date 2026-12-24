// One coordinate system for the MPK cells, FC3 graphics and both overlays.
// One image pixel corresponds to one world unit. Layers are zero-based in MPK.
class MapView {
  constructor(canvas, paint, select, dragPoint) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.paint = paint;
    this.select = select;
    this.dragPoint = dragPoint;
    this.art = true;
    this.walkable = false;
    this.showStarts = true;
    this.markers = true;

    const bar = document.createElement('div');
    bar.className = 'map-tools';
    bar.innerHTML = `
      <div>
        <button id="photo" aria-pressed="true">Map</button>
        <button id="plan" aria-pressed="false">Schematic</button>
        <button id="walk" aria-pressed="false" title="Highlight walkable ground in green">Walkable</button>
        <button id="starts" aria-pressed="true" title="Show hero starting positions">Starts</button>
        <button id="pins" aria-pressed="true">Markers</button>
      </div>
      <div>
        <button id="toggleTools" aria-expanded="true">Hide controls</button>
        <button id="minus" aria-label="Zoom out">−</button>
        <button id="fit" title="Fit entire floor">Fit floor</button>
        <button id="plus" aria-label="Zoom in">+</button>
        <button id="fullscreen" aria-label="Fullscreen" title="Fullscreen (F)" aria-keyshortcuts="F">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M2 8V2H8 M12 2H18V8 M18 12V18H12 M8 18H2V12"/>
            <path d="M8 2V8H2 M18 8H12V2 M12 18V12H18 M2 12H8V18"/>
          </svg>
        </button>
      </div>
      <span class="walk-note" hidden>Green shows floor space outside fixed obstacles. Doors and character size can limit movement.</span>
      <span role="status"></span>`;
    canvas.before(bar);
    this.walkNote = bar.querySelector('.walk-note');
    this.status = bar.querySelector('[role=status]');
    this.controls = Object.fromEntries([...bar.querySelectorAll('button')].map(b => [b.id,b]));
    const b = this.controls;
    b.photo.onclick = () => {this.art = true; this.draw()};
    b.plan.onclick = () => {this.art = false; this.draw()};
    b.walk.onclick = () => {
      this.walkable = !this.walkable;
      this.walkNote.hidden = !this.walkable;
      this.draw();
    };
    b.starts.onclick = () => {
      this.showStarts = !this.showStarts;
      b.starts.setAttribute('aria-pressed', String(this.showStarts));
      this.draw();
    };
    b.pins.onclick = () => {this.markers = !this.markers; this.draw()};
    b.fit.onclick = () => this.fit();
    b.minus.onclick = () => this.zoom(1/1.6);
    b.plus.onclick = () => this.zoom(1.6);
    this.events();
    new ResizeObserver(() => this.draw()).observe(canvas);
  }

  load(name, layer, cells) {
    const key = name.slice(0,3)+'-'+layer;
    if (this.key === key) {this.fit(); return}
    this.key = key;
    this.mask = null;
    const starts = heroStarts[name.slice(0,3)];
    this.starts = starts.map(([x,y,z],i) => ({x,y,z,number:i+1})).filter(s => s.z === layer);
    this.controls.starts.textContent = 'Starts ' + this.starts.length + '/' + starts.length;
    this.controls.starts.title = 'Hero starts on this floor / total on this level';
    this.objects = window.mapObjects?.[key] || [];
    const xs = cells.map(p=>p[0]), ys = cells.map(p=>p[1]);
    // Fit the playable part, including a margin for the walls, even on sparse floors.
    this.bounds = [Math.min(...xs)-144, Math.min(...ys)-144,
                   Math.max(...xs)+144, Math.max(...ys)+176];
    const img = this.image = new Image();
    const original = document.getElementById('original');
    this.ready = this.failed = false;
    img.onload = () => {
      if (img !== this.image) return;
      this.ready = true;
      this.draw();
    };
    img.onerror = () => {
      if (img !== this.image) return;
      this.failed = true;
      original.hidden = true;
      this.draw();
    };
    img.src = 'map-art/'+key+'.webp';
    original.href = img.src;
    original.hidden = false;
    this.fit();
  }

  // Place starts before the key groups so each label has its own space.
  placeStarts(occupied) {
    if (!this.showStarts) return;
    for (const start of this.starts) {
      const ax = this.px(start.x), ay = this.py(start.y);
      if (ax < 0 || ay < 0 || ax > this.w || ay > this.h) continue;
      let x = ax, y = ay;
      search: for (const radius of [0, 24, 36, 48, 64, 80, 96, 120]) {
        for (let i=0; i<(radius ? 24 : 1); i++) {
          const u = ax + radius*Math.sin(i*Math.PI/12);
          const v = ay - radius*Math.cos(i*Math.PI/12);
          if (u<11 || v<11 || u>this.w-11 || v>this.h-11) continue;
          if (occupied.some(o => Math.abs(u-o.x)<o.w/2+12 && Math.abs(v-o.y)<o.h/2+12)) continue;
          x = u; y = v;
          break search;
        }
      }
      this.startLabels.push({x,y,ax,ay,number:start.number});
      occupied.push({x,y,w:20,h:20});
    }
  }

  drawStarts() {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = 'bold 12px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const {x,y,ax,ay,number} of this.startLabels) {
      if (x!==ax || y!==ay) {
        ctx.beginPath();
        ctx.moveTo(ax,ay);
        ctx.lineTo(x,y);
        ctx.strokeStyle = '#190f20';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = '#ff9bd1';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ff9bd1';
        ctx.fillRect(ax-2,ay-2,4,4);
      }
      ctx.beginPath();
      ctx.arc(x,y,9,0,Math.PI*2);
      ctx.strokeStyle = '#210e1f';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#ff9bd1';
      ctx.fill();
      ctx.fillStyle = '#210e1f';
      ctx.fillText(number,x,y);
    }
    ctx.restore();
  }

  drawWalkable() {
    if (!this.walkable) return;
    if (!this.mask) {
      const img = this.mask = new Image();
      img.onload = img.onerror = () => {
        if (this.mask === img) this.draw();
      };
      img.src = 'walkable/' + this.key + '.webp';
    }
    const mask = this.mask;
    if (!mask.complete || !mask.naturalWidth) {
      this.status.textContent = mask.complete ? 'Walkability mask unavailable.' : 'Loading walkability mask…';
      return;
    }
    // The mask uses one pixel per two world units, with the same origin as the map.
    this.ctx.save();
    this.ctx.globalAlpha = 0.5;
    this.ctx.drawImage(mask, this.x0, this.y0, mask.naturalWidth * 2 * this.scale,
                       mask.naturalHeight * 2 * this.scale);
    this.ctx.restore();
  }

  fit() {
    this.factor = 1;
    this.draw();
  }

  focus(x, y, scale = 1.5) {
    this.factor = Math.min(this.maximum, Math.max(1, scale/this.base));
    this.cx = x;
    this.cy = y;
    this.markers = true;
    this.draw();
  }

  zoom(factor, x=this.w/2, y=this.h/2, tx=x, ty=y) {
    // When pinching, keep the same map point between the fingers.
    this.factor = Math.min(this.maximum, Math.max(1, this.factor*factor));
    this.cx += (x-this.w/2)/this.scale - (tx-this.w/2)/(this.base*this.factor);
    this.cy += (y-this.h/2)/this.scale - (ty-this.h/2)/(this.base*this.factor);
    this.draw();
  }

  px(x) {return this.x0 + x*this.scale}
  py(y) {return this.y0 + y*this.scale}

  draw() {
    if (!this.bounds) return;
    const c=this.canvas, ctx=this.ctx, r=window.devicePixelRatio || 1;
    const w=this.w=c.clientWidth, h=this.h=c.clientHeight;
    if (!w || !h) return;
    if (c.width!==Math.round(w*r) || c.height!==Math.round(h*r)) {
      c.width=Math.round(w*r); c.height=Math.round(h*r);
    }
    ctx.setTransform(r,0,0,r,0,0);
    ctx.clearRect(0,0,w,h);
    const [left,top,right,bottom]=this.bounds;
    this.base=Math.min(w/(right-left),h/(bottom-top));
    this.maximum=Math.max(2,3/this.base);
    if (this.factor<=1) {
      this.cx=(left+right)/2;
      this.cy=(top+bottom)/2;
    } else {
      this.cx=Math.max(left,Math.min(right,this.cx));
      this.cy=Math.max(top,Math.min(bottom,this.cy));
    }
    this.scale=this.base*this.factor;
    this.x0=w/2-this.cx*this.scale;
    this.y0=h/2-this.cy*this.scale;
    this.photo=this.art && this.ready;
    const b=this.controls;
    b.photo.disabled=this.failed;
    b.photo.setAttribute('aria-pressed',String(this.art && !this.failed));
    b.plan.setAttribute('aria-pressed',String(!this.art || this.failed));
    b.walk.setAttribute('aria-pressed',String(this.walkable));
    b.pins.setAttribute('aria-pressed',String(this.markers));
    b.minus.disabled=this.factor<=1;
    b.plus.disabled=this.factor>=this.maximum;
    this.status.textContent=this.failed?'Background unavailable. Check the map-art folder.':
      this.art&&!this.ready?'Loading map…':'';
    c.style.cursor=this.factor>1?'grab':'crosshair';
    if (this.photo) {
      ctx.imageSmoothingEnabled=true;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(this.image,this.x0,this.y0,this.image.naturalWidth*this.scale,this.image.naturalHeight*this.scale);
    }
    this.startLabels = [];
    this.paint(this);
    if (this.showStarts) {
      if (!this.markers) this.placeStarts([]);
      this.drawStarts();
    }
  }

  pin(x,y,selected=false,text='',approximate=false,icon=null) {
    const ctx=this.ctx;
    const hasIcon=icon?.complete && icon.naturalWidth>0;
    const radius=hasIcon ? Math.min(14,6+this.scale*10)+(selected?2:0) :
                 selected?Math.max(9,Math.min(34,this.scale*24)):
                          Math.max(3.4,Math.min(17,this.scale*16));
    const color=selected?'#77ffdf':'#ffce67';
    ctx.save();
    ctx.beginPath();
    ctx.arc(x,y,radius,0,Math.PI*2);
    ctx.lineWidth=hasIcon?(selected?3:2.4):(selected?5:3.6);
    ctx.strokeStyle='#0c100feb';
    ctx.stroke();
    if (hasIcon) {
      ctx.fillStyle=selected?'#16433f':'#101722';
      ctx.fill();
      const ratio=(radius-1)*2/Math.max(icon.naturalWidth,icon.naturalHeight);
      const w=icon.naturalWidth*ratio,h=icon.naturalHeight*ratio;
      if (icon.style.filter) ctx.filter=icon.style.filter;
      ctx.drawImage(icon,x-w/2,y-h/2,w,h);
      ctx.filter='none';
    }
    if (radius<6 && !selected && !approximate) {ctx.fillStyle=color;ctx.fill()}
    if (approximate) ctx.setLineDash([3,3]);
    ctx.strokeStyle=color;
    ctx.lineWidth=hasIcon?(selected?2:1.2):(selected?2.8:1.9);
    ctx.stroke();
    if (text!=='') {
      ctx.setLineDash([]);
      const dx=x+(x>this.w-radius-42?-1:1)*(radius+18);
      ctx.fillStyle=color;
      ctx.strokeStyle='#0c151d';
      ctx.lineWidth=2;
      ctx.fillRect(dx-14,y-10,28,20);
      ctx.strokeRect(dx-14,y-10,28,20);
      ctx.fillStyle='#101d22';ctx.font='bold 13px system-ui';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,dx,y);
    }
    ctx.restore();
  }

  events() {
    const c=this.canvas, held=new Map();
    const relative=e=>{const r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
    let start, moved, drag;
    const pair=()=>{
      const [[x,y],[a,b]]=[...held.values()];
      return [(x+a)/2,(y+b)/2,Math.max(1,Math.hypot(x-a,y-b))];
    };
    c.addEventListener('wheel',e=>{
      e.preventDefault();
      const delta=e.deltaMode===1?e.deltaY*16:e.deltaY;
      const step=Math.abs(delta)*(e.ctrlKey ? .016 : .003);
      this.zoom(Math.exp(-Math.sign(delta)*Math.min(.48,step)),...relative(e));
    },{passive:false});
    c.onpointerdown=e=>{
      if (e.button!==0) return;
      c.setPointerCapture(e.pointerId);
      const p=relative(e);
      held.set(e.pointerId,p);
      if (held.size>1) {moved=true;drag=false;return}
      start=p; moved=false;
      drag=this.markers && this.dragPoint && (this.factor===1 || e.shiftKey || this.dragPoint(...p));
    };
    c.onpointermove=e=>{
      const prev=held.get(e.pointerId);
      if (!prev) return;
      const p=relative(e),oldPair=held.size===2 && pair();
      held.set(e.pointerId,p);
      if (held.size===2) {
        const [x,y,d]=pair();
        this.zoom(d/oldPair[2],oldPair[0],oldPair[1],x,y);
      } else if (held.size===1) {
        if (!moved && Math.hypot(p[0]-start[0],p[1]-start[1])<4) return;
        moved=true;
        if (drag) this.select(...p);
        else if (this.factor>1) {
          this.cx-=(p[0]-prev[0])/this.scale;
          this.cy-=(p[1]-prev[1])/this.scale;
          this.draw();
        }
      }
    };
    c.onpointerup=e=>{
      if (held.delete(e.pointerId) && !moved && this.markers) this.select(...relative(e));
    };
    c.onlostpointercapture=c.onpointercancel=e=>held.delete(e.pointerId);
  }
}

// Keep the buttons in place while selecting so keyboard focus stays put.
function fillChoices(group, values, label, select, count) {
  group.replaceChildren(...values.map(value => {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = value;
    button.textContent = label(value);
    if (count) {
      const badge = document.createElement('span');
      const total = count(value);
      badge.textContent = total;
      const description = total === 1 ? '1 location' : total + ' locations';
      button.title = description + ' across all floors';
      button.setAttribute('aria-label', label(value) + ', ' + description);
      button.append(badge);
    }
    button.onclick = () => select(value);
    return button;
  }));
}

function markChoice(group, value) {
  for (const button of group.children) {
    button.setAttribute('aria-pressed', String(Number(button.value) === value));
  }
}

function fillFloors(group, layers, select) {
  fillChoices(group, layers.map((_, i) => i), i => i + 1, select);
  for (const button of group.children) {
    const digit = button.textContent;
    button.setAttribute('aria-keyshortcuts', digit);
    button.title = 'Press ' + digit + ' to switch to this floor';
  }
}

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey ||
      event.metaKey || event.shiftKey) return;
  const digit = /^Numpad[1-3]$/.test(event.code) ? event.code.slice(-1) : event.key;
  if (!/^[1-3]$/.test(digit)) return;
  const target = event.target;
  if (target.isContentEditable || target.matches('input, textarea')) return;
  // A closed level picker can retain focus after a mouse selection.
  if (target.matches('select') && CSS.supports('selector(:open)') && target.matches(':open')) return;
  event.preventDefault();
  const button = document.getElementById('floor').children[Number(digit) - 1];
  if (!event.repeat && button && button.getAttribute('aria-pressed') !== 'true') button.click();
});

// Keep the existing canvas and controls mounted, including in browsers that
// only allow native fullscreen for video. ResizeObserver redraws the map.
function setupFullscreen(screen, {fullscreen, toggleTools}) {
  const active = () => screen.classList.contains('expanded');
  function setTools(visible) {
    screen.classList.toggle('map-only', !visible);
    toggleTools.textContent = visible ? 'Hide controls' : 'Show controls';
    toggleTools.setAttribute('aria-expanded', String(visible));
  }
  function expand(on) {
    screen.classList.toggle('expanded', on);
    document.documentElement.classList.toggle('map-expanded', on);
    const label = on ? 'Exit fullscreen' : 'Fullscreen';
    fullscreen.setAttribute('aria-label', label);
    fullscreen.title = label + ' (F)';
    if (!on) setTools(true);
  }
  toggleTools.onclick = () => setTools(screen.classList.contains('map-only'));
  fullscreen.onclick = async () => {
    if (document.fullscreenElement === screen) {
      await document.exitFullscreen();
    } else if (active()) {
      expand(false);
    } else {
      expand(true);
      if (document.fullscreenEnabled && screen.requestFullscreen) {
        try {
          await screen.requestFullscreen();
        } catch {
          // The viewport layout remains usable when fullscreen is denied.
        }
      }
    }
  };
  document.addEventListener('fullscreenchange', () => expand(document.fullscreenElement === screen));
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.target.isContentEditable ||
        event.target.matches('input, textarea')) return;
    if (event.target.matches('select') && CSS.supports('selector(:open)') && event.target.matches(':open')) return;
    if (event.key.toLowerCase() === 'f' || event.code === 'KeyF' ||
        (event.key === 'Escape' && active() && !document.fullscreenElement)) {
      event.preventDefault();
      fullscreen.click();
    }
  });
}
