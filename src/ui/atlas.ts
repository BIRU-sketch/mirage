import {clamp,EXTENT,DATUM,wrap,type Point} from '../world/geo.ts'
import {categories,keyOf,coords,distance,metric,type Location} from '../world/gazetteer.ts'
import {readStorage,store} from '../flight/settings.ts'
import {validPlace,frameTime,maxSaved,maxFrames} from '../flight/frames.ts'
import {scenes,sceneOf,type Light} from '../world/scenes.ts'
import {tile,lightCard,adjacent} from './album.ts'
import {weather} from '../world/weather.ts'
import type {Drone} from '../flight/drone.ts'
import {Cartography,type MapStyle,type Window,type Overlay} from './cartography.ts'
import {icon,button,el,escape,cap} from './icons.ts'

type FlyTo=(p:Location,mode:'view'|'street'|'overhead'|'entrance'|'visit',light?:Light)=>void
type Filter='picks'|'areas'|'saved'
const savedKey='mirage.atlas.v1'
const fit=(p:Point)=>Math.max(Math.abs(p.x),Math.abs(p.z))<=EXTENT
export class Atlas{
  readonly root=document.createElement('section')
  private readonly canvas:HTMLCanvasElement
  private readonly search:HTMLInputElement
  private readonly list:HTMLElement
  private readonly readout:HTMLElement
  private readonly sidebar:HTMLElement
  private view:Window={x:-300,z:-3400,scale:.104}
  private goal:Window={...this.view}
  private style:MapStyle='streets'
  private filter:Filter='picks'
  private match=false
  private drag?:{id:number,x:number,y:number,pan:boolean,v:Window}
  private ox=0
  private oy=0
  private found:Location[]=[]
  private selectIndex=-1
  private lastDraw=0
  private rerender=true
  private follow=true
  private profile:'view'|'street'|'overhead'|'entrance'='view'
  private overlays:Overlay={saved:[],labels:true,districts:true,rail:true,kinf:false}
  get nav(){return this.overlays.waypoint}
  get selected(){return this.overlays.selected}
  constructor(
    readonly chart:Cartography,readonly drone:Drone,private jump:FlyTo,
    private close:()=>void,private toast:(text:string)=>void,private capture:()=>void,
  ){
    const saved=readStorage<Partial<Overlay>>(savedKey,{})
    if(Array.isArray(saved.saved))this.overlays.saved=saved.saved.filter(validPlace).slice(0,maxSaved)
    if(validPlace(saved.waypoint))this.overlays.waypoint=saved.waypoint
    for(const key of ['labels','districts','rail','kinf'] as const){
      if(typeof saved[key]==='boolean')this.overlays[key]=saved[key]!
    }
    const r=this.root
    r.className='atlas overlay'
    r.hidden=true
    r.setAttribute('aria-label','City atlas')
    r.innerHTML=`
      <canvas class="atlas-canvas" aria-label="Map of Addis Ababa" tabindex="0"></canvas>
      <div class="map-toolbar">
        <div class="segments" aria-label="Map style">
          <button data-style="streets" class="on">Streets</button>
          <button data-style="satellite">Satellite</button>
          <button data-style="relief">Terrain</button>
        </div>
      </div>
      <div class="atlas-top">
        ${button('layers','layers','Map layers')}
        <button class="back-btn" data-act="close">${icon('close',16)} Close ${cap('M')}</button>
      </div>
      <div class="layer-options pane" hidden>
        ${([['labels','Place names'],['districts','Sub-city borders'],['rail','Light rail'],['kinf','Kinf air shuttle']] as const).map(([key,name])=>`<button data-toggle="${key}" aria-pressed="${this.overlays[key]}">${name} <i class="switch"></i></button>`).join('')}
        <button data-act="loop">Show Kinf route ${icon('road',15)}</button>
      </div>
      <div class="map-zoom">
        <div class="north">N<span></span></div>
        ${button('plus','plus','Zoom in')}${button('minus','minus','Zoom out')}${button('here','here','Centre on drone')}${button('fit','map','Show entire city')}
      </div>
      <div class="map-scale"><i></i><span></span></div>
      <div class="map-caption"></div>
      <div class="map-credit">© OpenStreetMap contributors &nbsp; · &nbsp; Copernicus DEM &amp; Sentinel 2025 &nbsp; · &nbsp; CSA / BoFED via HDX</div>
      <aside class="atlas-index pane">
        <div class="atlas-title"><div class="eyebrow">MIRAGE &nbsp; / &nbsp; 2057</div><h1>Addis Ababa</h1><span lang="am">አዲስ አበባ</span></div>
        <label class="atlas-search">${icon('search',17)}<input type="search" autocomplete="off" spellcheck="false" aria-label="Search places or coordinates" placeholder="Place or coordinates"><span>${cap('/')}</span></label>
        <div class="map-filters">
          <button data-filter="picks" class="on">Highlights</button>
          <button data-filter="areas">Sub-cities</button>
          <button data-filter="saved">${icon('save',14)} Saved</button>
        </div>
        <button class="frame-new" data-act="capture" hidden>${icon('photo',16)} Save drone view ${cap('B')}</button>
        <div class="map-list"></div>
        <div class="map-foot">
          <button data-act="here">${icon('here',15)} Your drone</button>
          <button data-act="nav" class="map-marker" hidden>${icon('pin',14)} Waypoint</button>
        </div>
      </aside>
      <div class="map-target pane" hidden></div>
    `
    this.canvas=el(r,'canvas')
    this.search=el(r,'input')
    this.list=el(r,'.map-list')
    this.readout=el(r,'.map-target')
    this.sidebar=el(r,'.atlas-index')
    this.search.addEventListener('input',()=>{
      this.selectIndex=-1
      if(this.filter!=='picks')this.setFilter('picks',false)
      this.results()
    })
    this.search.addEventListener('keydown',e=>{
      if(!this.found.length)return
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        this.selectIndex=wrap(this.selectIndex<0?(e.key==='ArrowDown'?0:-1):this.selectIndex+(e.key==='ArrowDown'?1:-1),this.found.length)
        this.list.querySelector('.focus')?.classList.remove('focus')
        const row=this.list.querySelectorAll('button')[this.selectIndex]
        row.classList.add('focus');row.scrollIntoView({block:'nearest'})
      }
      if(e.key==='Enter'){
        e.preventDefault();this.select(this.found[Math.max(this.selectIndex,0)])
        this.search.blur()
      }
    })
    r.addEventListener('click',e=>this.clicked(e))
    this.canvas.addEventListener('pointerdown',e=>this.start(e))
    this.canvas.addEventListener('pointerup',e=>this.end(e))
    this.canvas.addEventListener('lostpointercapture',()=>this.drag=undefined)
    this.canvas.addEventListener('pointermove',e=>this.move(e))
    this.canvas.addEventListener('contextmenu',e=>e.preventDefault())
    this.canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      this.zoom(Math.exp(-clamp(e.deltaY,-170,170)*.0026),e.clientX,e.clientY)
    },{passive:false})
    window.addEventListener('resize',()=>this.layout())
  }
  private persist(){
    const {saved,waypoint,districts,labels,rail,kinf}=this.overlays
    const ok=store(savedKey,{saved,waypoint,districts,labels,rail,kinf})
    el(this.root,'.map-marker').hidden=!waypoint
    if(!ok)this.toast('Storage unavailable · Changes last until reload')
    return ok
  }
  addView(p:Location){
    const saved=this.overlays.saved
    if(saved.length>=maxSaved||saved.filter(q=>q.frame).length>=maxFrames){
      this.toast('Saved views full · Remove a view in the atlas')
      return
    }
    saved.unshift(p)
    if(this.persist())this.toast('View saved · Map / Saved')
    if(!this.root.hidden){
      this.setFilter('saved')
      this.select(p)
    }
  }
  clear(){
    this.overlays.waypoint=undefined
    this.persist()
    this.rerender=true
    this.card()
  }
  open(){
    this.match=false
    this.root.hidden=false
    this.layout()
    if(this.follow){
      const {x,z}=this.drone.position
      this.view={x,z,scale:clamp((innerWidth-this.ox)/4700,.045,.148)}
      this.goal={...this.view}
    }
    this.results()
    this.card()
    el(this.root,'.map-marker').hidden=!this.nav
    this.draw()
    this.canvas.focus({preventScroll:true})
  }
  private layout(){
    if(this.root.hidden)return
    const narrow=innerWidth<=730
    const left=this.sidebar.getBoundingClientRect().right
    this.ox=narrow?innerWidth*.5:(innerWidth+left)*.5
    this.oy=innerHeight*(narrow?.43:.48)
    if(!this.readout.hidden){
      const target=this.readout.getBoundingClientRect()
      if(!narrow&&target.left-this.ox<118&&target.left-left>=196){
        this.ox=(left+target.left)*.5
      }else if(narrow||target.left-left<196){
        this.oy=Math.min(this.oy,Math.max(141,target.top-64))
      }
    }
    this.rerender=true
  }
  key(e:KeyboardEvent){
    if(document.activeElement?.matches('.frame-title')){
      if(e.key==='Escape'){e.preventDefault();this.card()}
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();this.rename()}
      return
    }
    if(e.code==='Escape'){
      if(document.activeElement===this.search){
        if(this.search.value){this.search.value='';this.results()}
        else this.search.blur()
      }else if(!el(this.root,'.layer-options').hidden)el(this.root,'.layer-options').hidden=true
      else this.close()
      return
    }
    if(document.activeElement===this.search)return
    if(e.code==='KeyM')this.close()
    if(e.code==='KeyB')this.capture()
    if(e.code==='KeyG'&&this.selected)this.travel(this.selected)
    if(e.code==='KeyV'&&this.selected&&(this.selected.visit||this.drone.doors.forPlace(this.selected)))this.jump(this.selected,'visit')
    if(e.code==='BracketLeft'||e.code==='BracketRight'){
      e.preventDefault()
      this.browse(e.code==='BracketLeft'?-1:1)
    }
    if(e.code==='Slash'){e.preventDefault();this.search.focus();this.search.select()}
    if(e.code==='Equal'||e.code==='NumpadAdd')this.zoom(1.4)
    if(e.code==='Minus'||e.code==='NumpadSubtract')this.zoom(.714)
    if(e.code==='KeyF')this.recenter()
    if(e.code.startsWith('Arrow')){
      e.preventDefault()
      this.follow=false
      this.goal.x=clamp(this.goal.x+((e.code==='ArrowRight'?1:0)-(e.code==='ArrowLeft'?1:0))*78/this.goal.scale,-EXTENT,EXTENT)
      this.goal.z=clamp(this.goal.z+((e.code==='ArrowDown'?1:0)-(e.code==='ArrowUp'?1:0))*78/this.goal.scale,-EXTENT,EXTENT)
    }
  }
  private travel(place:Location){
    const light=this.match&&this.profile==='view'?sceneOf(place):undefined
    this.jump(place,this.profile,light)
  }
  private browse(step:number){
    const active=this.selected?sceneOf(this.selected):undefined
    const scene=adjacent(active,this.found,scenes,step)
    if(!scene)return
    this.select(scene.place,true,true)
    const activeRow=this.list.querySelector<HTMLButtonElement>('.picked')
    activeRow?.scrollIntoView({block:'nearest'})
    if(this.list.contains(document.activeElement))(activeRow??this.canvas).focus({preventScroll:true})
  }
  private setFilter(f:Filter,reset=true){
    this.filter=f;this.selectIndex=-1
    if(reset)this.search.value=''
    this.root.querySelectorAll<HTMLElement>('[data-filter]').forEach(b=>b.classList.toggle('on',b.dataset.filter===f))
    this.results()
  }
  private results(){
    const q=this.search.value.trim()
    const {gaz}=this.chart
    el(this.root,'.frame-new').hidden=this.filter!=='saved'||!!q
    const custom=q?this.overlays.saved.filter(p=>p.frame&&p.name.toLowerCase().includes(q.toLowerCase())):[]
    this.found=q?[...custom,...gaz.search(q)]:this.filter==='areas'?gaz.places.filter(p=>p.type==='district'):this.filter==='saved'?this.overlays.saved:gaz.featured
    this.list.innerHTML=this.found.map((p,i)=>{
      const picked=this.selected&&keyOf(this.selected)===keyOf(p)
      const f=p.frame
      const subtitle=f?frameTime(f)+' · '+weather[f.preset].label:p.premise?'Entrance · '+(gaz.district(p)?.name??categories[p.type]):p.am&&p.am!==p.name?p.am:categories[p.type]
      const mark=tile(p)
      return `<button class="destination ${picked?'picked':''}" data-result="${i}">
        ${mark}<div><b>${escape(p.name)}</b><span>${escape(subtitle)}</span></div>
        <small>${metric(distance(p,this.drone.position))}</small>
      </button>`
    }).join('')||(q?'<div class="empty">No matching locations.<br>Try a street name or coordinates inside the flight area.</div>':'<div class="empty">Press B during flight to save a view with its time and weather. Bookmark a place on its map card.</div>')
    this.list.scrollTop=0
  }
  private select(p?:Location,recenter=true,browse=false){
    if(!browse)this.match=false
    this.overlays.selected=p
    if(p){
      if(p.kinf!==undefined&&!this.overlays.kinf){
        this.overlays.kinf=true
        el(this.root,'[data-toggle=kinf]').setAttribute('aria-pressed','true')
      }
      this.follow=false
      if(recenter){
        const s=p.type==='district'?.111:p.type==='area'?.247:Math.max(p.type==='market'&&p.view?1.12:.265,this.view.scale)
        this.goal={x:p.x,z:p.z,scale:s}
      }
      this.profile=p.view?'view':'overhead'
    }
    this.list.querySelectorAll<HTMLElement>('[data-result]').forEach(b=>{
      const place=this.found[Number(b.dataset.result)]
      b.classList.toggle('picked',!!p&&!!place&&keyOf(place)===keyOf(p))
    })
    this.rerender=true
    this.card()
  }
  private rename(){
    const p=this.selected
    const title=this.readout.querySelector<HTMLInputElement>('.frame-title')?.value.trim()
    if(!p?.frame||!title)return
    if(this.nav&&keyOf(this.nav)===keyOf(p))this.nav.name=title
    p.name=title
    const previous=this.overlays.saved.find(q=>keyOf(p)===keyOf(q))
    if(previous)previous.name=title
    this.persist()
    this.results()
    this.card()
    this.rerender=true
  }
  private card(edit=false,removing=false){
    const p=this.selected
    this.readout.hidden=!p
    if(!p){this.readout.replaceChildren();this.layout();return}
    const district=this.chart.gaz.district(p)
    const f=p.frame
    const gate=p.kinf===undefined?undefined:this.chart.service.info(p.kinf)
    const elevation=(gate?.stop.y??this.drone.terrain.at(p.x,p.z))+DATUM
    const board=gate?`<button class="service-board" data-act="route" title="Next rooftop stop · Simulation paused in atlas">${icon('pause',13)}<span>${gate.status}</span><strong>${icon('east',13)}${escape(gate.target.name.slice(7))}</strong></button>`:''
    const saved=this.overlays.saved.some(s=>keyOf(p)===keyOf(s)),nav=this.nav&&keyOf(this.nav)===keyOf(p)
    const options=p.view?['view','overhead','street']:['overhead','street']
    const entrance=this.drone.doors.forPlace(p)
    const visit=entrance||p.visit
    if(entrance)options.splice(1,0,'entrance')
    const actions=f?button('edit','edit','Rename view','',16)+button('forget','remove','Remove saved view','',16):
      button('save','save',saved?'Remove bookmark':'Save place',saved?'warm':'',16)
    this.readout.innerHTML=`
      ${lightCard(p,this.match,this.profile==='view')}
      <div class="target-head"><div class="eyebrow">${icon(f?'photo':p.type,14)} ${f?'Saved view':categories[p.type]} <i>·</i> ${escape(district?.name??'Oromia')}</div>
        ${actions}
        ${button('unpick','close','Dismiss place','',16)}</div>
      ${edit?`<div class="rename-box"><input class="frame-title" maxlength="52" aria-label="View name" value="${escape(p.name)}">${button('rename','check','Apply name','warm',16)}${button('cancel','close','Cancel rename','',16)}</div>`:`<h2>${escape(p.name)}</h2>`}
      <div class="target-info">${coords(p,4)} &nbsp; · &nbsp; ${p.frame&&p.view?Math.round(p.view[2]).toLocaleString('en')+' m AGL':Math.round(elevation).toLocaleString('en')+' m ASL'}</div>
      ${board}
      <div class="arrival">${options.map(mode=>`<button data-arrive="${mode}" class="${mode===this.profile?'on':''}">${mode==='view'?(f?'As saved':p.premise?'Entrance':'Viewpoint'):mode==='overhead'?'Overhead':mode==='entrance'?'Entrance':'Street'}</button>`).join('')}</div>
      ${visit&&!removing&&!edit?`<button class="visit-target" data-act="visit">${icon('enter',16)} Fly inside ${cap('V')}</button>`:''}
      <div class="target-cta">
        ${removing?`<button class="primary" data-act="delete">${icon('remove',16)} Remove view</button><button class="secondary" data-act="cancel">Cancel</button>`:
        `<button class="primary" data-act="fly">${icon('fly',16)} ${f&&this.profile==='view'?'Recall view':this.profile==='entrance'||p.premise&&this.profile==='view'?'Go to entrance':'Jump here'} ${cap('G')}</button>
        <button class="secondary ${nav?'warm':''}" data-act="pin">${icon('pin',15)} ${nav?'Clear':'Waypoint'}</button>`}
      </div>`
    this.layout()
    if(edit)el<HTMLInputElement>(this.readout,'.frame-title').select()
  }
  private clicked(e:MouseEvent){
    const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button')
    if(!b)return
    const {act,style,filter,result,toggle,arrive}=b.dataset
    if(result!==undefined){
      this.select(this.found[Number(result)])
      if(innerWidth<=730)this.canvas.focus({preventScroll:true})
    }
    if(filter)this.setFilter(filter as Filter)
    if(style){
      this.style=style as MapStyle
      this.root.querySelectorAll('[data-style]').forEach(t=>t.classList.toggle('on',t===b))
    }
    if(toggle){
      const k=toggle as 'labels'|'rail'|'districts'|'kinf'
      this.overlays[k]=!this.overlays[k];b.setAttribute('aria-pressed',String(this.overlays[k]))
      this.persist()
    }
    if(arrive){this.profile=arrive as typeof this.profile;this.match=false;this.card()}
    const p=this.selected
    switch(act){
      case 'previous':case 'next':{
        this.browse(act==='previous'?-1:1)
        this.readout.querySelector<HTMLButtonElement>('[data-act="'+act+'"]')?.focus({preventScroll:true})
      }break
      case 'match':{
        this.match=!this.match
        this.card()
        this.readout.querySelector<HTMLButtonElement>('[data-act="match"]')?.focus({preventScroll:true})
      }break
      case 'loop':this.showRoute();break
      case 'route':if(p?.kinf!==undefined)this.select(this.chart.service.info(p.kinf).target);break
      case 'close':this.close();break
      case 'layers':{
        const layer=el(this.root,'.layer-options');layer.hidden=!layer.hidden;break
      }
      case 'plus':this.zoom(1.55);break
      case 'minus':this.zoom(1/1.55);break
      case 'fit':this.follow=false;this.goal={x:0,z:0,scale:this.minimum()};break
      case 'here':this.recenter();break
      case 'capture':this.capture();break
      case 'edit':this.card(true);break
      case 'rename':this.rename();break
      case 'cancel':this.card();break
      case 'forget':this.card(false,true);break
      case 'delete':if(p?.frame){
        this.overlays.saved=this.overlays.saved.filter(q=>keyOf(q)!==keyOf(p))
        if(this.nav&&keyOf(this.nav)===keyOf(p))this.overlays.waypoint=undefined
        if(this.persist())this.toast('View removed')
        this.select();this.results()
      }break
      case 'unpick':this.select();break
      case 'nav':this.select(this.nav);break
      case 'save':if(p){
        const i=this.overlays.saved.findIndex(q=>keyOf(q)===keyOf(p))
        if(i<0&&this.overlays.saved.length>=maxSaved){this.toast('Saved places full · Remove a bookmark first');break}
        if(i<0){this.overlays.saved.unshift(p);this.toast('Location saved')}
        else{this.overlays.saved.splice(i,1);this.toast('Bookmark removed')}
        this.persist();this.results();this.card()
      }break
      case 'pin':if(p){
        if(this.nav&&keyOf(this.nav)===keyOf(p)){this.clear();this.toast('Waypoint cleared')}
        else{this.overlays.waypoint=p;this.persist();this.card();this.toast('Waypoint set')}
      }break
      case 'fly':if(p)this.travel(p);break
      case 'visit':if(p)this.jump(p,'visit');break
    }
    this.rerender=true
  }
  private recenter(){
    const {x,z}=this.drone.position
    this.follow=true
    this.select()
    this.goal={x,z,scale:.22}
  }
  private showRoute(){
    this.follow=false
    this.select()
    el(this.root,'.layer-options').hidden=true
    el(this.root,'[data-toggle=kinf]').setAttribute('aria-pressed','true')
    this.overlays.kinf=true
    const stations=this.chart.service.line.stops
    const east=stations.map(p=>p.x),south=stations.map(p=>p.z)
    const west=Math.min(...east),north=Math.min(...south)
    const dx=Math.max(...east)-west,dz=Math.max(...south)-north
    const room=innerWidth-this.ox
    const width=room*2-Math.min(176,.46*room)
    const scale=clamp(Math.min(width/dx,(innerHeight-208)/dz),this.minimum(),2.7)
    this.goal={x:west+dx*.5+24/scale,z:north+dz*.5,scale}
    this.search.value='Kinf'
    this.setFilter('picks',false)
    this.persist()
  }
  afterJump(){this.follow=true;this.select()}
  private minimum(){return Math.min((innerWidth-this.ox)*1.87,innerHeight*.92)/(EXTENT*2)}
  private world(x:number,y:number){return{x:this.view.x+(x-this.ox)/this.view.scale,z:this.view.z+(y-this.oy)/this.view.scale}}
  private zoom(factor:number,x=this.ox,y=this.oy){
    const base=this.world(x,y),s=clamp(this.goal.scale*factor,this.minimum(),2.7)
    this.follow=false
    this.goal={x:clamp(base.x-(x-this.ox)/s,-EXTENT,EXTENT),z:clamp(base.z-(y-this.oy)/s,-EXTENT,EXTENT),scale:s}
  }
  private start(e:PointerEvent){
    this.canvas.setPointerCapture(e.pointerId)
    this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan:false,v:{...this.view}}
    this.goal={...this.view}
    el(this.root,'.layer-options').hidden=true
  }
  private move(e:PointerEvent){
    const d=this.drag
    if(!d||d.id!==e.pointerId)return
    const x=e.clientX-d.x,y=e.clientY-d.y
    if(!d.pan&&Math.hypot(x,y)<4)return
    d.pan=true;this.follow=false
    this.view.x=clamp(d.v.x-x/d.v.scale,-EXTENT,EXTENT)
    this.view.z=clamp(d.v.z-y/d.v.scale,-EXTENT,EXTENT)
    this.goal={...this.view}
    this.rerender=true
  }
  private end(e:PointerEvent){
    if(!this.drag||this.drag.pan)return
    const x=e.clientX,y=e.clientY,p=this.world(x,y)
    const hit=this.chart.hits.filter(q=>Math.hypot(q.x-x,q.y-y)<14)
      .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]
    if(hit)this.select(hit.p,false)
    else if(fit(p)){
      const road=this.chart.network.closest(p.x,p.z,Math.min(50,7/this.view.scale),2,6)
      const street=road?.route.name?this.chart.gaz.names[road.route.name]:''
      this.select({...p,name:street||'Dropped pin',type:'pin'},false)
    }else this.select()
    if(e.button===2&&this.selected){
      this.overlays.waypoint=this.selected;this.card();this.persist();this.toast('Waypoint set')
    }
  }
  tick(dt:number,now:number){
    if(this.root.hidden)return
    const s=this.goal.scale
    const diff=distance(this.view,this.goal)*s+Math.abs(this.view.scale/s-1)*innerWidth
    if(diff>.16){
      const a=1-Math.exp(-dt*16)
      this.view.x+=(this.goal.x-this.view.x)*a
      this.view.z+=(this.goal.z-this.view.z)*a
      this.view.scale=Math.exp(Math.log(this.view.scale)*(1-a)+Math.log(s)*a)
      this.rerender=true
    }else if(diff>0){this.view={...this.goal};this.rerender=true}
    if((this.rerender||this.chart.dirty)&&now-this.lastDraw>23){
      this.draw();this.lastDraw=now
    }
  }
  private draw(){
    this.rerender=false
    this.chart.render(this.canvas,this.view,this.style,this.overlays,this.drone,this.ox,this.oy)
    const step=[10,20,50,100,200,500,1000,2000,5000,10000].findLast(m=>m*this.view.scale<=117)??10
    el(this.root,'.map-scale i').style.width=step*this.view.scale+'px'
    el(this.root,'.map-scale span').textContent=metric(step)
    el(this.root,'.map-caption').textContent=coords(this.view,4)
  }
}

