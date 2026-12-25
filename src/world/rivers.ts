import {wetMargin} from './wetland.ts'
import {type Relief,clamp,smooth} from './geo.ts'
import {type Network,Way,keyAt} from './network.ts'

export const floodplain=384,riverStep=128
export type Streambed={x:number,z:number,vertices:Float32Array,indices:Uint32Array,regions:Float32Array,herbs?:Float32Array}
type Reach={
  x:number,z:number,dx:number,dz:number,length:number,w:number,
  left:number,right:number,top:number,bottom:number
}
type Sample={i:number,x:number,z:number,bank:number,dx:number,dz:number,profile:number,low:number}

// Use mortared banks in the centre and leave space for sloping planted
// verges elsewhere. Both are proposed designs, not measured cross sections.
export function embankment(x:number,z:number){
  const city=Math.hypot((x+100)*.95,z+3986)
  return 1-smooth(1090,1430,city)
}
function reaches(net:Network,x:number,z:number){
  const pad=floodplain+420
  const low=keyAt(x-pad,z-pad),high=keyAt(x+pad,z+pad)
  const out:Reach[]=[]
  const edge=floodplain+25
  for(let j=low/80|0;j<=Math.floor(high/80);j++)for(let k=low%80;k<=high%80;k++){
    for(const {index,i} of net.tiles[j*80+k]){
      const route=net.routes[index]
      if(route.kind!==Way.Water)continue
      const p=route.points
      const u=p[i],v=p[i+1],a=p[i+3],b=p[i+4]
      const left=Math.min(u,a),right=Math.max(u,a),top=Math.min(v,b),bottom=Math.max(v,b)
      if(right<x-edge||left>x+edge||bottom<z-edge||top>z+edge)continue
      const length=Math.hypot(a-u,b-v)
      if(length<.02)continue
      out.push({x:u,z:v,dx:(a-u)/length,dz:(b-v)/length,length,w:route.width*.5,left,right,top,bottom})
    }
  }
  return out
}

export function waterProfile(x:number,z:number,radius:number){
  const lining=embankment(x,z)
  const minor=clamp((4.5-radius)/3,0,1)
  const wet=wetMargin(x,z)
  const shallows=wet?wet*(.83+.11*Math.sin(x*.087+z*.063)+.06*Math.sin(z*.038)):0
  const depth=(2.16+.38*lining)*(1-minor*.49)*(1-.615*shallows)
  const width=(3.65-2.38*lining+3.85*shallows)*(1-minor*.32)
  return {depth,width,lining,wet}
}

