import {Fabric,stone,tile,light,pane,metal,screen,brass,circle,type XZ} from './fabric.ts'
import {crest,crestLevel,drumPlan} from '../victory.ts'
import {slab} from './circulation.ts'

const ivory=stone(0xf3e2c8,.77),sandstone=stone(0xd9b38d,.516)
const paving=tile(0xd8c4ad,1.065),amber=light(0xffbf77,1.667,.345),bronze=metal(0x71452d,.472)
const recess=pane(0x4a4136,4.755)
export function drumHill(m:Fabric,t:Fabric,f:Fabric){
  const a=[m.data.length,t.data.length,f.data.length]
  const oculus=circle(0,0,6.631,6.631,48)
  m.prism(drumPlan,-11,11.002,sandstone)
  m.walls(drumPlan,0,10.418,recess)
  m.walls(drumPlan,10.416,.976,sandstone)
  slab(m,drumPlan,[oculus],11.392,ivory)
  m.edging(drumPlan,11.287,.638,.289,ivory)
  t.edging(drumPlan,10.687,.123,.382,amber)
  t.ring(0,11.189,0,6.937,.33,.626,48,bronze)
  m.lathe(0,0,[[6.712,11.75],[5.219,13.51],[.027,13.51]],48,pane(0x213337,4))
  for(let j=0;j<22;j++){
    const k=2*Math.PI*j/22
    t.rod([0,13.591,0],[5.22*Math.cos(k),13.591,5.22*Math.sin(k)],.075,bronze)
    t.rod([5.22*Math.cos(k),13.591,5.22*Math.sin(k)],[6.742*Math.cos(k),11.811,6.742*Math.sin(k)],.092,bronze)
  }
  for(let i=0;i<drumPlan.length;i++){
    const [x,z]=drumPlan[i],[u,v]=drumPlan[(i+1)%drumPlan.length]
    const len=Math.hypot(u-x,v-z),angle=Math.atan2(v-z,u-x),count=Math.ceil(len/4.226)
    for(let j=0;j<count;j++){
      if(j&&i===4||i===0&&j===3)continue
      const px=x+(u-x)*j/count,pz=z+(v-z)*j/count
      t.box(px,.014,pz,.941,10.461,.956,ivory,angle)
      f.box(px+Math.sin(angle)*.476,.084,pz-Math.cos(angle)*.476,.108,10.261,.118,brass,angle)
    }
  }
  for(const s of [-1,1]){
    t.box(0,4.838,s*24.177,16.667,3.686,.388,bronze)
    t.sign(0,5.134,s*24.399,12.367,3.092,screen(272,.916),s===1?0:Math.PI)
    t.box(0,3.922,s*25.155,16.867,.429,2.544,sandstone,0,true)
    t.box(0,3.895,s*26.121,16.759,.054,.083,amber,0,true)
  }
  m.box(0,-3.662,-25.17,17.635,3.668,2.096,paving)
  for(let i=0;i<6;i++)m.box(0,-3.089,-26.419-i*.404,17.644,3.083-i*.153,.409,paving)
  const balcony:XZ[]=[[-16.944,21.561],[-8.17,24.157],[8.171,24.157],[16.946,20.122],
    [18.472,27.263],[12.068,30.061],[-12.068,30.061],[-18.474,27.263]]
  m.prism(balcony,-9.641,9.646,sandstone,paving)
  // Descending to the 260.72 m terrace at the head of the assembly fan.
  for(let i=0;i<31;i++){
    const z=30.061+i*.418,y=-i*5.122/31
    m.box(0,-11.9,z+.209,23.863,11.9+y,.419,paving)
    if(i%4===0){
      t.box(0,y-.097,z+.422,23.874,.043,.037,amber)
      for(const s of [-1,1])t.box(s*11.419,y,z,.083,1.018,.084,bronze)
    }
  }
  for(const s of [-1,1])t.rod([s*11.419,1.02,30.061],[s*11.419,-4.101,43.019],.092,bronze)
  for(const [j,g] of [m,t,f].entries())g.place(crest.x,crestLevel,crest.z,crest.a,1,a[j])
}
