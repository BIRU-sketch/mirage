import {trace,type Section} from '../world/sectionMap.ts'
import type {XZ} from '../world/mesh.ts'
import type {Point} from '../world/geo.ts'
import type {Landing} from '../world/venues.ts'

type Ctx=CanvasRenderingContext2D
const mint='#7ff1c1',amber='#ffca86',blue='#85caff',paper='#e2eeeb',ink='#0d1c24'
const signs={
  lift:'M-2.6 3.4v-7m-2 2 2-2 2 2 M2.6 -3.4v7m-2-2 2 2 2-2',
  stair:'M-4 3.6h3v-2.6h2.6v-2.6H4v-2.4',
  exit:'M-4 0h8m-3-3 3 3-3 3M-1-4h-3v8h3',
  link:'M-3-2.8h6M-3 2.8h6M-4 4v-8M4 4v-8',
}
type Symbol=keyof typeof signs
const tint={lift:amber,stair:paper,exit:mint,link:blue}
export const mapSymbols=Object.entries(signs).map(([id,d])=>
  '<span class="key-'+id+'"><svg viewBox="-7 -7 14 14" width="16" height="16" fill="'+tint[id as Symbol]+'"><rect x="-7" y="-7" width="14" height="14" rx="3"/><path fill="none" stroke="'+ink+'" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" d="'+d+'"/></svg>'+
    ({lift:'Lift',stair:'Stairs',exit:'Exit',link:'Bridge'}[id])+'</span>').join('')

function outline(path:Path2D,points:XZ[],open=false){
  if(!points.length)return
  path.moveTo(...points[0])
  for(let i=1;i<points.length;i++)path.lineTo(...points[i])
  if(!open)path.closePath()
}

function diagram(plan:Section){
  const {frame:f}=plan
  const low=new Path2D(),high=new Path2D(),slab=new Path2D(),span=new Path2D(),route=new Path2D()
  outline(slab,plan.ring)
  if(plan.atrium)outline(slab,plan.atrium)
  if(plan.route)outline(route,plan.route,true)
  for(const bridge of plan.bridges)outline(span,bridge)
  const line=(p:Path2D)=>(x:number,z:number,u:number,v:number)=>{p.moveTo(x,z);p.lineTo(u,v)}
  trace(plan,.642,line(low))
  trace(plan,1.381,line(high))
  const coordinates=[...plan.ring,...plan.bridges.flat()].map(([x,z]):XZ=>[x*f.c-z*f.s,x*f.s+z*f.c])
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(const [x,z] of coordinates){
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z)
  }
  const x=(l+r)*.5,y=(t+b)*.5
  const radius=Math.max(1,...coordinates.map(([u,v])=>Math.hypot(u-x,v-y)))
  return {x,y,radius,w:r-l,h:b-t,low,high,slab,span,route}
}

type Drawing=ReturnType<typeof diagram>
const drawings=new WeakMap<Section,Drawing>()
type Paper={key:string,image:HTMLCanvasElement,scale:number,dx:number,dy:number}
const printed=new WeakMap<Section,Partial<Record<'full'|'mini',Paper>>>()

