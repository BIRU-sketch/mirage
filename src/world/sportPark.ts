import {inside,wrap,radians,type Relief} from './geo.ts'
import type {XZ} from './mesh.ts'

// Kazanchis, between the split carriageway and the ravine. OSM 14001361029
// marks the entrance. The site excludes public streets and the eastern path.
export const sportsRing:XZ[]=[
  [1466,-3829],
  [1532,-3872],
  [1557,-3884],
  [1610,-3865],
  [1689,-3852],
  [1681,-3818],
  [1677,-3789],
  [1676,-3766],
  [1689,-3735],
  [1707,-3714],
  [1731,-3692],
  [1753,-3661],
  [1744,-3619],
  [1597,-3581],
  [1582,-3625],
  [1565,-3673],
  [1542,-3713],
  [1509,-3766]
]
export function sportsGrounds(x:number,z:number){
  return x>1464&&x<1755&&z> -3886&&z< -3579&&inside(x,z,sportsRing)
}
function deck(x:number,z:number,w:number,d:number,angle:number,y:number){
  const a=angle*radians,c=Math.cos(a),s=Math.sin(a)
  return {x,z,w,d,y,a,c,s,
    at:(u:number,v:number):XZ=>[x+u*c-v*s,z+u*s+v*c],
    contains:(X:number,Z:number,pad=0)=>
      Math.abs((X-x)*c+(Z-z)*s)<=w*.5+pad&&Math.abs((Z-z)*c-(X-x)*s)<=d*.5+pad}
}
export type Terrace=ReturnType<typeof deck>
// Ground control from the Oct–Dec 2026 Sentinel-2 scenes. Dimensions,
// elevation breaks, entrances and building forms are reconstructed.
export const fields={
  pitch:deck(1642.72,-3806,45.6,80,2,156.52),
  stand:deck(1614,-3805,11,60,2,157.95),
  court1:deck(1539,-3825,35,20,-32,160.44),
  court2:deck(1555,-3801,35,20,-32,160.05),
  court3:deck(1570,-3777,35,20,-32,159.8),
  court4:deck(1585,-3754,35,20,-32,159.6),
  shop:deck(1535,-3783,71,10,57,160.4),
  gym:deck(1583,-3730,36,13,-33,159.6),
  sand:deck(1660,-3730,16,34,-25,155.93),
  pool:deck(1685,-3654,59,31,-15,155.24),
  club:deck(1678.02,-3680.05,59,21,-15,155.24),
  gate:deck(1558,-3692,16,4,57,159.3),
}
export const areas=Object.values(fields)
export function sportsFloor(x:number,z:number){
  if(sportsGrounds(x,z))for(const b of areas)if(b.contains(x,z))return b.y+.125
  return -Infinity
}

// Retain the road profile on the west and the ravine on the east. Grade
// contact points beneath the level playing surfaces. The 32 m grid is
// shared with the street meshes, the terrain pass and flight controls.
export function gradeFields(terrain:Relief){
  function set(x:number,z:number,y:number){
    terrain.samples[(z/32+768)*1537+x/32+768]=y
  }
  for(let z=-3872;z<=-3744;z+=32){
    set(1632,z,155.29);set(1664,z,155.12)
    set(1696,z,153.98)
    set(1728,z,150.83)
  }
  set(1600,-3744,157.05)
  set(1632,-3712,155.28)
  set(1664,-3712,154.55)
  set(1696,-3712,153.88)
  set(1728,-3712,152.37)
  set(1760,-3712,150.9)
  for(let z=-3680;z<=-3616;z+=32){
    set(1664,z,154.04);set(1696,z,153.78);set(1728,z,153.14)
    set(1760,z,150.9)
  }
}

