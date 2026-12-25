import {EXTENT,OUTER,clamp,radians,type Point} from '../world/geo.ts'
import {fromCell,cellId,bundleId} from '../world/packets.ts'
import {Way,Network,keyAt} from '../world/network.ts'
import {type District,Gazetteer,type Location,keyOf,skyStops} from '../world/gazetteer.ts'
import {ServiceMap,airColor} from './service.ts'
import type {Drone} from '../flight/drone.ts'
import {binary,type Assets} from '../world/assets.ts'
import {replaced} from '../world/parcels.ts'
import {indoorMap} from './indoorMap.ts'
import {LandmarkPlans} from './plans.ts'

export type MapStyle='streets'|'satellite'|'relief'
export type Window=Point & {scale:number}
export type Overlay={selected?:Location,waypoint?:Location,saved:Location[],districts:boolean,labels:boolean,rail:boolean,kinf:boolean}
type Ctx=CanvasRenderingContext2D
const mono='Plex, Amharic, monospace',face='Manrope, Amharic, sans-serif'
const colors=['#405150','#435152','#4a5657','#6a7675','#9aa39d','#b8b9ab','#8dd3b6','#728b82','#2c6e8a','#b0bab6','#66746e']
const widths=[.76,.89,1.1,1.35,1.85,2.5,1.7,1.4,1.5,4,2]
const gold='#ffc785'
const scaled=(v:number,length:number)=>Math.round(v*length)
const image=async (src:string)=>{
  const im=new Image()
  im.src=src
  await im.decode()
  return im
}
function text(g:Ctx,label:string,x:number,y:number,font:string,color:string,edge=3.65){
  g.lineWidth=edge
  g.strokeStyle='#0b181bf2'
  g.fillStyle=color
  g.font=font
  g.strokeText(label,x,y)
  g.fillText(label,x,y)
}
function path(g:Ctx,points:number[][]){
  g.beginPath()
  g.moveTo(points[0][0],points[0][1])
  for(const [x,z] of points)g.lineTo(x,z)
}
export const resizeCanvas=(canvas:HTMLCanvasElement,maxDpr=2)=>{
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const pixelRatio=Math.min(devicePixelRatio,maxDpr)
  if(canvas.width!==scaled(pixelRatio,w))canvas.width=scaled(pixelRatio,w)
  if(canvas.height!==scaled(pixelRatio,h))canvas.height=scaled(pixelRatio,h)
  const g=canvas.getContext('2d')!
  g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  return {w,h,g}
}

/** Small, independent tile cache for close atlas zoom, including distant
 * searches. There is no need to move the 3D camera to inspect a block. */
