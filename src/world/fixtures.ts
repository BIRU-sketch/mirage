import type {GeometryPacket} from './mesh.ts'

export type Circuit='avenue'|'shop'|'site'|'sports'
export const width=128,spacing=5,slots=8,maxLights=4095,rows=192
export const pitch=8
// An emitter uses two consecutive RGBA texels. Coordinates and radius in
// metres, then linear colour, peak intensity and light distribution. Only
// lit surfaces that represent physical fixtures get a local pool of light.
export function fixtures(packet:GeometryPacket,kind:Circuit){
  const {indices:t,data:v}=packet
  const result:number[]=[]
  const cells=new Set<number>()
  const site=kind==='site'||kind==='sports'
  for(let i=0;i<t.length;i+=3){
    const j=t[i]*12
    const material=v[j+8]%128
    const panel=site&&material===7&&v[j+10]!==60
    if(!panel&&(material!==3||v[j+10]<1.2))continue
    const ny=v[j+4]
    // Street poles have downward facing bulbs. Shop lighting shares a
    // bottom face with an awning. Ignore the tops and ends of these bars.
    if(!site&&ny>-.96)continue
    const k=t[i+1]*12,l=t[i+2]*12
    const ax=v[j],ay=v[j+1],az=v[j+2]
    const bx=v[k],by=v[k+1],bz=v[k+2]
    const cx=v[l],cy=v[l+1],cz=v[l+2]
    const dx=Math.max(ax,bx,cx)-Math.min(ax,bx,cx)
    const dy=Math.max(ay,by,cy)-Math.min(ay,by,cy)
    const dz=Math.max(az,bz,cz)-Math.min(az,bz,cz)
    const quad=t[i+3]===t[i]&&t[i+4]===t[i+2]
    if(quad)i+=3
    if(dx+dy+dz<.135||dy>6.3||dx+dz>(panel?34:13))continue
    // Opposite corners give the exact centre even on a rotated arm.
    const x=(quad?(ax+cx)*.5:Math.min(ax,bx,cx)+.5*dx)+(panel?v[j+3]*.83:0)
    const y=quad?(ay+cy)*.5:Math.min(ay,by,cy)+.5*dy
    const z=(quad?(az+cz)*.5:Math.min(az,bz,cz)+.5*dz)+(panel?v[j+5]*.83:0)
    const key=Math.floor(x/3.3)+Math.floor(z/3.3)*32768+Math.floor(y/4.2)*1073741824
    if(cells.has(key))continue
    cells.add(key)
    const color=panel?(v[j+10]%3===0?0xffc579:0xffe3bf):v[j+9],intensity=panel?1.35:v[j+10]
    const avenue=kind==='avenue',small=kind==='shop'
    // Tall pitch and court pylons illuminate the playable surface and
    // moving people below them. The lower canopy lamps retain their short reach.
    const flood=kind==='sports'&&!panel&&intensity>=3.75
    const reach=flood?(intensity>=4?44:27):avenue?intensity>=5?24:17:small?8.7:Math.min(16,8.48+.85*intensity+Math.sqrt(dx+dz))
    const power=flood?(intensity>=4?.67:.52):avenue?1.08:small?.38:Math.min(1.32,.27*intensity)
    const red=((color>>16)&255)/255,green=((color>>8)&255)/255,blue=(color&255)/255
    result.push(x,y+(site?.02:-.088),z,reach,power*red*red,power*green*green,power*blue*blue,site&&!flood?.24:1)
  }
  if(result.length)packet.lights=new Float32Array(result)
  return packet
}

const start=width*width*4
/**
 * Fixed origin in world space so that slight camera movements do not
 * move the boundaries of the bins. Each square can reference up to eight
 * sources, packed into pairs of exact 12-bit integers. Slot zero is empty.
 * Nearby bright lights take priority when the list overflows.
 */
export class LightGrid{
  readonly pixels=new Float32Array(width*rows*4)
  private indices=new Uint16Array(width*width*slots)
  private scores=new Float32Array(width*width*slots)
  x=-1e5
  z=-1e5
  count=0
  dropped=0
  reset(x:number,z:number){
    this.x=(Math.round(x/spacing)-width/2)*spacing
    this.z=(Math.round(z/spacing)-width/2)*spacing
    this.count=this.dropped=0
    this.indices.fill(0)
    this.scores.fill(0)
  }
  add(sources:Float32Array){
    const {indices,scores,pixels}=this
    for(let i=0;i<sources.length;i+=pitch){
      const x=(sources[i]-this.x)/spacing,z=(sources[i+2]-this.z)/spacing
      const r=sources[i+3]/spacing
      if(x< -r||x>=width+r||z< -r||z>=width+r)continue
      if(this.count===maxLights){this.dropped++;continue}
      const id=++this.count
      const offset=start+id*pitch
      for(let j=0;j<pitch;j++)pixels[offset+j]=sources[i+j]
      const a=Math.max(0,Math.floor(x-r)),b=Math.min(width-1,Math.floor(x+r))
      const c=Math.max(0,Math.floor(z-r)),d=Math.min(width-1,Math.floor(z+r))
      const value=Math.max(sources[i+4],sources[i+5],sources[i+6])
      for(let j=c;j<=d;j++)for(let k=a;k<=b;k++){
        const dx=Math.abs(x-k-.5),dz=Math.abs(z-j-.5)
        const dist2=dx*dx+dz*dz
        if(dist2>(r+.71)**2)continue
        const score=value/(dist2+r*r*.123)
        const base=slots*(j*width+k)
        let n=base+slots-1
        if(score<=scores[n])continue
        while(n>base&&score>scores[n-1]){
          scores[n]=scores[n-1];indices[n]=indices[n-1];n--
        }
        scores[n]=score
        indices[n]=id
      }
    }
  }
  finish(){
    for(let i=0;i<start;i++)this.pixels[i]=this.indices[i*2]+this.indices[i*2+1]*4096
  }
}
