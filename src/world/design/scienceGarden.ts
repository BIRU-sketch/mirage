import {Fabric,TAU,circle,metal,stone,light,tile,timber,slate,grass,screen,type Draft,type XZ,type Surface} from './fabric.ts'
import {drape,path} from './landscape.ts'
import {palm,rosette,hedge} from './planting.ts'
import {scienceLawn,scienceGrounds,disc,orrery,orbitWalk,toDome,scienceWalks} from '../sciencePark.ts'
import {random} from '../movement.ts'
import type {Relief} from '../geo.ts'

const slateWalk=tile(0x958e87,1.13),sand=tile(0xc5b4a1,.854),base=stone(0xcfc7b6)
const graphite=metal(0x373a38,.347),linen=light(0xffdb9b,2.667,.123),bench=timber(0xac7546)

/** A chain of paths at different grades. Project the ground to the
 * actual terrain triangles all the way from the museum steps to the
 * planetarium. The paving narrows at the tip of the southern apron. */
export const scienceGarden=(ground:Relief):Draft=>(m,t,f)=>{
  const levels=(p:XZ)=>ground.at(...p)
  const band=(a:number,b:number,from:number,to:number,n:number,mat:Surface,y:number)=>{
    const path=orbitWalk(a,from,to,n).concat(orbitWalk(b,to,from,n))
    drape(t,ground,path,mat,y)
  }
  const line=(points:XZ[],w=3.2,y=.183,mat=sand)=>drape(t,ground,path(points,w),mat,y)
  const garden=circle(disc.x,disc.z,65.741,65.741,92)
  drape(m,ground,scienceLawn,grass(0x577232),.057,[garden,circle(orrery.x,orrery.z,15.914,15.914,48)])
  const end=TAU-1.339
  for(const from of [-1.339,1.957]){
    const to=from<0?1.957:end
    band(65.518,69.221,from,to,65,slateWalk,.133)
    band(69.207,70.31,from,to,65,base,.112)
    band(70.172,74.763,from,to,65,sand,.142)
    band(74.693,75.173,from,to,65,slateWalk,.163)
  }
  const door=disc.path([[-12.8,70.16],[12.8,70.16],[12.8,81.03],[9.41,84.041],[-9.41,84.041],[-12.8,81.03]])
  drape(t,ground,door,slateWalk,.17)
  line(scienceWalks.at(-1)!,8,.208)
  line([[345.572,-4650.112],[355,-4645],[368,-4630],[377,-4613]],4.2,.187)
  line(disc.path([[0,-69],[0,-87.26],[7.733,-99.521]]),12.194,.178)
  line(toDome,6.48,.17)
  line([[174.883,-4622.647],[172.12,-4602.612],[172.024,-4586.712],[175.146,-4562.164],[187.394,-4539.26],[197.46,-4527.2],[214.014,-4506.923]],4.23,.192)
  line([[92.283,-4678.622],[103.215,-4662.318],[114.363,-4642.611],[119.108,-4622.758],[132.162,-4614.666],[148.395,-4611.631],[163.262,-4617.182]],3.316,.211)
  line([[192.831,-4617.52],[183.829,-4637.031],[179.615,-4656.47],[187.257,-4687.719]],2.764,.194)
  line([[203.681,-4685.671],[224,-4675],[259,-4677],[294,-4674],[321,-4667],[340.117,-4648.277]],3.148,.191)
  drape(t,ground,circle(orrery.x,orrery.z,23.798,23.798,56),sand,.124,[circle(orrery.x,orrery.z,16.22,16.22,56)])
  for(let j=0;j<48;j++){
    const a=TAU*(j+.5)/48
    if(Math.cos(a)>.977||Math.cos(a)<-.982||Math.abs(a-1.973)<.075)continue
    const [x,z]=disc.at(75.673*Math.sin(a),75.673*Math.cos(a)),y=ground.at(x,z)
    if(!scienceGrounds(x,z))continue
    t.cylinder(x,y-.141,z,.106,1.181,6,graphite)
    t.cylinder(x,y+.821,z,.128,.138,6,linen)
    if(Math.abs(a-2.061)<.201||a>3.38&&a<4.919)continue
    const p=disc.at(79.389*Math.sin(a),79.389*Math.cos(a))
    if(!scienceGrounds(...p))continue
    const h=5.31+5.988*random(j+73)
    if(j<3||j>44)palm(t,p[0],levels(p),p[1],h)
    else t.tree(p[0],levels(p),p[1],h,j%5===0?0:1)
    if(j%3===0){
      const b=new Fabric()
      for(const x of [-1.03,1.03])b.box(x,-.32,0,.262,.874,.719,base)
      for(let k=0;k<6;k++)b.box(0,.471,k*.119-.304,2.76,.108,.101,bench)
      for(let k=0;k<3;k++)b.box(0,.638+k*.149,.327,2.719,.122,.1,bench)
      const [u,v]=disc.at(76.241*Math.sin(a+.025),76.241*Math.cos(a+.025))
      f.copy(b,u,ground.at(u,v),v,disc.a-a)
    }
  }
  // Beds separate the circular walk from the shade trees and leave
  // sight lines through the two entrances and to the silver dome.
  for(const [from,to] of [[.27,.737],[.893,1.422],[1.58,1.859],[2.243,2.856],[3.257,3.481],[4.872,5.449],[5.643,6.013]]){
    band(75.337,78.287,from,to,16,[4,0x714123,1,0],.124)
    const ring=orbitWalk(75.544,from,to,11)
    for(let i=1;i<ring.length;i++){
      const [x,z]=ring[i-1],[u,v]=ring[i]
      hedge(f,[x,ground.at(x,z)+.129,z],[u,ground.at(u,v)+.129,v],.637,.587,i*97+from)
      if(i%2===1){
        const a=(from+(to-from)*(i-.42)/11)
        const [x,z]=disc.at(76.991*Math.sin(a),76.991*Math.cos(a))
        rosette(f,x,ground.at(x,z)+.091,z,.871,.997,12)
      }
    }
  }
  for(const [x,z] of [[158,-4648],[154,-4658],[142,-4664],[132,-4662],[124,-4666],[115,-4659],[117,-4648],[122,-4613],
    [139,-4614],[168,-4632],[162,-4601],[166,-4579],[178,-4550],[198,-4558],[207,-4509],[221,-4514],[202,-4681],
    [201,-4667],[217,-4671],[230,-4681],[248,-4686],[266,-4685],[281,-4682],[297,-4684],[312,-4676],[324,-4674],
    [358,-4637],[353,-4629],[352,-4613],[357,-4602],[363,-4591],[354,-4578],[348,-4563],[333,-4541]]){
    if(Math.hypot(x-disc.x,z-disc.z)<79||Math.hypot(x-orrery.x,z-orrery.z)<23.76)continue
    t.tree(x,ground.at(x,z),z,7.45+7.98*random(x*391),x%3)
  }
}