export class PlanCache{
  private plans=new Map<number,Path2D>()
  private queue=new Set<number>()
  private loaded=new Set<number>()
  private visible=new Set<number>()
  private failures=new Map<number,number>()
  private pending=0
  constructor(private parts:Set<number>,private invalidate:()=>void){}
  private async read(id:number){
    this.pending++
    try{
      const bytes=await binary('/world/blocks/'+id+'.bin.gz')
      const offsets=new Uint32Array(bytes,0,17),view=new DataView(bytes)
      for(let i=0;i<16;i++){
        const cid=cellId(id,i),[ox,oz]=fromCell(cid)
        const path=new Path2D()
        for(let q=offsets[i];q<offsets[i+1];q+=16+view.getUint8(q+15)*4){
          const x=ox+view.getUint16(q,true)/32,z=oz+view.getUint16(q+2,true)/32,n=view.getUint8(q+15)
          if(replaced(x,z,view.getUint16(q+4,true)/16,view.getUint16(q+6,true)/16,view.getInt16(q+8,true)*Math.PI/32768))continue
          if(n){
            for(let j=0;j<n;j++){
              const u=x+view.getInt16(q+16+j*4,true)/16,v=z+view.getInt16(q+18+j*4,true)/16
              if(j)path.lineTo(u,v)
              else path.moveTo(u,v)
            }
          }else{
            const a=view.getInt16(q+8,true)*Math.PI/32768
            const w=view.getUint16(q+4,true)/32,d=view.getUint16(q+6,true)/32
            const wx=w*Math.cos(a),wz=w*Math.sin(a),dx=-d*Math.sin(a),dz=d*Math.cos(a)
            path.moveTo(x-wx-dx,z-wz-dz);path.lineTo(x+wx-dx,z+wz-dz)
            path.lineTo(x+wx+dx,z+wz+dz);path.lineTo(x-wx+dx,z-wz+dz)
          }
          path.closePath()
        }
        this.plans.set(cid,path)
      }
      this.loaded.add(id)
      if(this.loaded.size>20){
        const old=Array.from(this.loaded).find(key=>!this.visible.has(key))
        if(old===undefined)return
        for(let i=0;i<16;i++)this.plans.delete(cellId(old,i))
        this.loaded.delete(old)
      }
    }catch(error){
      console.warn('Atlas tile unavailable',id,error)
      this.failures.set(id,performance.now()+10000)
    }finally{this.queue.delete(id);this.pending--;this.invalidate()}
  }
  prepare(tiles:number[]){
    this.visible.clear()
    for(const tile of tiles)this.visible.add(bundleId(tile))
    for(const id of this.visible)if(this.loaded.delete(id))this.loaded.add(id)
  }
  draw(g:Ctx,id:number){
    const plan=this.plans.get(id)
    if(plan){g.fill(plan);return}
    const bundle=bundleId(id)
    if((this.failures.get(bundle)??0)>performance.now())return
    if(this.pending>=2||this.queue.has(bundle)||!this.parts.has(bundle))return
    this.queue.add(bundle)
    void this.read(bundle)
  }
}

