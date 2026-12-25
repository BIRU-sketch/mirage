import {Geometry,type Vec,type Surface} from './mesh.ts'
import {marketZone} from './trades.ts'
import {deck,Finish,Network,Way,type Route} from './network.ts'
import {clamp,type Relief} from './geo.ts'

// Chamfer the corners of each strip by sharing the miter direction at bends.
function miter(p:Float32Array,i:number,dx:number,dz:number){
  if(i<0||i+3>=p.length)return [-dz,dx]
  const length=p[i+5]-p[i+2]
  if(length<.1)return [-dz,dx]
  const q=(p[i+3]-p[i])/length,s=(p[i+4]-p[i+1])/length
  const n=Math.max(1+q*dx+s*dz,.65)
  return [-(s+dz)/n,(q+dx)/n]
}
export function sidewalk(route:Route){
  const k=route.kind
  return k===Way.Local?.61:k===Way.Collector?1.35:k===Way.Arterial?(route.width>8.4?3.58:2.32):k===Way.Highway?1.1:k===Way.Water?.7:0
}
// Keep the centre of a small crowd within the paved strip. The outer
// part of very wide sidewalks can then carry trees and furniture.
export const walkInset=(width:number)=>width?Math.min(1.32,width*.49):.27
export const walkSpread=(width:number)=>!width?.48:width<1?.182:width<2?.318:.429

/** Model formal raised footways. Keep soft margins on unbound lanes,
 * flush shared surfaces in the trading aisles and the existing deck
 * profile on bridges. The signed height is shared with Ride. */
export function kerbHeight(route:Route){
  const {kind,flags,finish,points}=route
  if(flags&1||kind<Way.Local||kind>Way.Arterial||finish===Finish.Gravel||finish===Finish.Earth)return 0
  if(kind>=Way.Collector)return .15
  if(marketZone(points[0],points[1]))return 0
  if(finish===Finish.Blocks||finish===Finish.Concrete||route.width>=6&&finish===Finish.Asphalt)return .106
  return 0
}

type Junction={d:number,radius:number}
const crossings=new WeakMap<Route,Junction[]>()
function crossingList(net:Network,r:Route,kerb:number){
  let list=crossings.get(r)
  if(list)return list
  list=[]
  if((kerb||r.kind>=Way.Collector)&&r.kind<=Way.Highway&&!(r.flags&9)){
    const p=r.points
    for(let i=0;i<p.length;i+=3){
      const a=i===p.length-3?i-3:i
      const length=Math.max(.01,p[a+5]-p[a+2])
      const radius=net.space.junction(p[i],p[i+1],(p[a+3]-p[a])/length,(p[a+4]-p[a+1])/length,r)
      if(radius>0)list.push({d:p[i+2],radius})
    }
  }
  crossings.set(r,list)
  return list
}
function distanceToJunction(list:Junction[],d:number){
  let nearest=5000
  for(const j of list)nearest=Math.min(nearest,Math.abs(d-j.d)-j.radius)
  return nearest
}
function pier(m:Geometry,net:Network,terrain:Relief,x:number,z:number,dx:number,dz:number,offset:number,w:number,mat:Surface){
  const top=terrain.at(x,z)+offset-.68
  // Span the road wherever the rail alignment runs above a carriageway.
  // The positions of the columns are determined by the road footprint.
  const bearing=Math.atan2(dz,dx)
  const spot=(s:number)=>{
    const px=x-dz*s,pz=z+dx*s
    return [px,pz,net.space.distance(px,pz,undefined,2)]
  }
  const legs:number[]=[]
  if(spot(0)[2]>.65)legs.push(0)
  else{
    for(const dir of [-1,1]){
      for(let i=1;i<18;i+=1.25){
        if(spot(dir*i)[2]>.65){legs.push(dir*i);break}
      }
    }
    if(legs.length===0)return
    if(legs.length===2&&Math.min(-legs[0],legs[1])<2.95)legs.splice(-legs[0]<legs[1]?1:0,1)
    if(legs.length===1&&Math.abs(legs[0])>6.5)return
  }
  const left=Math.min(-w,legs[0]-1),right=Math.max(w,legs[legs.length-1]+1),center=.5*(left+right)
  m.box(x-center*dz,top-.86,z+center*dx,2.06,.96,right-left,mat,bearing,true)
  for(const s of legs){
    const [u,v]=spot(s),y=terrain.at(u,v)
    if(top<=y+1)continue
    m.box(u,y-.7,v,1.37,top-y-.036,1.14,mat,bearing)
    m.box(u,y-.14,v,1.78,.52,1.65,mat,bearing)
  }
}