const bends:XZ[]=[
  [1489,-3821],
  [1530,-3851],
  [1556,-3865],
  [1615,-3856],
  [1669,-3850],
  [1679,-3848],
  [1673,-3805],
  [1672,-3752],
  [1690,-3721],
  [1716,-3694],
  [1741,-3657],
  [1734,-3624],
  [1691,-3616],
  [1628,-3606],
  [1604,-3605],
  [1575,-3676],
  [1557,-3710],
  [1528,-3754]
]
// A periodic quadratic spline along the edge of the park. Reparameterize
// by distance for the athletes. Both the path paint and the plants take
// their positions from this same polyline.
const samples=bends.flatMap(([x,z],i)=>{
  const n=bends.length,a=bends[(i+n-1)%n],c=bends[(i+1)%n]
  const steps=Math.ceil((Math.hypot(a[0]-x,a[1]-z)+Math.hypot(c[0]-x,c[1]-z))/8)
  return Array.from({length:steps},(_,j):XZ=>{
    const t=j/steps,p=.5*(1-t)**2,q=.5*t*t
    return [p*a[0]+(1-p-q)*x+q*c[0],p*a[1]+(1-p-q)*z+q*c[1]]
  })
})
function segmentLength(p:XZ,i:number){
  const q=samples[(i+1)%samples.length]
  return Math.hypot(q[0]-p[0],q[1]-p[1])
}
export const lapLength=800
const scale=lapLength/samples.map(segmentLength).reduce((a,b)=>a+b,0)
const loop=samples.map(([x,z]):XZ=>[1611+(x-1611)*scale,-3720+(z+3720)*scale])
let travelled=0
export const runningLoop=loop.map(([x,z],i)=>{
  const [u,v]=loop[(i+1)%loop.length],length=Math.hypot(u-x,v-z)
  const start=travelled
  travelled+=length
  const [a,b]=loop[(i+loop.length-1)%loop.length]
  const norm=Math.hypot(v-b,u-a)
  return {x,z,start,length,dx:(u-x)/length,dz:(v-z)/length,nx:(b-v)/norm,nz:(u-a)/norm}
})
export function pathEdge(i:number,offset:number):XZ{
  const p=runningLoop[i]
  return [p.x+offset*p.nx,p.z+offset*p.nz]
}
export function sportsLap(metres:number,offset=0){
  const m=wrap(metres,lapLength)
  let i=0,k=runningLoop.length
  while(k-i>1){
    const j=(i+k)>>1
    if(m<runningLoop[j].start)k=j
    else i=j
  }
  const a=runningLoop[i],b=runningLoop[(i+1)%runningLoop.length]
  const t=(m-a.start)/a.length,s=1-t
  const dx=a.nz*s+b.nz*t,dz=-a.nx*s-b.nx*t
  const unit=1/Math.hypot(dx,dz)
  return {x:a.x*s+b.x*t-dz*offset,z:a.z*s+b.z*t+dx*offset,dx:dx*unit,dz:dz*unit}
}

// Routes through the grounds stay behind the entry turnstiles and
// between the two banks of sports facilities.
export const gardenRoutes:XZ[][]=[
  [[1563,-3694],[1583,-3701],[1609,-3707],[1631,-3701],[1642,-3681],[1648,-3657],[1660,-3626]],
  [[1575,-3671],[1593,-3678],[1609,-3707],[1615,-3736],[1606,-3759],[1594,-3777],[1578,-3809],[1555,-3846]],
  [[1596,-3621],[1614,-3631],[1622,-3662],[1644,-3676]],
  [[1588,-3682],[1608,-3677],[1622,-3662],[1637,-3649],[1642,-3632],[1638,-3614]],
  [[1614,-3735],[1619,-3757],[1643,-3762],[1669,-3761]],
]
export const entryPath:XZ[]=[[1547,-3685],[1558,-3692],[1563,-3694],[1574,-3698]]

export function segmentDistance(x:number,z:number,p:XZ[]){
  let best=1e10
  for(let k=1;k<p.length;k++){
    const [a,b]=p[k-1],dx=p[k][0]-a,dz=p[k][1]-b
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    const d=(x-a-dx*t)**2+(z-b-dz*t)**2
    best=Math.min(best,d)
  }
  return best
}
const grounds=[entryPath,...gardenRoutes]
// Shade the spectator lawns and the outside of the jogging loop.
// Positions are shared with the normal instanced canopy tiles.
export type ParkTree=[x:number,z:number,code:number]
export function edgeTrees(){
  const result:ParkTree[]=[]
  const track=runningLoop.map(({x,z}):XZ=>[x,z])
  track.push(track[0])
  function add(x:number,z:number,k:number){
    if(!sportsGrounds(x,z)||areas.some(b=>b.contains(x,z,4.35)))return
    if(segmentDistance(x,z,track)<4.27**2||grounds.some(p=>segmentDistance(x,z,p)<4.66**2))return
    if(x>1711&&z> -3685||x<1591&&z< -3840||x<1587&&z> -3720&&z< -3671)return
    if(result.some(([a,b])=>(x-a)**2+(z-b)**2<7.63**2))return
    const kind=k%6===0?3:k%3===0?2:1
    const h=(kind===2?21:14)+(k*47)%9
    result.push([x,z,h*4+kind])
  }
  for(let i=0;i<80;i++){
    const {x,z}=sportsLap(i*10.16,-6.6)
    add(x,z,i)
  }
  for(let i=0;i<544;i++)add(1490+(i*53)%248,-3871+(i*119)%283,i)
  return result
}

// The centroid of a neighbouring structure can fall outside the park
// while its eave cuts into lane one. Test the same oriented envelope at
// every visual distance, including the simplified footprints in the atlas.
export function overTrack(x:number,z:number,w:number,d:number,a:number){
  if(!w||x<1390||x>1840||z< -3944||z> -3508)return false
  const c=Math.cos(a),s=Math.sin(a)
  const u=w*.5+3.68,v=d*.5+3.68
  for(const p of runningLoop){
    const i=p.x-x,k=p.z-z
    if(Math.abs(i*c+k*s)<u&&Math.abs(k*c-i*s)<v)return true
  }
  return false
}
