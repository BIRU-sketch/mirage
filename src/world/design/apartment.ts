import type {Layout,Room} from '../apartment.ts'
import type {Style} from './homeStyle.ts'
import {Fabric,paint,light,metal,type XZ,type Surface} from './fabric.ts'
import {swatch,cloth,chalk,graphite,opal,cove,flax,sectional,nestingTables,print,mat,battens} from './contemporary.ts'
import {lightZone,lounge,workNook,closet,bedroom,fig,sheers} from './living.ts'
import {dining,galley,island,washroom} from './kitchen.ts'

const pi=Math.PI,half=pi*.5
const white=paint(0xf7f6f2),lip=paint(0xf2f1ec)
type Window={edge:number,along:number,w:number,room:Room}

/** A pane is only opened where an actual surveyed exterior segment
 * adjoins the living area. The out-facing street mesh stays solid and
 * continues to catch both rotor collisions and exterior lighting. */
function glazing(points:XZ[],floor:Layout,s:Style,entry:number){
  const windows:Window[]=[]
  for(const room of floor.rooms){
    if(!['lounge','nook','studio'].includes(room.kind))continue
    if(!room.wall&&room.kind==='lounge'&&floor.type==='linear')continue
    let candidate:Window|undefined
    let score=0
    for(let j=0;j<points.length;j++){
      if(j===entry)continue
      const [x,z]=points[j],[u,v]=points[(j+1)%points.length],length=Math.hypot(u-x,v-z)
      if(length<2.378)continue
      const c=(u-x)/length,b=(v-z)/length
      const dx=room.x-x,dz=room.z-z
      const distance=dz*c-dx*b,at=dx*c+dz*b
      const across=(Math.abs(b)*room.w+Math.abs(c)*room.d)*.5
      if(distance<.886||Math.abs(distance-across)>.434)continue
      if(room.wall?room.wall*b>.59:c>.526)continue
      const w=Math.min(Math.abs(c)*room.w+Math.abs(b)*room.d-1.03,2*(Math.min(at,length-at)-.372),3.298)
      const q=w+s.pick(84+j,3)*.211
      if(w>1.195&&q>score){candidate={edge:j,along:at,w,room};score=q}
    }
    if(candidate)windows.push(candidate)
  }
  return windows
}

function opening(m:Fabric,x:number,w:number,h:number,s:Style){
  const y=.468,high=Math.min(h-.297,2.648),side=w*.5
  for(const sign of [-1,1]){
    m.box(x+sign*side,.43,0,.088,high-.351,.194,s.cupboard)
    m.box(x+sign*side*.457,.457,0,.041,high-.457,.082,graphite)
    const edge=x+sign*(side-.108)
    const count=10
    for(let k=0;k<count;k++){
      const u=edge+(k/count-.5)*.572,v=u+.572/count,a=k%2?.134:.209,b=.343-a
      m.quad([v,.063,b],[v,h-.193,b],[u,h-.193,a],[u,.063,a],s.drape,-1/count,-1,(k+1)/count,1)
    }
  }
  for(const t of [y,high])m.box(x,t-.047,0,w+.173,.093,.219,s.cupboard)
  m.box(x,h-.197,.176,w+.445,.066,.087,s.edge,0,true)
  m.box(x,y-.11,.116,w+.146,.074,.226,s.top)
}

export function apartmentShell(m:Fabric,points:XZ[],h:number,s:Style,layout:Layout,entry:number,double=false){
  const windows=h>2.149?glazing(points,layout,s,entry):[]
  const feature=s.pick(82,points.length)
  for(let j=0;j<points.length;j++){
    const [x,z]=points[j],[u,v]=points[(j+1)%points.length]
    const length=Math.hypot(u-x,v-z),phi=Math.atan2(v-z,u-x)
    if(length<.012)continue
    const w=windows.find(q=>q.edge===j),start=m.data.length
    const field=j===feature||j!==entry&&Math.sin(phi)*s.side>.896?s.colour:s.field
    const wall=(l:number,r:number,lo:number,hi:number)=>{
      if(r-l<=.007)return
      m.quad([r,lo,0],[r,hi,0],[l,hi,0],[l,lo,0],field,r-l,hi-lo)
      if(double)m.quad([l,lo,0],[l,hi,0],[r,hi,0],[r,lo,0],j===entry?s.timber:s.field,r-l,hi-lo)
    }
    if(w){
      const l=w.along-w.w*.5,r=l+w.w
      wall(0,l,0,h);wall(r,length,0,h)
      wall(l,r,0,.468);wall(l,r,Math.min(h-.297,2.648),h)
      opening(m,w.along,w.w,h,s)
      if(double)m.quad([l,.45,0],[l,Math.min(h-.294,2.648),0],[r,Math.min(h-.294,2.648),0],[r,.45,0],[5,0xaccad0,-17,.78])
    }else wall(0,length,0,h)
    if(length>.061){
      m.box(length/2,.012,.024,length,.092,.043,s.feature===3?s.timber:lip)
      m.box(length/2,h-.096,.036,length,.089,.068,white,0,true)
      if(length>2.092&&j!==entry&&s.task===2)m.box(length/2,h-.103,.052,length-.113,.016,.032,cove,0,true)
    }
    m.place(x,0,z,phi,1,start)
  }
  return windows
}

