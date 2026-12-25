import {Fabric,metal,stone,type Vec} from './fabric.ts'
import {bead,sweep} from './sculpt.ts'

// Anonymous bronzes in the stride and finishing poses of a distance race.
// No portrait likenesses. The leading foot is the origin of the pedestal.
const copper=metal(0xa96a41,.39),bright=metal(0xd39b5b,.51),patina=metal(0x6f513d,.35)
const basalt=stone(0x433e35)
export function bronze(cheer:boolean){
  const m=new Fabric()
  const lean=cheer?-.04:.123
  sweep(m,[[-.044,.832,0,.069,.119],[-.033,.917,0,.153,.188],[.001,1.096,0,.107,.157],
    [lean,1.288,0,.133,.195],[lean+.015,1.403,0,.109,.223],[lean+.02,1.467,0,.074,.113],
    [lean+.059,1.53,0,.059,.074]],copper,9)
  sweep(m,[[-.028,.807,0,.127,.147],[-.04,.877,0,.176,.195],[.005,1.031,0,.136,.178]],patina,9)
  const x=lean+.073
  bead(m,x,1.616,0,.115,.143,.103,copper,8)
  bead(m,x-.012,1.678,0,.118,.094,.115,patina,7)
  bead(m,x+.104,1.606,0,.029,.042,.029,bright,5)
  for(const k of [-1,1]){
    // Arms rotate opposite the leading thigh.
    const elbow:Vec=cheer?[.192,1.68,.464*k]:k===1?[.324,1.08,.268]:[-.183,1.169,-.249]
    const wrist:Vec=cheer?[.214,1.907,.537*k]:k===1?[.471,1.337,.132]:[-.021,.933,-.234]
    const arm:Vec=[lean,1.377,k*.215]
    sweep(m,[[...arm,.076],[(arm[0]+elbow[0])*.5,(arm[1]+elbow[1])*.5,k*(cheer?.353:.257),.068],
      [...elbow,.049],[(wrist[0]+elbow[0])*.5,(wrist[1]+elbow[1])*.5,(wrist[2]+elbow[2])*.5,.05],
      [...wrist,.034]],copper,7)
    bead(m,wrist[0],wrist[1],wrist[2],.041,.061,.044,copper,6)
    const knee:Vec=k===1?[-.197,.47,.112]:[.294,.524,-.103]
    const ankle:Vec=k===1?[-.61,.491,.111]:[.119,.116,-.113]
    sweep(m,[[-.036,.918,k*.085,.115],[-.035,.843,k*.105,.116],
      [(knee[0]-.046)*.5,.695,k*.116,.093],[...knee,.067],
      [(ankle[0]+knee[0])*.5,(ankle[1]+knee[1])*.5,k*.107,.069],[...ankle,.043]],copper,8)
    bead(m,ankle[0]+.054,ankle[1]-.05,ankle[2],.134,.061,.058,patina,6)
  }
  return m
}

export function plinth(m:Fabric,f:Fabric,x:number,y:number,z:number,a:number,figure:Fabric){
  m.cylinder(x,y-.44,z,.694,.81,10,basalt)
  m.cylinder(x,y+.367,z,.705,.052,10,bright)
  m.cylinder(x,y+.412,z,.699,.077,10,basalt)
  f.copy(figure,x,y+.489,z,a,1.198)
  const p=x-.551*Math.sin(a),q=z+.551*Math.cos(a)
  f.box(p,y+.101,q,.54,.21,.174,bright,a)
}