export class Cartography{
  readonly service:ServiceMap
  readonly landmarks=new LandmarkPlans()
  readonly hits:{x:number,y:number,p:Location}[]=[]
  private roads=new Map<number,Path2D[]>()
  private canopies?:Path2D[]
  private plans:PlanCache
  private hover?:District
  private satellite?:HTMLImageElement|ImageBitmap
  private loadingPhoto=false
  private satellitePhoto(){
    if(this.satellite)return this.satellite
    const source=this.assets.ortho.image
    if(source instanceof HTMLImageElement||typeof ImageBitmap!=='undefined'&&source instanceof ImageBitmap){
      this.satellite=source
      return this.satellite
    }
    if(!this.loadingPhoto){
      this.loadingPhoto=true
      image('/world/ortho.jpg').then(p=>{
        this.satellite=p
        this.dirty=true
      }).catch(()=>{this.loadingPhoto=false})
    }
    return undefined
  }
  dirty=true
  private constructor(
    readonly gaz:Gazetteer,readonly network:Network,private assets:Assets,
    private chart:HTMLImageElement,private contours:HTMLImageElement,
    readonly routes:number[][][],parts:Set<number>,
  ){
    this.plans=new PlanCache(parts,()=>this.dirty=true)
    this.service=new ServiceMap(assets.kinf)
  }
  static async create(assets:Assets,network:Network,parts:Set<number>){
    const [index,map,topo]=await Promise.all([
      Gazetteer.load(assets.transit.stops),image('/world/chart.webp'),image('/world/relief.webp'),
    ])
    return new Cartography(index,network,assets,map,topo,[assets.transit.paths[0],assets.transit.paths[2]],parts)
  }
  /** Major lines in a single path per class for city-scale zoom. */
  private largeScale(kind:number){
    if(!this.roads.has(-kind)){
      const path=new Path2D()
      for(const route of this.network.routes){
        if(route.kind!==kind)continue
        const a=route.points
        path.moveTo(a[0],a[1])
        let x=a[0],z=a[1]
        for(let i=3;i<a.length;i+=3){
          if(i+3===a.length || (a[i]-x)**2+(a[i+1]-z)**2>1444){
            x=a[i];z=a[i+1];path.lineTo(x,z)
          }
        }
      }
      this.roads.set(-kind,[path])
    }
    return this.roads.get(-kind)![0]
  }
  private roadsIn(id:number){
    let paths=this.roads.get(id)
    if(paths)return paths
    paths=Array.from({length:11},()=>new Path2D())
    let last=[-1,-1]
    for(const {index,i} of this.network.tiles[id]){
      const route=this.network.routes[index]
      const p=route.points,path=paths[route.kind]
      if(last[0]!==index||last[1]!==i-3)path.moveTo(p[i],p[i+1])
      path.lineTo(p[i+3],p[i+4])
      last=[index,i]
    }
    if(this.roads.size>1350)for(const id of this.roads.keys()){if(id>=0){this.roads.delete(id);break}}
    this.roads.set(id,paths)
    return paths
  }
  private drawMarket(g:Ctx){
    if(!this.canopies){
      const layers=[new Path2D(),new Path2D(),new Path2D()]
      for(const {x,z,dx,dz,color} of this.assets.market){
        const m=layers[[0,1,0,2,1,2,0][color]]
        const a=dx*1.98,b=dz*1.98,c=-dz*1.56,d=dx*1.56
        m.moveTo(x-a-c,z-b-d);m.lineTo(x+a-c,z+b-d)
        m.lineTo(x+a+c,z+b+d);m.lineTo(x-a+c,z-b+d);m.closePath()
      }
      this.canopies=layers
    }
    for(const [i,path] of this.canopies.entries()){
      g.fillStyle=['#75b6de','#ed9d62','#ceba8c'][i]
      g.fill(path)
    }
  }
  private draw(g:Ctx,w:number,h:number,ox:number,oy:number,v:Window,style:MapStyle,mini:boolean,opts:Overlay){
    const s=v.scale
    g.fillStyle='#0f1b20';g.fillRect(0,0,w,h)
    g.save()
    g.translate(ox,oy);g.scale(s,s);g.translate(-v.x,-v.z)
    g.beginPath();g.rect(-EXTENT,-EXTENT,EXTENT*2,EXTENT*2);g.clip()
    const photo=style==='satellite'?this.satellitePhoto():undefined
    if(photo){
      g.drawImage(photo,-OUTER,-OUTER,OUTER*2,OUTER*2)
      g.fillStyle='#13222844';g.fillRect(-EXTENT,-EXTENT,EXTENT*2,EXTENT*2)
    }else g.drawImage(style==='relief'?this.contours:this.chart,-EXTENT,-EXTENT,EXTENT*2,EXTENT*2)
    g.lineJoin='round';g.lineCap='round'
    if(!mini&&opts.districts){
      g.strokeStyle=photo?'#efede8cc':'#9cadb182'
      g.lineWidth=1/s
      g.setLineDash([4/s,6/s])
      this.hover=this.gaz.district(opts.selected??v)
      for(const d of this.gaz.districts){
        path(g,d.poly)
        g.stroke()
        if(this.hover===d){g.fillStyle='#ffc6810d';g.fill()}
      }
      g.setLineDash([])
    }
    const left=v.x-ox/s,up=v.z-oy/s,right=left+w/s,bottom=up+h/s
    const a=keyAt(left-145,up-145),b=keyAt(right+145,bottom+145)
    const tiles:number[]=[]
    const detailed=s>.107||mini
    if(detailed){
      for(let iz=Math.floor(a/80);iz<=Math.floor(b/80);iz++){
        for(let ix=a%80;ix<=b%80;ix++)tiles.push(iz*80+ix)
      }
    }
    if(!mini&&s>.35&&Math.max(w,h)/s<6500&&style==='streets'){
      g.fillStyle='#647374'
      g.globalAlpha=clamp((s-.35)*.93,0,.72)
      this.plans.prepare(tiles)
      for(const id of tiles)this.plans.draw(g,id)
      this.landmarks.draw(g,left,up,right,bottom)
      if(s>.73&&left< -1984&&right> -2948&&up< -4840&&bottom> -5936)this.drawMarket(g)
    }
    for(const k of [8,0,1,2,7,3,4,5,10,9]){
      if(!detailed&&(k<3||k===10||k===7)||k===0&&(mini||s<.34)||k===1&&s<.132||photo&&k<3)continue
      const width=Math.max(k<3?widths[k]*.59:.75,Math.min(widths[k]*clamp(s*6.2,.48,1.3)+s*(k>2?2:.63),k>=9?10:7))
      g.strokeStyle=photo?(k===8?'#70bedc':'#fff4da'):colors[k]
      g.lineWidth=width/s
      g.globalAlpha=photo?.54:k<3?.84:!detailed&&k===3?.57:.98
      if(detailed)for(const id of tiles)g.stroke(this.roadsIn(id)[k])
      else g.stroke(this.largeScale(k))
    }
    g.globalAlpha=1
    if(opts.rail){
      for(let i=0;i<this.routes.length;i++){
        path(g,this.routes[i])
        g.strokeStyle='#0b2524'
        g.lineWidth=(mini?2.65:4.15)/s;g.stroke()
        g.strokeStyle=i===0?'#7adbbb':'#7ebee2'
        g.lineWidth=(mini?1.2:2)/s;g.stroke()
      }
    }
    if(opts.kinf)this.service.draw(g,s,mini)
    g.restore()
  }
  private arrow(g:Ctx,x:number,y:number,heading:number,mini:boolean){
    g.save()
    g.translate(x,y)
    g.rotate(heading*radians)
    const r=mini?8:9
    const focus=g.createRadialGradient(0,0,3,0,0,54)
    focus.addColorStop(0,'rgba(255,200,115,.41)')
    focus.addColorStop(1,'rgba(255,200,115,0)')
    g.fillStyle=focus;g.beginPath();g.moveTo(0,0);g.arc(0,0,54,-2.24,-.9);g.fill()
    g.fillStyle=gold;g.strokeStyle='#201d17';g.lineWidth=1.8
    g.beginPath();g.moveTo(0,-r*1.5);g.lineTo(r,r);g.lineTo(0,r*.53);g.lineTo(-r,r);g.closePath();g.stroke();g.fill()
    g.restore()
  }
  floor(canvas:HTMLCanvasElement,d:Drone,big=false){
    const context=resizeCanvas(canvas,big?2:1.75)
    if(!context||!d.section)return
    const {g,w,h}=context,q=indoorMap(g,w,h,d.section,d.position,big)
    g.save();g.translate(q.x,q.y)
    if(!big)g.scale(.591,.591)
    this.arrow(g,0,0,d.heading,!big)
    g.restore()
  }
  mini(canvas:HTMLCanvasElement,drone:Drone,waypoint?:Location){
    if(drone.section)return this.floor(canvas,drone)
    const context=resizeCanvas(canvas,1.67)
    if(!context)return
    const {g,w,h}=context,x=w/2,y=h/2,pos=drone.position
    const entrance=drone.doors.nearest
    const nearby=entrance&&drone.altitude<48&&drone.speed<21
    const span=nearby?Math.max(152,2.72*Math.hypot(pos.x-entrance.f.x,pos.z-entrance.f.z)):clamp(1090+drone.altitude*.86,1050,3550)
    const v={x:pos.x,z:pos.z,scale:w/span}
    this.draw(g,w,h,x,y,v,'streets',true,{saved:[],districts:false,labels:false,rail:true,kinf:waypoint?.kinf!==undefined})
    const vignette=g.createRadialGradient(x,y,0,x,y,x)
    vignette.addColorStop(0,'#070c1200');vignette.addColorStop(.72,'#08141617');vignette.addColorStop(1,'#03090eb5')
    g.fillStyle=vignette;g.fillRect(0,0,w,h)
    for(const p of this.gaz.featured){
      if(p.kinf!==undefined)continue
      const u=(p.x-v.x)*v.scale,t=(p.z-v.z)*v.scale
      if(u*u+t*t>(x-6)**2||u*u+t*t<130)continue
      g.beginPath();g.arc(x+u,y+t,2.8,0,Math.PI*2);g.lineWidth=1;g.strokeStyle='#111f20';g.fillStyle='#f8e2bd';g.stroke();g.fill()
    }
    if(waypoint){
      const dx=waypoint.x-v.x,dz=waypoint.z-v.z
      const k=Math.min(v.scale,(x-9)/(Math.hypot(dx,dz)||1))
      const u=x+dx*k,t=y+dz*k
      g.beginPath();g.moveTo(x,y);g.lineTo(u,t);g.strokeStyle=gold;g.setLineDash([2,3]);g.lineWidth=1.5;g.stroke()
      g.setLineDash([])
      g.save();g.translate(u,t);g.rotate(.7854);g.fillStyle=gold;g.fillRect(-4,-4,8,8);g.restore()
    }
    if(nearby){
      const f=entrance.f,u=x+(f.x-v.x)*v.scale,t=y+(f.z-v.z)*v.scale
      const b=Math.max(5,entrance.w*v.scale*.5)
      g.save()
      g.translate(u,t);g.rotate(f.a)
      g.lineWidth=2.35;g.strokeStyle='#0d1c24'
      g.beginPath();g.moveTo(-b,3.4);g.lineTo(-b,-1);g.lineTo(b,-1);g.lineTo(b,3.4);g.stroke()
      g.lineWidth=1.33;g.strokeStyle='#7ff1c1';g.stroke()
      g.fillStyle='#7ff1c1';g.beginPath();g.moveTo(0,1);g.lineTo(3.7,6.8);g.lineTo(-3.7,6.8);g.fill()
      g.restore()
    }
    this.arrow(g,x,y,drone.heading,true)
  }
  render(canvas:HTMLCanvasElement,v:Window,style:MapStyle,opts:Overlay,drone:Drone,ox:number,oy:number){
    const ctx=resizeCanvas(canvas,1.6)
    if(!ctx)return
    const {w,h,g}=ctx
    this.hits.length=0
    this.dirty=false
    this.draw(g,w,h,ox,oy,v,style,false,opts)
    g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
    const pixel=(p:Point)=>({x:ox+(p.x-v.x)*v.scale,y:oy+(p.z-v.z)*v.scale})
    const {x:dx,y:dy}=pixel(drone.position)
    if(opts.waypoint){
      const {x,y}=pixel(opts.waypoint)
      g.strokeStyle=gold;g.lineWidth=1.6;g.setLineDash([5,6])
      g.beginPath();g.moveTo(dx,dy);g.lineTo(x,y);g.stroke();g.setLineDash([])
    }
    const occupied:number[][]=[]
    const fit=(x:number,y:number,r:number,t:number,force=false)=>{
      if(!force&&occupied.some(([u,v,a,b])=>Math.abs(u-x)<a+r&&Math.abs(v-y)<t+b))return false
      occupied.push([x,y,r,t]);return true
    }
    if(opts.labels&&opts.districts&&v.scale<.156){
      for(const d of this.gaz.districts){
        const [x,z]=d.center,p=pixel({x,z})
        if(opts.kinf&&skyStops.some(q=>Math.abs(q.x-x)*v.scale<d.name.length*3.6+10&&Math.abs(q.z-z)*v.scale<28))continue
        if(!fit(p.x,p.y,d.name.length*3.6,10))continue
        const selected=d===this.hover
        text(g,d.name.toUpperCase(),p.x,p.y,'700 11px '+face,selected?'#f7cf93':'#b9ccca',3)
      }
    }
    const saved=new Set(opts.saved.map(keyOf)),features=new Set(this.gaz.featured)
    const candidates=[opts.selected,opts.waypoint,...opts.saved,...(opts.kinf?skyStops:[]),...this.gaz.featured]
    if(v.scale>.075)for(const p of this.gaz.places){
      if(features.has(p)||p.type==='district'||p.type==='road'||p.premise&&v.scale<.817)continue
      if(p.type==='area'||p.type==='station'&&v.scale>.16||v.scale>.235)candidates.push(p)
    }
    const seen=new Set<string>()
    for(const p of candidates){
      if(!p)continue
      const {x,y}=pixel(p)
      if(x<0||y<0||x>w||y>h)continue
      const id=keyOf(p)
      if(seen.has(id))continue
      seen.add(id)
      const chosen=opts.selected&&keyOf(opts.selected)===id
      const pinned=opts.waypoint&&keyOf(opts.waypoint)===id
      const fav=saved.has(id)
      if(p.kinf!==undefined&&!opts.kinf&&!chosen&&!pinned&&!fav)continue
      const major=chosen||pinned||fav||!!p.view&&!p.premise
      const stop=p.kinf!==undefined
      const small=stop&&v.scale<.12&&!chosen&&!pinned
      const icon=small?4.4:major?7:3.4
      if(!fit(x,y,small?5.5:icon+5,small?5.5:icon+5,!!(chosen||pinned||stop&&v.scale>.039)))continue
      const color=chosen||pinned?gold:fav?'#f4d688':p.premise?'#8fdfbf':p.kinf!==undefined?airColor:p.type==='park'?'#99d292':p.type==='station'||p.type==='transit'?'#9adacb':'#fcfaf1'
      if(chosen){
        g.beginPath();g.arc(x,y,19,0,Math.PI*2)
        g.fillStyle='#ffc67d35';g.fill();g.strokeStyle=gold;g.lineWidth=1.5;g.stroke()
      }
      g.save()
      g.translate(x,y)
      g.beginPath()
      if(p.type==='skyline'||pinned||p.type==='pin'){
        g.rotate(Math.PI/4);g.rect(-icon*.77,-icon*.77,icon*1.54,icon*1.54)
      }else g.arc(0,0,icon,0,Math.PI*2)
      g.strokeStyle=color;g.fillStyle='#152222';g.lineWidth=major?1.9:1
      g.fill();g.stroke()
      if(major){g.fillStyle=color;g.fillRect(-2.2,-2.2,4.4,4.4)}
      g.restore()
      this.hits.push({x,y,p})
      if(!chosen&&!pinned&&(!opts.labels||v.scale<.052&&!fav))continue
      const label=small?this.service.line.stops[p.kinf!].name:p.name.length>29?p.name.slice(0,26)+'…':p.name
      const ly=y+(chosen?32:major?21:15)
      const r=Math.min(110,label.length*3.66+4)
      const options=stop&&!chosen&&!pinned?[[x,ly],[x,y-21],[x+12+r,y],[x-12-r,y]]:[[x,ly]]
      for(const [tx,ty] of options){
        if(stop&&!chosen&&!pinned&&skyStops.some(q=>{
          if(q.kinf===p.kinf)return false
          const m=pixel(q)
          return Math.abs(m.x-tx)<r+7&&Math.abs(m.y-ty)<16
        }))continue
        if(!fit(tx,ty,r,7,!!(chosen||pinned)))continue
        text(g,label,tx,ty,(major?'700 12px ':'600 10px ')+face,color)
        break
      }
    }
    if(opts.labels&&v.scale>.18){
      const done=new Set<number>()
      this.network.nearby(v.x,v.z,Math.max(w,h)/v.scale,(road)=>{
        if(!road.name||done.has(road.name)||road.length*v.scale<102)return
        const a=road.points,i=Math.floor(a.length/6)*3
        const x=ox+(a[i]-v.x)*v.scale,y=oy+(a[i+1]-v.z)*v.scale
        if(x<60||x>w-60||y<25||y>h-25)return
        const name=this.gaz.names[road.name]
        if(!name||name.length>37||!fit(x,y,name.length*3.65,17))return
        done.add(road.name)
        const j=i<3?i+3:i-3
        g.save();g.translate(x,y)
        let angle=Math.atan2(a[i+1]-a[j+1],a[i]-a[j])
        if(Math.abs(angle)>Math.PI/2)angle+=Math.PI
        g.rotate(angle)
        text(g,name,0,0,'500 10px '+mono,'#d1dbd0',2.9)
        g.restore()
      })
    }
    this.arrow(g,dx,dy,drone.heading,false)
  }
}
