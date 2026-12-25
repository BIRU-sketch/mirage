import {beherawi} from './auditorium.ts'
import {distanceAt,type Basins} from './basins.ts'
import {clamp,radians,smooth} from './geo.ts'
import {Way,type Network} from './network.ts'
import {marketHours,type Pitch} from './trades.ts'

export const places=['gums','merkato','arterial','akaki','tin','gefersa','stage'] as const
export type PlaceSound=typeof places[number]
export type Ear={gain:number,pan:number,cutoff:number}
export type Listener={x:number,z:number,height:number,heading:number,hour:number,rain:number,night:number,traffic:number}
type Source={x:number,z:number,level:number,height:number}
const quiet=():Source=>({x:0,z:0,level:0,height:0})

/** Coarse acoustic field for the local ambience loops. The sound follows
 * source positions, independently of whether their geometry is visible.
 * Use the CPU copy of the cover and building grids. No GPU readback. */
export class SoundField{
  private atX=1e9
  private atZ=1e9
  private dim:number
  private readonly centres={gums:quiet(),merkato:quiet(),arterial:quiet(),akaki:quiet(),tin:quiet(),gefersa:quiet(),stage:quiet()}
  private readonly mix=Object.fromEntries(places.map(k=>[k,{gain:0,pan:0,cutoff:17000}])) as Record<PlaceSound,Ear>
  private cover:Uint8Array
  private roofs:Uint8Array
  private stalls:readonly Pitch[]
  private roads:Network
  private lakes?:Basins
  constructor(cover:Uint8Array,roofs:Uint8Array,roads:Network,stalls:readonly Pitch[],lakes?:Basins){
    this.lakes=lakes
    const [x,z]=beherawi.at(0,-16.72)
    this.centres.stage={x,z,height:2.9,level:1}
    this.cover=cover
    this.roofs=roofs
    this.dim=Math.round(Math.sqrt(roofs.length))
    this.stalls=stalls
    this.roads=roads
  }
  private mass(x:number,z:number){
    const n=this.dim
    const col=Math.floor((x/30720+.5)*n),row=Math.floor((z/30720+.5)*n)
    if(col<0||col>=n||row<0||row>=n)return 0
    return (this.roofs[row*n+col]/12)**2
  }
  private locate(x:number,z:number){
    if((x-this.atX)**2+(z-this.atZ)**2<2.4**2)return
    this.atX=x
    this.atZ=z
    const {gums,merkato,arterial,akaki,tin}=this.centres
    // Weight a patch of tree crowns by solid angle for the forest wash.
    let sx=0,sz=0,w=0,area=0
    const col=Math.floor(x/20)+1024,row=Math.floor(z/20)+1024
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
      const a=col+i,b=row+j
      if(a<0||b<0||a>=2048||b>=2048)continue
      const u=(a-1023.5)*20,v=(b-1023.5)*20
      const k=1/(1+((u-x)**2+(v-z)**2)/760)
      const tree=this.cover[4*(b*2048+a)+3]*k/255
      sx+=tree*u;sz+=tree*v;w+=tree;area+=k
    }
    gums.level=smooth(.046,.553,w/area)
    gums.x=w?sx/w:x;gums.z=w?sz/w:z;gums.height=12

    merkato.level=0
    if(Math.abs(x+2475)<684&&Math.abs(z+5400)<806){
      sx=sz=w=0
      for(const p of this.stalls){
        const d2=(x-p.x)**2+(z-p.z)**2
        if(d2>138**2)continue
        const k=(1-d2/(138**2))**2/(1+d2/327)
        sx+=k*p.x;sz+=k*p.z;w+=k
      }
      if(w){
        merkato.x=sx/w;merkato.z=sz/w;merkato.height=1.55
        merkato.level=1-Math.exp(-w*.159)
      }
    }
    const waves=this.centres.gefersa
    waves.level=0
    if(this.lakes)for(const b of this.lakes.all){
      if(x<b.x||x>b.right||z<b.z||z>b.bottom)continue
      const edge=distanceAt(b,x,z)
      if(edge<=-63.5)continue
      // The gradient points towards the water. Pan to the closest
      // shore and let the small lapping sounds recede in open water.
      const a=distanceAt(b,x+3,z)-distanceAt(b,x-3,z)
      const c=distanceAt(b,x,z+3)-distanceAt(b,x,z-3)
      const r=1/Math.max(1,Math.hypot(a,c))
      const delta=edge>0?Math.min(26,edge):edge
      waves.x=x-delta*a*r;waves.z=z-delta*c*r;waves.height=0
      waves.level=edge>0?1-.54*smooth(0,54,edge):1-smooth(12,62,-edge)
      break
    }
    const river=this.roads.closest(x,z,105,Way.Water,Way.Water)
    akaki.level=river?clamp(.24+.091*river.route.width,.26,1):0
    if(river){akaki.x=river.x;akaki.z=river.z;akaki.height=-.85}
    const street=this.roads.closest(x,z,454,Way.Collector,Way.Highway)
    arterial.level=street?clamp(.63+.017*street.route.width,.65,1):0
    if(street){arterial.x=street.x;arterial.z=street.z;arterial.height=1}

