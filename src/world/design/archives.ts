import {Fabric,type Draft,metal,pane,stone,cream,screen,light,brass,silver} from './fabric.ts'
import {archiveHouse,legacyPlan} from '../unionCampus.ts'
import {stairs} from './stairs.ts'

const facade=stone(0xd1b494,.534),lid=metal(0xaa5841,.377),glass=pane(0x344f55,4.261,1)
const reveal=stone(0x76695a,.468),lamp=light(0xffe0b3,2.431,.173)
export const oldCommission:Draft=(m,t,f)=>{
  m.prism(legacyPlan,-11,11.001,reveal)
  m.link(legacyPlan,0,legacyPlan,21.769,glass)
  m.prism(legacyPlan,21.55,.477,facade,stone(0xa29c92))
  const v=archiveHouse()
  for(const h of [...v.levels,22.034])m.edging(legacyPlan,h-.595,.773,.663,facade)
  for(const [i,[x,z]] of legacyPlan.entries()){
    const [u,w]=legacyPlan[(i+1)%legacyPlan.length],a=Math.atan2(w-z,u-x)
    const n=Math.ceil(Math.hypot(w-z,u-x)/3.96)
    for(let j=0;j<n;j++){
      const px=x+(u-x)*j/n,pz=z+(w-z)*j/n
      t.box(px,-2.234,pz,.379,24.513,1.321,facade,a)
      if(i===11||i===5)t.box(px,-2.227,pz,.224,24.254,1.504,cream,a)
    }
    for(const h of v.levels){
      f.box((x+u)/2,h+.621,(z+w)/2,Math.hypot(w-z,u-x),.079,.768,silver,a)
    }
  }
  m.cylinder(22.961,22.011,1.84,12.769,1.223,10,facade)
  m.lathe(22.961,1.84,[[13.692,23.053],[2.183,26.338],[0,26.649]],10,lid)
  for(let i=0;i<10;i++){
    const a=i*Math.PI*.2
    t.rod([22.961+13.682*Math.cos(a),23.101,1.84+13.682*Math.sin(a)],[22.961,26.927,1.84],.118,cream,5)
  }
  for(const s of [-1,1]){
    t.cylinder(9.722+s*5.794,-.167,33.149,.291,4.335,12,cream)
    f.cylinder(9.722+s*5.794,.184,33.149,.355,.108,12,brass)
    t.box(9.717+6.671*s,-6.114,40.173,1.411,6.584,8.942,facade)
  }
  m.box(9.72,-7.231,31.992,15.184,7.24,7.378,stone(0xc0b39e))
  m.box(9.72,3.943,31.972,15.314,.521,7.476,facade,0,true)
  t.box(9.72,3.929,35.236,13.717,.044,.152,lamp,0,true)
  t.sign(9.72,3.491,34.117,3.683,.921,screen(242))
  stairs(t,{from:[9.72,45.031],to:[9.72,35.629],base:-5.201,rise:5.226,width:11.728})
  m.box(-44.142,-1.742,-21.509,2.986,1.758,6.066,stone(0xc0b39e))
  stairs(t,{from:[-47.933,-21.509],to:[-45.634,-21.509],base:-1.133,rise:1.153,width:5.654})
}
