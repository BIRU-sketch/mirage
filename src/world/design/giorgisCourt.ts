import {giorgis,octagon} from '../sanctuaries.ts'
import {TAU,tile,stone,metal,light,grass,type Draft,type XZ} from './fabric.ts'
import {drape,path} from './landscape.ts'
import {rosette} from './planting.ts'
import type {Relief} from '../geo.ts'

const edge=stone(0xb5a48c),seat=stone(0xc2bdb3),copper=metal(0x765933,.568)
const block=tile(0xc2ad8e,.396),band=tile(0x826b54,.328),pool=light(0xffbd6a,1.938,.181)

/** A paved ambulatory opens into the canopy around the mapped octagon.
 * Keep the three approaches clear of benches and low garden rails. */
export function giorgisCourt(g:Relief):Draft{
  return (m,t,f)=>{
    const p=(r:number)=>giorgis.path(octagon(r))
    drape(m,g,p(33.92),block,.095,[p(18.391)])
    for(const r of [22.054,22.421,27.214,27.679,28.082,32.126])
      drape(t,g,p(r),band,.104,[p(r-.149)])
    drape(m,g,path(giorgis.path([[0,-30.991],[0,-39.176],[-3.863,-49.349],[-4.619,-60.661]]),5.34),block,.091)
    for(let k=0;k<8;k++){
      const a=k*TAU/8,c=Math.cos(a),s=Math.sin(a)
      const point=(x:number,z:number):XZ=>giorgis.at(x*c+s*z,x*s-z*c)
      for(const side of [-1,1]){
        const x=side*6.327
        const bed=[point(x-3.482,28.636),point(x+3.482,28.636),point(x+3.606,33.651),point(x-3.606,33.651)]
        drape(t,g,bed,grass(0x526722),.16)
        for(let j=0;j<3;j++){
          const [u,v]=bed[j===2?3:j],[q,r]=bed[j===2?0:j+1]
          t.rod([u,g.at(u,v)+.216,v],[q,g.at(q,r)+.216,r],.317,edge,4)
        }
        const [u,v]=point(x,27.46),y=g.at(u,v)
        for(const hand of [-1,1]){
          const [b,d]=point(x+.798*hand,27.46)
          t.box(b,y-.144,d,.304,.654,.476,edge,a)
        }
        t.box(u,y+.49,v,2.223,.121,.593,seat,a,true)
        const [b,d]=point(x,27.741)
        t.box(b,y+.611,d,2.224,.531,.163,seat,a)
        const [q,r]=point(x+2.503*side,29.426),h=g.at(q,r)
        for(let j=-1;j<=1;j++){
          const [px,pz]=point(x+1.536*j,29.944+.974*Math.cos(k+j))
          rosette(f,px,g.at(px,pz)+.124,pz,.931,1.37+.162*j,11)
        }
        if(side>0){
          t.cylinder(q,h+.095,r,.221,.491,7,edge)
          t.rod([q,h+.494,r],[q,h+3.428,r],.123,copper,6,.073)
          t.dome(q,h+3.56,r,.238,.308,pool,8,4,true)
          t.cylinder(q,h+3.893,r,.289,.083,8,copper)
        }
      }
    }
  }
}
