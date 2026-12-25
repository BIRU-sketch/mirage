import type {XZ} from './mesh.ts'

/** Exterior quads in exactly the order used by Geometry.walls. The
 * renderer only draws their front side. Never infer these from a building's
 * oriented bounding box, which can span a courtyard or an entire street. */
export function pushWalls(out:number[],ring:XZ[],bottom:number,top:number){
  if(top-bottom<2)return
  for(let i=0;i<ring.length;i++){
    const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length]
    if((bx-ax)**2+(bz-az)**2<2.4**2)continue
    out.push(ax,az,bx,bz,bottom,top)
  }
}

const slots=256,units=slots/(Math.PI*2),depth=3
type Point={x:number,y:number,z:number}
type EdgeSet={walls:Float32Array,x:number,z:number}

/**
 * Index the strongest nearby walls by bearing. The lookup is approximate
 * but the rejection test is geometric. All five planes of ONE front-facing
 * quad must hide the entire upright cylinder. Bins never combine the
 * left half of one wall with the right half of another. This preserves
 * narrow gaps, sloping horizons and sightlines under a terrace.
 */
export class StreetSight {
  private tiles=new Map<number,EdgeSet>()
  private candidates:number[]=[]
  // A slot holds up to three wall plane sets, best coverage first.
  private weights=new Float32Array(slots*depth)
  private list=new Int32Array(slots*depth)
  private planes=new Float64Array(2048*10)
  private sampleX=Infinity
  private sampleZ=Infinity
  private x=0
  private y=0
  private z=0
  private active=false
  enabled=true
  serial=0
  get loaded(){return this.active}
  tests=0
  rejected=0
  walls=0
  attach(id:number,walls:Float32Array,x:number,z:number){
    if(this.tiles.get(id)?.walls===walls)return
    this.tiles.set(id,{walls,x,z})
    this.sampleX=Infinity
    this.serial++
  }
  detach(id:number){
    if(this.tiles.delete(id)){this.sampleX=Infinity;this.serial++}
  }
  private select(x:number,z:number){
    this.sampleX=x;this.sampleZ=z
    this.candidates.length=0
    for(const tile of this.tiles.values()){
      if(Math.abs(x-tile.x)>740||Math.abs(z-tile.z)>740)continue
      const w=tile.walls
      for(let k=0;k<w.length;k+=6){
        const a=w[k],b=w[k+1],c=w[k+2],d=w[k+3]
        if((Math.max(Math.abs(x-(a+c)*.5)-Math.abs(c-a)*.5,0))**2+
           (Math.max(Math.abs(z-(b+d)*.5)-Math.abs(d-b)*.5,0))**2>183**2)continue
        this.candidates.push(a,b,c,d,w[k+4],w[k+5])
      }
    }
    const capacity=this.candidates.length/6*10
    if(this.planes.length<capacity)this.planes=new Float64Array(capacity+4096)
  }
  update(eye:Point,altitude:number){
    const {x,y,z}=eye
    this.tests=this.rejected=0
    if(!this.enabled||altitude>125){if(this.active)this.serial++;this.active=false;return}
    if(this.active&&x===this.x&&y===this.y&&z===this.z&&isFinite(this.sampleX))return
    if((x-this.sampleX)**2+(z-this.sampleZ)**2>39**2)this.select(x,z)
    if(!this.active)this.serial++
    this.active=true
    this.x=x;this.y=y;this.z=z
    const w=this.candidates,p=this.planes,weights=this.weights,list=this.list
    weights.fill(0)
    let n=0
    for(let i=0;i<w.length;i+=6){
      const ax=w[i]-x,az=w[i+1]-z,bx=w[i+2]-x,bz=w[i+3]-z
      const nx=az-bz,nz=bx-ax
      const facing=nx*ax+nz*az
      if(facing<=0)continue
      const len=Math.sqrt(nx*nx+nz*nz)
      const dist=facing/len
      if(dist<1.25||dist>144)continue
      const l=Math.sqrt(ax*ax+az*az),r=Math.sqrt(bx*bx+bz*bz)
      const lower=w[i+4]-y+.035,upper=w[i+5]-y-.035
      const a=Math.floor(Math.atan2(az,ax)*units),b=Math.floor(Math.atan2(bz,bx)*units)
      // The edge goes clockwise as seen from below, i.e. decreasing
      // atan2(z,x) for the portion facing the camera.
      const span=(a-b)&(slots-1)
      const score=(span+1)*Math.min(1,(upper-lower)/dist)/(1+Math.max(0,-upper,lower)/dist)
      p[n]=az/l;p[n+1]=-ax/l
      p[n+2]=-bz/r;p[n+3]=bx/r
      p[n+4]=nx/len;p[n+5]=nz/len;p[n+6]=dist
      p[n+7]=lower/dist;p[n+8]=upper/dist
      for(let j=b;j<=b+span;j++){
        const base=(j&(slots-1))*depth
        if(weights[base+2]>=score)continue
        let k=base+2
        while(k>base&&weights[k-1]<score){
          weights[k]=weights[k-1]
          list[k]=list[k-1]
          k--
        }
        weights[k]=score;list[k]=n
      }
      n+=10
    }
    this.walls=n/10
  }
  hidden(x:number,bottom:number,z:number,radius:number,height:number,motion=0){
    if(!this.active)return false
    const dx=x-this.x,dz=z-this.z
    if(dx*dx+dz*dz<(radius+8)**2)return false
    const idx=(Math.floor(Math.atan2(dz,dx)*units)&(slots-1))*depth
    const p=this.planes
    this.tests++
    const r=radius+.095,lo=bottom-this.y-.095,hi=bottom+height-this.y+.095
    for(let k=idx;k<idx+depth&&this.weights[k]>0;k++){
      const j=this.list[k]
      const d=dx*p[j+4]+dz*p[j+5],dist=p[j+6]
      if(d-r<=dist||dist<=motion)continue
      // A displaced eye sliding by e projects a point at depth d back
      // into the original cone with an offset (d-dist)*e/(dist-eN),
      // where eN is the normal component of e. Expand all test planes
      // by its upper bound so a cached rejection survives camera motion.
      const margin=motion?motion*(d+r-dist)/(dist-motion):0,q=r+margin
      if(p[j]*dx+p[j+1]*dz<q||p[j+2]*dx+p[j+3]*dz<q)continue
      const lower=p[j+7],upper=p[j+8]
      if(lo-margin<lower*d+Math.abs(lower)*q||hi+margin>upper*d-Math.abs(upper)*q)continue
      this.rejected++
      return true
    }
    return false
  }
}
