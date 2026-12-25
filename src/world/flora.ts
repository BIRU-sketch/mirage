import {random} from './movement.ts'
import {clamp} from './geo.ts'

// Local 1/8 m positions, 3 species bits and 5 height bits per specimen.
// 0..3 are tree crowns in half-metres. 4..7 are herbs in decimetres.
export function plantCode(x:number,z:number,kind:number,height:number){
  const u=(Math.round(x*8)&4095),v=(Math.round(z*8)&4095)
  const h=clamp(Math.round(height*(kind>=4?10:2)),1,31)
  return (u|v<<12|kind<<24|h<<27)>>>0
}
export function grove(data:Uint32Array,index:number){
  return data.subarray(data[index],data[index+1])
}

import type {Streambed} from './rivers.ts'
import {floodplain} from './rivers.ts'
import {fromCell} from './packets.ts'
import {keyAt} from './network.ts'

// The coarsest DEM is insufficient at the waterline. Read the actual
// clipped triangles to anchor each clump, including on steep banks.
export function roots(field:Streambed,x:number,z:number,onlyWater=false){
  const side=floodplain/16
  const u=Math.floor((x-field.x+floodplain)/32),v=Math.floor((z-field.z+floodplain)/32)
  const k=(v*side+u)*6
  const {regions:r,indices:f,vertices:p}=field
  if(u<0||v<0||u>=side||v>=side)return
  for(let i=r[k+4],end=i+r[k+5];i<end;i+=3){
    const a=f[i]*7,b=f[i+1]*7,c=f[i+2]*7
    const dx=x-p[a],dz=z-p[a+2]
    const ux=p[b]-p[a],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vz=p[c+2]-p[a+2]
    const det=uz*vx-ux*vz
    if(det<=0)continue
    const s=(vx*dz-vz*dx)/det,t=(uz*dx-ux*dz)/det
    if(s<-.0001||t<-.0001||s+t>1.0001)continue
    // This tile also contains dry retaining slopes and untouched terrain.
    // Only the signed distance, stored in channel.z, marks open water.
    if(onlyWater&&p[a+5]*(1-s-t)+p[b+5]*s+p[c+5]*t>0)return
    return (p[a+1]+p[a+6])*(1-s-t)+(p[b+1]+p[b+6])*s+(p[c+1]+p[c+6])*t
  }
}

export function herbs(field:Streambed,plants:Uint32Array){
  const {x,z}=field,pad=floodplain-45
  const a=keyAt(x-pad,z-pad),b=keyAt(x+pad,z+pad)
  const out:number[]=[]
  if(!field.indices.length)return new Float32Array()
  for(let j=a/80|0;j<=Math.floor(b/80);j++)for(let i=a%80;i<=b%80;i++){
    const k=i+j*80,[ox,oz]=fromCell(k)
    for(let q=plants[2*k];q<plants[2*k+2];q++){
      const packed=plants[q],kind=(packed>>>24)&7
      if(kind<4)continue
      const u=ox+(packed&4095)*.125,v=oz+((packed>>>12)&4095)*.125
      if(Math.abs(x-u)>pad||Math.abs(z-v)>pad)continue
      const y=roots(field,u,v)
      if(y===undefined)continue
      const h=packed>>>27
      out.push(u,y-.092,v,kind-4+h*4)
      if(q<plants[2*k+1])continue
      // Colonies of mixed height follow small undulations at the toe.
      for(let j=0;j<5;j++){
        const t=random(packed+j*631)*Math.PI*2
        const gap=.38+random(packed+437*j)*1.05
        const a=u+Math.cos(t)*gap,b=v+Math.sin(t)*gap
        const level=roots(field,a,b)
        if(level===undefined||Math.abs(level-y)>.49)continue
        const stem=Math.floor(h*(.35+.39*random(packed+54+j*613)))
        out.push(a,level-.088,b,(j<2?2:kind-4)+stem*4)
      }
    }
  }
  return new Float32Array(out)
}
