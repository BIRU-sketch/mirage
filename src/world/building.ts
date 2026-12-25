import type {Building} from './massing.ts'
import type {XZ} from './mesh.ts'
import type {Relief} from './geo.ts'

export function readBuilding(relief:Relief,view:DataView,i:number,ox:number,oz:number,polygon:boolean):Building{
  const x=ox+view.getUint16(i,true)/32,z=oz+view.getUint16(i+2,true)/32
  const w=view.getUint16(i+4,true)/16,d=view.getUint16(i+6,true)/16
  const a=view.getInt16(i+8,true)*Math.PI/32768,h=view.getUint16(i+10,true)/10
  const kind=view.getUint8(i+12),roof=view.getUint8(i+13),seed=view.getUint8(i+14),n=view.getUint8(i+15)
  const ring:XZ[]=[]
  if(polygon)for(let j=0;j<n;j++){
    ring.push([x+view.getInt16(i+16+j*4,true)/16,z+view.getInt16(i+18+j*4,true)/16])
  }
  // Embed foundations on slopes. The same reference elevation is used for
  // detailed footprints, instanced silhouettes, signs and rooftop props.
  const y=relief.at(x,z)
  const c=Math.cos(a),s=Math.sin(a),ax=c*w*.5,az=s*w*.5,bx=-s*d*.5,bz=c*d*.5
  const p=relief.at(x-ax-bx,z-az-bz),q=relief.at(x+ax-bx,z+az-bz)
  const r=relief.at(x+ax+bx,z+az+bz),t=relief.at(x-ax+bx,z-az+bz)
  const highest=Math.max(p,q,r,t),lowest=Math.min(p,q,r,t)
  const base=Math.max(y+.095,highest-.974)
  const pitch=roof===0?0:Math.min(2.5,d*(roof===2?.22:roof===5?.07:.14))
  return {x,y:base,z,w,d,a,h,kind,roof,seed,ring,pitch,sink:Math.max(1.32,base-lowest+1.37),corners:n,level:0,terrace:false}
}
