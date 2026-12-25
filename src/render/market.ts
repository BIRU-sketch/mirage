import * as T from 'three'
import type {Artwork} from '../world/art.ts'
import {trades,type Pitch} from '../world/trades.ts'
import type {Relief} from '../world/geo.ts'
import {random} from '../world/movement.ts'
import {silhouettes} from '../world/outfits.ts'
import {floorLift,stallShade} from '../world/stallLamps.ts'
import {pitchModel} from '../world/design/trading.ts'
import {MovingBatch,movingMaterial,type MovingView} from './moving.ts'

const sheets=[
  [3,0xbdd4dc],[4,0xeabb83],[3,0x7895a4],[5,0x989899],[4,0xddded2],[5,0xb9ddf0],[3,0x8bdbbc],
]
const inks=[0x975431,0x24415d,0x585746,0xdba463,0x41747a,0xb05024,0xe0d1b5,0x5c392c]
const width=48
type Shop=Pitch&{y:number,shade:number}
type Row={x:number,y:number,z:number,shops:Shop[]}
type Person=(type:number,id:number,pos:T.Vector3,x:number,y:number,z:number,dx:number,dz:number,phase:number,motion:number)=>void

/** Pitch locations and trades are static. Only nearby customers, vendors,
 * weather and the opening or closing time need per-frame updates. */
export class Market {
  readonly group=new T.Group()
  private rows:Row[]=[]
  private batches:MovingBatch[]=[]
  private terrain:Relief
  static create(terrain:Relief,common:T.ShaderMaterial,art:Artwork,sites:Pitch[]){
    const {goods}=art
    const material=movingMaterial(common)
    material.uniforms={...material.uniforms,uGoods:{value:goods}}
    material.defines={MERKATO:1}
    return new Market(terrain,sites,material)
  }
  private constructor(terrain:Relief,sites:Pitch[],material:T.ShaderMaterial){
    this.group.name='Merkato'
    this.terrain=terrain
    const blocks=new Map<number,Row>()
    for(const s of sites){
      const x=Math.floor(s.x/width),z=Math.floor(s.z/width),key=z*1024+x
      const y=terrain.at(s.x,s.z)+floorLift
      let row=blocks.get(key)
      if(!row){
        row={x:(x+.5)*width,y,z:(z+.5)*width,shops:[]}
        blocks.set(key,row)
      }
      row.shops.push({...s,y,shade:stallShade(s.id)})
    }
    this.rows=Array.from(blocks.values())
    for(let lod=0;lod<3;lod++)for(let t=0;t<(lod===2?1:trades.length);t++){
      const b=new MovingBatch('Market · '+(lod===2?'roofs':trades[t]),pitchModel(t,lod),material,[48,142,1740][lod])
      b.mesh.userData.movingShadow=lod<2
      this.batches.push(b)
      this.group.add(b.mesh)
    }
  }
  update(view:MovingView,pos:T.Vector3,detail:number,pop:number,time:number,hour:number,person:Person,contact:MovingBatch){
    const range=112+229*detail
    if(pos.x< -2950-range||pos.x> -1980+range||pos.z< -5940-range||pos.z> -4830+range){
      this.group.visible=false
      return 0
    }
    this.group.visible=true
    const max=range**2,mid=(57*detail+33)**2,near=(18*detail+10)**2
    const clock=Math.abs(hour-12.68)
    let total=0
    for(const row of this.rows){
      if((pos.x-row.x)**2+(pos.z-row.z)**2>(range+36)**2||!view.visible(row.x,row.y,row.z,41))continue
      for(const shop of row.shops){
        const {x,y,z,dx,dz,id,color,shade,trade}=shop
        const d=(pos.x-x)**2+(pos.z-z)**2+(pos.y-y)**2
        if(d>max||!view.visible(x,y+1,z,4.6)||view.sight?.hidden(x,y-1.1,z,4.08,4.5))continue
        const index=d>mid?14:d>near?trade+7:trade
        const [swatch,tint]=sheets[color]
        this.batches[index].put(x,y,z,dx,dz,0,1,tint,inks[id%8],inks[(id>>3)%8],swatch,shade)
        total++
        if(d>mid)continue
        contact.put(x,y+.046,z,dx,dz,0,1,2.81,1.89)
        if(clock>5.41+.86*shade)continue
        const customer=(i:number,u:number,v:number,a:number)=>{
          const h=id+i*397
          if(random(h+6)>pop*(i===0?.986:i===1?.81:i===2?.569:.236))return
          const X=x+dx*u-dz*v,Z=z+dz*u+dx*v
          const c=Math.cos(a),s=Math.sin(a)
          person(Math.floor(silhouettes*random(h+21)),h,pos,X,this.terrain.at(X,Z)+.052,Z,dx*c-dz*s,dz*c+dx*s,time+h%9,.082)
        }
        customer(0,(random(id+84)-.5)*1.34,-.195,1.362+.48*shade)
        customer(1,-.31+random(id+27)*.74,1.699,-1.86+.6*shade)
        customer(2,-1.391+random(id+15)*.48,1.754,-.81-.37*shade)
        customer(3,1.196+.22*shade,1.898,-2.49+.61*shade)
      }
    }
    for(const b of this.batches)b.commit()
    return total
  }
}