function sheet(plan:Section,q:Drawing,w:number,h:number,big:boolean,dpr:number,key:string):Paper{
  const image=document.createElement('canvas')
  image.width=Math.round(w*dpr);image.height=Math.round(h*dpr)
  const g=image.getContext('2d')!,f=plan.frame
  g.scale(dpr,dpr)
  g.fillStyle=ink;g.fillRect(0,0,w,h)
  const scale=big?Math.min((w-66)/(q.w||1),(h-64)/(q.h||1)):Math.max(1,w/2-12)/q.radius
  const dx=w*.5-q.x*scale,dy=h*.5-q.y*scale
  const step=[.25,.5,1,2,5,10,20,50,100].find(x=>x*scale>=(big?30:12))??100
  const s=scale*step
  g.strokeStyle='#7d9ca121';g.lineWidth=.6;g.beginPath()
  for(let x=dx%s;x<w;x+=s){g.moveTo(x,0);g.lineTo(x,h)}
  for(let y=dy%s;y<h;y+=s){g.moveTo(0,y);g.lineTo(w,y)}
  g.stroke()
  g.save()
  g.translate(dx,dy);g.rotate(f.a);g.scale(scale,scale)
  g.lineJoin='round'
  g.lineCap='round'
  const stroke=(path:Path2D,width:number,color:string)=>{
    g.lineWidth=width/scale;g.strokeStyle=color;g.stroke(path)
  }
  if(plan.bridges.length){
    g.fillStyle='#2f5368';g.fill(q.span)
    stroke(q.span,big?1.5:.87,blue)
  }
  g.fillStyle='#344a4f';g.fill(q.slab,'evenodd')
  stroke(q.slab,big?1.82:.92,'#d7e9df')
  stroke(q.low,big?.93:.58,big?'#8fb3b4':'#709496')
  stroke(q.high,big?1.51:.82,big?'#deeae6':'#d6e6e2')
  function access(o:Landing|undefined,color:string){
    if(!o)return
    g.save();g.translate(o.x,o.z);g.rotate(o.a??0)
    g.fillStyle=color+'5f'
    g.fillRect(-o.w*.5,-o.d*.5,o.w,o.d)
    g.strokeStyle=color;g.lineWidth=1/scale;g.strokeRect(-o.w*.5,-o.d*.5,o.w,o.d)
    g.restore()
  }
  access(plan.stairs,paper)
  access(plan.galleryStair,paper)
  access(plan.car,amber)
  for(const e of plan.gates){
    g.save();g.translate(e.x,e.z);g.rotate(e.a??0)
    g.fillStyle=e.shared?blue:mint
    const d=(big?4:2.36)/scale
    g.fillRect(-e.w*.5,-d/2,e.w,d)
    g.restore()
  }
  if(plan.route){
    g.setLineDash([2.3/scale,3.8/scale])
    stroke(q.route,big?1.98:1.199,amber)
    g.setLineDash([])
  }
  g.restore()
  function mark(p:Landing|undefined,id:Symbol){
    if(!p)return
    const x=dx+(p.x*f.c-p.z*f.s)*scale,y=dy+(p.x*f.s+p.z*f.c)*scale
    g.save();g.translate(x,y)
    const factor=big?1.361:Math.min(.82,w/156)
    g.scale(factor,factor)
    g.beginPath();g.roundRect(-7,-7,14,14,3)
    g.fillStyle=tint[id];g.strokeStyle=ink;g.lineWidth=2.65;g.stroke();g.fill()
    g.lineWidth=1.334;g.lineCap='round';g.lineJoin='round'
    g.stroke(new Path2D(signs[id]))
    g.restore()
  }
  for(const e of plan.gates)mark(e,e.shared?'link':'exit')
  // Room numbers are upright, independently of the building bearing.
  // Centre the label inside the room, with a short mark on its door.
  if(plan.rooms)for(const [i,d] of plan.rooms.entries()){
    const a=d.a+f.a
    const x=dx+(d.x*f.c-d.z*f.s)*scale,y=dy+(d.x*f.s+d.z*f.c)*scale
    g.save();g.translate(x,y);g.rotate(a)
    g.fillStyle='#fce2ac'
    g.fillRect(-.638*scale,-1.25,1.276*scale,2.5)
    g.translate(0,-d.d*.47*scale)
    g.rotate(-a)
    if(big&&scale*Math.min(d.d,d.w)>20){
      const text=String((Number(plan.level.slice(1))||0)*100+i+1)
      const font=Math.min(12,Math.max(7,Math.min(d.w,d.d)*scale/3.575))
      g.font='600 '+font+'px Plex,monospace'
      g.textAlign='center';g.textBaseline='middle'
      const b=g.measureText(text).width*.5+3
      g.beginPath();g.roundRect(-b,-font*.76,2*b,font*1.52,3)
      g.fillStyle=ink;g.fill()
      g.fillStyle='#ffe3b3';g.fillText(text,0,.5)
    }
    g.restore()
  }
  mark(plan.stairs,'stair')
  mark(plan.galleryStair,'stair')
  mark(plan.car,'lift')
  if(big){
    g.font='500 10px Plex,monospace';g.fillStyle='#a5babe';g.strokeStyle=g.fillStyle
    g.fillText('N',w-21,17)
    g.beginPath();g.moveTo(w-18,21);g.lineTo(w-21,30);g.lineTo(w-15,30);g.fill()
    g.beginPath();g.moveTo(17,h-19);g.lineTo(17,h-14);g.lineTo(17+s,h-14);g.lineTo(17+s,h-19);g.lineWidth=1;g.stroke()
    g.fillText(step+' m',24+s,h-12)
  }
  return {key,image,scale,dx,dy}
}

/** Rebuild once for each streamed floor or resize. Movement only changes
 * the arrow. Keep the north-up convention of the surrounding city map. */
export function indoorMap(g:Ctx,w:number,h:number,plan:Section,p:Point,big=false){
  const {frame:f}=plan
  const key=g.canvas.width+'x'+g.canvas.height+'@'+w+','+h
  const size=big?'full':'mini'
  const cache=printed.get(plan)??{}
  let art=cache[size]
  if(art?.key!==key){
    const q=drawings.get(plan)??diagram(plan)
    drawings.set(plan,q)
    cache[size]=art=sheet(plan,q,w,h,big,g.canvas.width/w,key)
    printed.set(plan,cache)
  }
  g.drawImage(art.image,0,0,w,h)
  return {x:art.dx+(p.x-f.x)*art.scale,y:art.dy+(p.z-f.z)*art.scale}
}