// Bisect the longest edge of a right isosceles triangle. The subdivision
// test uses only the shared midpoint and edge length. A 1-Lipschitz
// distance field and the 1.25 factor guarantee all required parent splits.
// Undisturbed triangles remain on the original 32 m DEM diagonal.
export function riverMesh(net:Network,terrain:Relief,x:number,z:number):Streambed{
  const parts=reaches(net,x,z)
  if(!parts.length)return {x,z,vertices:new Float32Array(0),indices:new Uint32Array(0),regions:new Float32Array(0)}
  const points=new Map<number,Sample>()
  const vertices:number[]=[],indices:number[]=[],regions:number[]=[]
  const local:Reach[]=[]
  function sample(a:number,b:number):Sample{
    const id=(a-x+floodplain)+(b-z+floodplain)*1024
    const old=points.get(id)
    if(old)return old
    let bank=64,best:Reach|undefined,ax=0,az=0
    for(const r of local){
      const u=a-r.x,v=b-r.z
      const f=clamp(u*r.dx+v*r.dz,0,r.length)
      const dx=u-r.dx*f,dz=v-r.dz*f
      const d=Math.sqrt(dx*dx+dz*dz)-r.w-.21
      if(d<bank){bank=d;best=r;ax=a-dx;az=b-dz}
    }
    const entry:Sample={x:a,z:b,i:-1,bank,dx:0,dz:0,profile:3,low:0}
    points.set(id,entry)
    if(!best||bank>12)return entry
    const {depth,width,lining}=waterProfile(a,b,best.w)
    const channel=terrain.at(ax,az)-depth
    const terrainY=terrain.at(a,b)
    const q=bank/width
    entry.profile=Math.abs(q)<.021?0:Math.abs(q-1)<.021?1:q
    entry.low=Math.min(-.18,channel-terrainY)
    const factor=.44+.56*lining
    entry.dx=best.dx*factor
    entry.dz=best.dz*factor
    return entry
  }
  function index(c:Sample){
    if(c.i<0){
      c.i=vertices.length/7
      const t=clamp(c.profile,0,1)
      const h=t+(t*t*(3-2*t)-t)*.49*(1-embankment(c.x,c.z))
      vertices.push(c.x,terrain.at(c.x,c.z),c.z,c.dx,c.dz,c.bank,c.low*(1-h))
    }
    return c.i
  }
  // Insert explicit edges at the waterline and the lip of the cut. Sharing
  // intersections between adjacent triangles avoids sawtooth reflections.
  const intersections=new Map<number,Sample>()
  function crossing(a:Sample,b:Sample,q:number){
    const ia=index(a),ib=index(b)
    const id=(Math.max(ia,ib)*1048576+Math.min(ia,ib))*2+q
    let c=intersections.get(id)
    if(!c){
      const t=(q-a.profile)/(b.profile-a.profile)
      const lerp=(u:number,v:number)=>u+(v-u)*t
      c={x:lerp(a.x,b.x),z:lerp(a.z,b.z),i:-1,bank:q===0?0:lerp(a.bank,b.bank),
        dx:lerp(a.dx,b.dx),dz:lerp(a.dz,b.dz),profile:q,low:lerp(a.low,b.low)}
      intersections.set(id,c)
    }
    return c
  }
  function contour(p:Sample[],q:number){
    const low:Sample[]=[],high:Sample[]=[]
    let a=p[p.length-1]
    for(const b of p){
      if((a.profile-q)*(b.profile-q)<0){
        const c=crossing(a,b,q)
        low.push(c)
        high.push(c)
      }
      if(b.profile<=q)low.push(b)
      if(b.profile>=q)high.push(b)
      a=b
    }
    return [low,high]
  }
  function emit(p:Sample[]){
    for(let i=2;i<p.length;i++)indices.push(index(p[0]),index(p[i-1]),index(p[i]))
  }
  function split(a:Sample,b:Sample,c:Sample,span:number){
    if(span>2.88){
      const m=sample((a.x+b.x)*.5,(a.z+b.z)*.5)
      if(Math.abs(m.bank)<span*1.25+1.17){
        split(c,a,m,span*Math.SQRT1_2)
        split(b,c,m,span*Math.SQRT1_2)
        return
      }
    }
    const lo=Math.min(a.profile,b.profile,c.profile),hi=Math.max(a.profile,b.profile,c.profile)
    if(lo<0&&hi>0||lo<1&&hi>1){
      let p=[a,b,c]
      if(lo<0){
        const [bed,rest]=contour(p,0)
        emit(bed)
        p=rest
      }
      if(hi>1){
        const [slope,rest]=contour(p,1)
        emit(slope)
        p=rest
      }
      emit(p)
    }else indices.push(index(a),index(b),index(c))
  }
  for(let b=z-floodplain;b<z+floodplain;b+=32){
    for(let a=x-floodplain;a<x+floodplain;a+=32){
      local.length=0
      for(const r of parts){
        if(r.left<=a+102&&r.right>=a-70&&r.top<=b+102&&r.bottom>=b-70)local.push(r)
      }
      const start=indices.length
      const p=sample(a,b),q=sample(a+32,b+32)
      split(p,q,sample(a+32,b),32*Math.SQRT2)
      split(q,p,sample(a,b+32),32*Math.SQRT2)
      const y=terrain.at(a+16,b+16)
      let rise=0
      for(let i=start;i<indices.length;i++){
        const j=indices[i]*7
        rise=Math.max(rise,Math.abs(vertices[j+1]-y)+Math.abs(vertices[j+6]))
      }
      regions.push(a+16,y,b+16,Math.hypot(23,rise),start,indices.length-start)
    }
  }
  return {x,z,vertices:new Float32Array(vertices),indices:new Uint32Array(indices),regions:new Float32Array(regions)}
}
