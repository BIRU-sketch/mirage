import {Fabric,TAU,unit,plus,cross,type Surface,type Vec} from './fabric.ts'
import {random} from '../movement.ts'

const cloth:Surface=[14,1,5,4]
const sat=(q:number)=>Math.max(0,Math.min(1,q))
/** Build a continuous hairline from the forehead over the ears to the
 * nape. The longitudinal coordinate follows the direction of the fibres.
 * A duplicate column at the back closes the UV seam. */
export function groom(m:Fabric,type:number,fine:boolean){
  const curly=type===0,wrap=type===2,braid=type===3||type===5
  const n=fine?(braid?64:48):16,rings=fine?13:6
  const material:Surface=wrap?cloth:[15,0,curly?1:braid?2:0,4]
  const point=(theta:number,t:number):Vec=>{
    const c=Math.cos(theta),s=Math.sin(theta)
    const temple=Math.exp(-(((Math.abs(c)-.373)*7)**2))*(c>0?1:0)
    const start=1.609+.071*c+.014*(1-c*c)-.013*temple
      +.002*Math.cos(13*theta)+.0014*Math.sin(theta*17)-(wrap?.012:0)
    const phi=Math.asin((start-1.616)/.128)
    const a=phi+(TAU*.25-phi)*t
    const v=Math.sin(a),u=Math.cos(a)
    const crown=sat((v+.22)*.93)
    const roll=sat(t*13)
    const curl=.004*Math.cos(17*theta+v*24)+.005*Math.sin(12*theta-u*11)+.003*Math.sin(7*theta+v*33)
    const patch=(curly?.017*crown+curl*.73:braid?.004+.003*Math.cos(theta*16):wrap?.014+.004*Math.sin(a*22+theta*3):.0009*curl/.008)
    const thick=roll*(.013+patch)-.009*(1-roll)
    const swell=curly||wrap?.916:1.054
    const x=-.006+c*u*(.117+thick*swell)
    const z=s*u*(.087+thick*.718)
    return [x,1.616+v*(.123+thick)+s*thick*.083,z]
  }
  const base=m.data.length/12
  for(let j=0;j<=rings;j++)for(let i=0;i<=n;i++){
    const t=j/rings,a=TAU*(i/n-.5),p=point(a,t)
    const tangent=plus(point(a+.039,Math.min(.997,t)),point(a-.039,Math.min(.997,t)),-1)
    const up=plus(point(a,t+.037),point(a,t-.037),-1)
    const normal=j===rings?[0,1,0] as Vec:unit(cross(up,tangent))
    m.push(p,normal,i/n,1-t,material)
    if(i<n&&j<rings){
      const lo=base+j*(n+1)+i,hi=lo+n+1
      m.indices.push(lo,hi,hi+1,lo,hi+1,lo+1)
    }
  }
  if(curly&&fine){
    // Place irregular locks along the silhouette. Small fans share a
    // narrow ring at the root and use a different patch of the curl map.
    for(let k=0;k<52;k++){
      const a=k*2.39996,t=.076+.768*random(167+k*37)
      const centre=point(a,t)
      const axis=unit([centre[0]+.008,centre[1]-1.616,centre[2]])
      const away=unit(cross(axis,[0,1,0])),along=cross(axis,away)
      const r=.006+.011*random(317+k)
      const u0=.24+.52*random(k+51),v0=.23+.51*random(k+167)
      const origin=m.data.length/12
      for(let j=0;j<3;j++)for(let i=0;i<7;i++){
        const q=TAU*i/7
        const x=Math.cos(q),y=Math.sin(q)
        const radial=plus([along[0]*x,along[1]*x,along[2]*x],away,y)
        const gain=j===0?.92:j===1?.74:.184
        const p=plus(plus(centre,radial,r*gain),axis,r*(j===0?-.583:j===1?.232:.463))
        const normal=unit(plus(axis,radial,j===2?.16:j===1?.79:1.27))
        m.push(p,normal,.5*(u0+x*.211*gain),v0+y*.194*gain,material)
        if(j===2)continue
        const l=origin+j*7+i,h=origin+j*7+(i+1)%7
        m.indices.push(l,h,h+7,l,h+7,l+7)
      }
      for(let i=1;i<6;i++)m.indices.push(origin+14,origin+14+i,origin+15+i)
    }
  }
}