    // A low roof is a proxy for a possible sheet-metal surface. Keep
    // parks, the runway and the upper storeys of towers free of this cue.
    let nearest=1e5
    tin.level=0
    const step=30720/this.dim
    const x0=(Math.floor(x/step)+.5)*step,z0=(Math.floor(z/step)+.5)*step
    for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
      const u=x0+i*step,v=z0+j*step,d2=(u-x)**2+(v-z)**2
      if(d2>nearest)continue
      const h=this.mass(u,v)
      if(h<1.78||h>7.8)continue
      tin.x=u;tin.z=v;tin.height=h;tin.level=1;nearest=d2
    }
  }
  sample({x,z,heading,height,hour,rain,night,traffic}:Listener){
    if(height<=825)this.locate(x,z)
    const rightX=Math.cos(heading*radians),rightZ=Math.sin(heading*radians)
    for(const key of places){
      const src=this.centres[key],dest=this.mix[key]
      if(!src.level||height>825){dest.gain=0;continue}
      const dx=src.x-x,dz=src.z-z,dy=height-src.height
      const d=Math.sqrt(dx*dx+dz*dz+dy*dy)
      let gain=0,spread=1,falloff=0
      switch(key){
        case 'gums':
          gain=.489*(1-.91*night)*(1-.64*rain)
          spread=.45;falloff=smooth(13,158,d)
          break
        case 'merkato':
          gain=marketHours(hour)?.755*(1-.48*rain):0
          spread=.57;falloff=smooth(7,128,d)
          break
        case 'arterial':
          gain=(.386+.325*traffic)*(1-.65*night)/(1+.003*d)
          spread=.39;falloff=smooth(80,667,d)
          break
        case 'akaki':
          gain=(.85+.21*rain)/(1+.036*d)
          spread=.82;falloff=smooth(7,87,d)
          break
        case 'gefersa':
          gain=(.92+.114*rain)/(1+.015*d)
          spread=.72;falloff=smooth(18,102,d)
          break
        case 'stage':{
          const u=Math.abs(beherawi.u(x,z)),v=beherawi.v(x,z)
          const window=smooth(9.13,9.55,hour)*(1-smooth(21.12,21.52,hour))
          const shell=Math.max(u-14.54,Math.abs(v)-36.95,height-17.41,-height)
          const foyer=smooth(24.5,29.67,v)
          const closed=smooth(-.42,1.34,shell)
          const onStage=1-smooth(6,56,d)
          dest.pan=.71*clamp((dx*rightX+dz*rightZ)/Math.max(6,d),-1,1)
          dest.cutoff=(10453+5812*onStage)*(1-foyer*.722)*(1-closed*.829)
          dest.gain=window*(1-smooth(1.51,9.28,shell))*(1-closed*.956)*(1-foyer*.645)*(.429+.527*onStage)
          continue
        }
        case 'tin':
          gain=rain*.84
          spread=.53;falloff=smooth(4,37,d)
          break
      }
      // Test a few points above the approximate local ground. This is
      // deliberately a muffling cue, not a solver for sound propagation.
      let behind=0
      if(falloff<1&&d>16&&key!=='tin'){
        for(const f of [.23,.51,.72]){
          const block=this.mass(x+f*dx,z+f*dz)
          if(block>Math.max(2.5,height-dy*f+1.5))behind+=.27
        }
      }
      dest.pan=spread*clamp((dx*rightX+dz*rightZ)/Math.max(10,d),-1,1)
      dest.cutoff=clamp(17200/(1+d*.032+behind*9),520,16600)
      dest.gain=gain*src.level*(1-falloff)*(1-.59*behind)
    }
    return this.mix
  }
}