// Both the visible mesh and tyre contact samples use the same
// distance cuts, lateral mitres and treatment of crossings.
export function streetSection(net:Network,route:Route,i:number,flat=false){
  const p=route.points
  const x=p[i],z=p[i+1],x2=p[i+3],z2=p[i+4]
  const start=p[i+2],length=p[i+5]-start
  const dx=(x2-x)/length,dz=(z2-z)/length
  const kind=route.kind,w=route.width*.5
  const pave=sidewalk(route),ext=w+pave
  const [ax,az]=miter(p,i-3,dx,dz)
  const [bx,bz]=miter(p,i+3,dx,dz)
  const kerb=flat?0:kerbHeight(route)
  const junctions=flat&&kind===Way.Local?[]:crossingList(net,route,kerb)
  const nearCrossing=junctions.some(j=>j.d+j.radius+8>start&&j.d-j.radius-8<start+length)
  const count=clamp(Math.ceil(length/(kind===Way.Tram?16:nearCrossing?5:12)),1,350)
  const rise=kind===Way.Water?.028:kind===Way.Tram?0:kind===Way.Runway?.24:.08+kind*.022
  const divided=Boolean(route.flags&2)&&kind>=Way.Collector&&kind<=Way.Highway
  const separate=!!kerb||(nearCrossing||divided)&&pave>0
  return {x,z,x2,z2,start,length,dx,dz,kind,w,pave,ext,ax,az,bx,bz,junctions,count,rise,divided,separate,kerb}
}

export type Section=ReturnType<typeof streetSection>

/** Widths are clipped to the adjacent carriageway. A lower strip at
 * junctions keeps through traffic and crossings visible on top. */
export function footStrip(net:Network,route:Route,section:Section,x:number,z:number,d:number,offset:number){
  const {divided,dx,dz,pave,w,junctions}=section
  const [left,right]=divided?net.space.verge(x,z,dx,dz,route,pave):[pave,pave]
  const remaining=distanceToJunction(junctions,d)
  const ramp=clamp((remaining-1.77)*.33,0,1)
  const footH=section.kerb?offset+section.kerb*ramp-.064*(1-ramp):offset-.018-.062*clamp((7-remaining)*.42,0,1)
  return {left,right,footH,lExt:w+left,rExt:w+right}
}