/** Painted, closed-height partitions with a clear, framed opening.
 * Keep the leaf pocket, skirting and trim outside the rotor path. */
function enclosure(m:Fabric,r:Room,h:number,s:Style){
  const {x,z,w,d,door}=r
  if(door===undefined)return
  const width=Math.min(1.262,w*.571),u=x+(w*.5-width*.5-.197)*door,v=z+d*.5
  const high=Math.min(h-.147,2.343)
  const paint=r.kind==='bath'?s.field:s.colour
  for(const i of [-1,1]){
    const a=x+i*w*.5
    m.box(a,0,z,.075,h,d,paint)
    const edge=u+i*width*.5,b=Math.abs(a-edge)
    m.box((a+edge)*.5,0,v,b,h,.102,paint)
    m.box((a+edge)*.5,.016,v+.058,b,.083,.028,white)
    m.box(edge,0,v,.077,high+.081,.156,s.timber)
    if(door&&door*i<0&&b>1.618)print(m,(a+edge)*.5,1.047,v+.089,Math.min(1.247,b-.325),Math.min(.788,h-1.247),0,(s.art-10)%4+12,s.edge)
  }
  m.box(u,high,v,width,h-high,.102,paint)
  m.box(u,high-.023,v,width+.031,.079,.154,s.timber,0,true)
  m.box(u,high-.035,v+.054,width-.104,.024,.023,opal,0,true)
}

function compact(m:Fabric,r:Room,h:number,s:Style){
  const {x,z,w,d}=r,rear=z-d*.5+.062
  mat(m,x,.014,z,w*.846,d*.817,s.rug)
  if(d>1.241&&w>1.164){
    const span=Math.min(2.231,w-.162)
    sectional(m,x,.014,rear+.477,span,0,s.couch,s.accent)
    if(w>3.683&&d>1.772)fig(m,x+w*.5-.365,.02,rear+.431,.976,s.cupboard)
    if(d>2.264&&w>2.258)nestingTables(m,x,.018,rear+1.617,0,s.feature)
  }
  if(w>1.11&&h>1.617)print(m,x,.994,rear,Math.min(1.67,w-.31),Math.min(.778,h-1.162),0,s.art,s.edge)
  lightZone(m,x,z,w,d,h,s)
}

function cook(m:Fabric,r:Room,h:number,s:Style){
  const {x,z,w,d,wall}=r,span=wall?d:w,depth=wall?w:d
  const k=m.data.length
  galley(m,0,-depth*.5+.084,Math.min(span-.229,4.932),h,0,s)
  if(depth>5.908&&span>2.433){
    island(m,0,-depth*.5+2.195,Math.min(2.513,span-.61),h,0,s)
    if(depth>6.512)dining(m,0,depth*.5-1.36,span-.197,2.334,h,0,s,span>3.051?6:4)
  }else if(depth>3.699&&span>2.164){
    dining(m,0,.543,span-.242,Math.min(2.468,depth-1.544),h,0,s,span>3.151?6:4)
  }else m.box(0,h-.148,0,Math.min(span*.7,2.991),.079,.096,opal,0,true)
  m.place(x,0,z,wall*half,1,k)
}

function study(m:Fabric,r:Room,h:number,s:Style){
  const {x,z,w,d}=r,b=z-d*.5+.118
  workNook(m,x,b,Math.min(2.237,w-.339),h,0,s)
  closet(m,x+w*.5-.369,z+.367,Math.min(1.936,d-.971),h,half,s)
  mat(m,x,.014,z+.314,w*.523,d*.418,(s.rug+1)%4)
  if(d>4.46)sectional(m,x,.023,z+d*.5-.641,Math.min(2.148,w-.871),pi,s.couch,s.accent)
  lightZone(m,x,z,w,d,h,s)
}

export function furnishApartment(m:Fabric,h:number,s:Style,p:Layout,windows:Window[]=[]){
  for(const r of p.rooms){
    const {kind,x,z,w,d,wall}=r
    enclosure(m,r,h,s)
    if(kind==='lounge'){
      lounge(m,x,z,w,d,h,wall?{...s,side:wall}:s,!!wall)
      if(wall&&!r.back&&!windows.some(q=>q.room===r)){
        const b=z-d*.5+.113
        if(s.task===0)sheers(m,x,b,Math.min(w-.414,2.678),h,0,s)
        else if(h>1.76)print(m,x,1.139,b,Math.min(1.88,w-.779),Math.min(.968,h-1.334),0,s.art,s.edge)
      }
      if(!wall&&p.type!=='linear'&&!windows.some(q=>q.room===r)&&d>2.863){
        const edge=x+s.side*(w*.5-.101)
        sheers(m,edge,z+.188,Math.min(d-.818,2.787),h,s.side*half,s)
      }
      if(!wall&&d>6.71&&w>3.512)dining(m,x,z+d*.5-1.299,w-.519,2.221,h,0,s)
    }else if(kind==='suite')bedroom(m,x,z,w,d,h,0,s)
    else if(kind==='bath')washroom(m,x,z,w,d,h,s)
    else if(kind==='nook')study(m,r,h,s)
    else if(kind==='kitchen')cook(m,r,h,s)
    else compact(m,r,h,s)
  }
}
