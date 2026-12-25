import type {Network,Route,Segment,OnRoute} from './network.ts'

// Fine-grained occupancy index. The scene and transport worker build their
// own caches on demand. Include neighbouring tiles so that a road crossing a
// streaming boundary has the same footprint on both sides.
const width=64,across=640,pad=20480
const column=(v:number)=>Math.max(0,Math.min(across-1,Math.floor((v+pad)/width)))
export class StreetSpace{
  private cells=new Map<number,Segment[][]>()
  private network:Network
  constructor(net:Network){this.network=net}
  private tile(tx:number,tz:number){
    const grid:Segment[][]=Array.from({length:64},()=>[])
    const net=this.network,x=tx*512-pad,z=tz*512-pad
    for(let j=Math.max(0,tz-1);j<=Math.min(79,tz+1);j++)for(let k=Math.max(0,tx-1);k<=Math.min(79,tx+1);k++){
      for(const part of net.tiles[j*80+k]){
        const route=net.routes[part.index]
        if(route.kind<1||route.kind>5||(route.flags&1))continue
        const p=route.points,i=part.i,w=route.width*.5+9
        const left=Math.max(0,Math.floor((Math.min(p[i],p[i+3])-w-x)/width))
        const right=Math.min(7,Math.floor((Math.max(p[i],p[i+3])+w-x)/width))
        const top=Math.max(0,Math.floor((Math.min(p[i+1],p[i+4])-w-z)/width))
        const bottom=Math.min(7,Math.floor((Math.max(p[i+1],p[i+4])+w-z)/width))
        for(let v=top;v<=bottom;v++)for(let u=left;u<=right;u++)grid[v*8+u].push(part)
      }
    }
    this.cells.set(tz*80+tx,grid)
    if(this.cells.size>188)this.cells.delete(this.cells.keys().next().value!)
    return grid
  }
  private parts(x:number,z:number){
    const a=column(x),b=column(z)
    const tx=a>>3,tz=b>>3
    const grid=this.cells.get(tz*80+tx)??this.tile(tx,tz)
    return grid[(b&7)*8+(a&7)]
  }
  // Minimum signed distance to another drivable surface, in metres. The
  // query is designed for offsets up to nine metres beyond the carriageway.
  distance(x:number,z:number,except?:Route,min=1){
    let nearest=10
    for(const {index,i} of this.parts(x,z)){
      const route=this.network.routes[index]
      if(route===except||route.kind<min)continue
      const p=route.points,u=p[i]-x,v=p[i+1]-z,dx=p[i+3]-p[i],dz=p[i+4]-p[i+1]
      const f=Math.min(1,Math.max(0,-(u*dx+v*dz)/(dx*dx+dz*dz||1)))
      const d=(u+dx*f)**2+(v+dz*f)**2
      const r=route.width*.5
      if(nearest+r>0&&d<(nearest+r)**2)nearest=Math.sqrt(d)-r
    }
    return nearest
  }
  // Footways are often mapped separately or directly beside a divided road.
  // Project a parallel walk onto the verge, keeping actual crossings intact.
  pedestrian(pose:OnRoute,except:Route){
    const x=pose.x,z=pose.z
    let best=0,nx=0,nz=0
    for(const {index,i} of this.parts(x,z)){
      const r=this.network.routes[index]
      if(r===except||r.kind<2)continue
      const p=r.points
      const u=x-p[i],v=z-p[i+1],dx=p[i+3]-p[i],dz=p[i+4]-p[i+1]
      const n=dx*dx+dz*dz
      if((dx*pose.dx+dz*pose.dz)**2<.43*n||n<.0001)continue
      const along=u*dx+v*dz
      if(along<0||along>n)continue
      const l=Math.sqrt(n)
      const side=(v*dx-u*dz)/l
      const inset=(r.width*.5+.45)-Math.abs(side)
      if(inset>best){
        best=inset
        nx=-(side<0?-1:1)*dz/l
        nz=(side<0?-1:1)*dx/l
      }
    }
    if(best){
      pose.x+=nx*best;pose.z+=nz*best
      if(this.distance(pose.x,pose.z,undefined,2)<-.35)return false
    }
    return true
  }
  // Divided roads are represented by two independent centrelines. When
  // they share a narrow median, allocate each side half the remaining space.
  verge(x:number,z:number,dx:number,dz:number,except:Route,maximum:number){
    let left=maximum,right=maximum
    for(const {index,i} of this.parts(x,z)){
      const r=this.network.routes[index]
      if(except===r||r.kind<2)continue
      const p=r.points,ax=p[i]-x,az=p[i+1]-z,bx=p[i+3]-p[i],bz=p[i+4]-p[i+1]
      const l=bx*bx+bz*bz
      if(l<.01||(dx*bx+dz*bz)**2<l*.67)continue
      const t=-(ax*bx+az*bz)/l
      if((t<0||t>1)&&(t<0?t*t:(t-1)**2)*l>10)continue
      const side=dx*(az+bz*t)-dz*(ax+bx*t)
      if(Math.abs(side)<except.width*.37)continue
      const allowed=Math.max(.01,(Math.abs(side)-.5*(r.width+except.width))*.5)
      if(side<0)left=Math.min(left,allowed)
      else right=Math.min(right,allowed)
    }
    return [left,right]
  }
  // Locate an adjoining road with a sufficiently different bearing. The
  // projected half-width selects the stop line and zebra crossing location.
  junction(x:number,z:number,dx:number,dz:number,except:Route){
    let radius=0
    for(const {index,i} of this.parts(x,z)){
      const r=this.network.routes[index]
      if(r===except||r.kind<2)continue
      const p=r.points,u=x-p[i],v=z-p[i+1],ex=p[i+3]-p[i],ez=p[i+4]-p[i+1]
      const n=ex*ex+ez*ez,ortho=dx*ez-dz*ex
      if(n<.001||ortho*ortho<.15*n)continue
      const f=Math.min(1,Math.max(0,(u*ex+v*ez)/n))
      if((u-f*ex)**2+(v-f*ez)**2>.85)continue
      radius=Math.max(radius,r.width*.5*Math.min(1.44,Math.sqrt(n)/Math.abs(ortho)))
    }
    return radius
  }
}