export function streets(net:Network,id:number,terrain:Relief,flat=false){
  const surface=new Geometry(),supports=new Geometry()
  // Share all vertex attributes between road LODs. The two smaller
  // index lists collapse the separate footway strips at aerial range.
  const middle:number[]=[],far:number[]=[]
  for(const {index,i} of net.tiles[id]){
    const route=net.routes[index],p=route.points
    if(p[i+5]-p[i+2]<=.06)continue
    const section=streetSection(net,route,i,flat)
    const {x,z,x2,z2,start,length,dx,dz,kind,w,pave,ext,ax,az,bx,bz,junctions,count,rise,separate}=section
    const style:Surface=[kind,w,route.lanes,route.flags+16*(route.finish??0)]
    let prevL:Vec=[0,0,0],prevR:Vec=[0,0,0]
    const concrete:Surface=[14,0,index%256,1]
    const soft=!flat&&kind<=Way.Local&&(route.finish===Finish.Earth||route.finish===Finish.Gravel||route.finish===Finish.Setts)
    const edge=!(route.flags&1)&&(section.kerb||soft)?1:0
    const origin=surface.data.length/12,stride=(separate?6:2)+2*edge
    for(let j=0;j<=count;j++){
      const t=j/count,xx=x+(x2-x)*t,zz=z+(z2-z)*t
      const d=start+length*t,offset=rise+deck(route,d)
      const ux=ax+(bx-ax)*t,uz=az+(bz-az)*t
      const strip=(scale:number,h:number):Vec=>[xx+ux*scale,terrain.at(xx+ux*scale,zz+uz*scale)+h,zz+uz*scale]
      const l=strip(-ext,offset),r=strip(ext,offset)
      const remaining=distanceToJunction(junctions,d)
      const control:Vec=[remaining,route.length,pave]
      if(kind===Way.Tram||offset>1.1)l[1]=r[1]=terrain.at(xx,zz)+offset
      const down=(dir:number,limit:number)=>{
        const side=dir*(limit+(soft?.324:.047))
        surface.push(strip(side,-.137),control,side,d,style)
      }
      if(separate){
        const {left,right,lExt,rExt,footH}=footStrip(net,route,section,xx,zz,d,offset)
        if(edge)down(-1,lExt)
        surface.push(strip(-lExt,footH),[remaining,route.length,left],-lExt,d,style)
        surface.push(strip(-w,footH),[remaining,route.length,left],-w,d,style)
        surface.push(strip(-w,offset),control,-w,d,style)
        surface.push(strip(w,offset),control,w,d,style)
        surface.push(strip(w,footH),[remaining,route.length,right],w,d,style)
        surface.push(strip(rExt,footH),[remaining,route.length,right],rExt,d,style)
        if(edge)down(1,rExt)
      }else{
        if(edge)down(-1,ext)
        surface.push(l,control,-ext,d,style)
        surface.push(r,control,ext,d,style)
        if(edge)down(1,ext)
      }
      if(j){
        // Raised cross-sections form a single strip, including both
        // inward kerbs and the outside return down into the soil.
        for(let pair=0;pair<stride-1;pair+=edge?1:2){
          const a=origin+(j-1)*stride+pair,b=a+stride
          surface.indices.push(a,a+1,b,b,a+1,b+1)
        }
        const ribbon=(output:number[],step:number)=>{
          if(j%step&&j!==count)return
          const back=(j-1)%step+1
          const a=origin+(j-back)*stride+edge,b=a+stride*back
          const right=stride-1-2*edge
          output.push(a,a+right,b,b,a+right,b+right)
        }
        if(kind!==Way.Path)ribbon(middle,kind>=Way.Tram||offset>.5?1:2)
        if(kind>=Way.Local||offset>.5)ribbon(far,kind>=Way.Tram||offset>.5?1:3)
        if(offset>.52&&kind!==Way.Water){
          const r1:Vec=[r[0],r[1]-.85,r[2]],l1:Vec=[l[0],l[1]-.85,l[2]]
          const r0:Vec=[prevR[0],prevR[1]-.85,prevR[2]],l0:Vec=[prevL[0],prevL[1]-.85,prevL[2]]
          supports.quad(l0,prevL,l,l1,concrete)
          supports.quad(r1,r,prevR,r0,concrete)
          supports.quad(r0,l0,l1,r1,concrete)
          if(Math.floor(d/31)>Math.floor((d-length/count)/31))pier(supports,net,terrain,xx,zz,dx,dz,offset,w,concrete)
        }
      }
      prevL=l;prevR=r
    }
  }
  const ranges=[surface.indices.length,middle.length,far.length]
  for(const i of middle)surface.indices.push(i)
  for(const i of far)surface.indices.push(i)
  return {surface:surface.packet(),supports:supports.packet(),ranges}
}
