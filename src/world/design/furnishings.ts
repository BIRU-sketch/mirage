import {Fabric,stone,paint,brass,ivory,iron,light,metal,timber,rounded,type Surface,type XZ} from './fabric.ts'
import {chair,table,notebooks} from './joinery.ts'
import {planter,rosette} from './planting.ts'
import {jebena} from './buna.ts'

/** The room draw reuses the lawn texture unit for a 4x4 sheet of
 * furnishings. A zero repeat denotes one full picture or textile panel. */
export const decor=(slot:number,repeat=0,color=0xffffff):Surface=>[5,color,16+slot,repeat]
/** Upper four rows are surfaces, lower four hold original framed art. */
export const exhibit=(number:number)=>decor(16+number)
export const parquet=decor(4,1.37,0xb5ada7),walnut=decor(6,1.13),plaster=decor(7,1.91)
const velvet=decor(2,.63),hide=decor(3,.74),white=paint(0xfaf0df),coffee=paint(0x26150c)
const glowing=light(0xffe1ad,1.86,.66),ash=timber(0x81553e,true)
const tau=2*Math.PI

export function rug(m:Fabric,x:number,y:number,z:number,w:number,d:number,slot=0){
  const a=x-w/2,b=x+w/2,u=z-d/2,v=z+d/2
  m.quad([a,y,v],[b,y,v],[b,y,u],[a,y,u],decor(slot),-1,1,1,0)
}

/** A stepped rounded section, with per-face UVs to preserve the scale of
 * the weave across upholstery and the piping around its edge. */
export function cushion(m:Fabric,x:number,y:number,z:number,w:number,h:number,d:number,mat:Surface,r=.055){
  r=Math.min(r,h*.42,d*.36,w*.36)
  const edge=(t:number)=>rounded(x,z,w-t*r,d-t*r,r,2)
  const top=edge(.9),side=edge(0)
  m.link(top,y,side,y+r,mat)
  if(h>r*2)m.link(side,y+r,side,y+h-r,mat)
  m.link(side,y+h-r,top,y+h,mat)
  m.cap(top,y+h,mat)
}
export function settee(m:Fabric,x:number,y:number,z:number,w:number,a:number,colour=velvet){
  const start=m.data.length
  const n=Math.max(1,Math.round((w-.21)/.681))
  for(const i of [-1,1])for(const j of [-1,1])m.box(i*(w/2-.122),0,.302*j,.079,.167,.093,ash)
  m.box(0,.117,0,w-.096,.137,.696,walnut)
  cushion(m,0,.162,0,w-.034,.145,.82,colour)
  const span=(w-.333)/n
  for(let j=0;j<n;j++){
    const u=(j-(n-1)*.5)*span
    cushion(m,u,.297,.05,span-.012,.179,.702,colour)
    cushion(m,u,.315,-.325,span-.013,.613,.211,colour,.084)
  }
  for(const i of [-1,1]){
    const u=i*(w/2-.086)
    cushion(m,u,.216,0,.171,.444,.845,colour)
    if(n>1){
      const a=m.data.length
      cushion(m,0,.459,0,.37,.36,.138,hide)
      m.sign(0,.477,.072,.344,.326,decor(1))
      m.place(u-i*.264,0,-.051,.397*i,1,a)
    }
  }
  m.place(x,y,z,a,1,start)
}
export function coffeeTable(m:Fabric,x:number,y:number,z:number,a:number){
  const start=m.data.length
  table(m,0,.008,0,0,1.14,.584,.386,walnut)
  m.box(0,.417,.004,.75,.031,.384,brass)
  m.box(0,.394,0,.762,.036,.396,ash)
  jebena(m,.197,.448,-.01)
  for(const x of [-.237,-.078])for(const z of [-.074,.074]){
    m.cylinder(x,.449,z,.066,.009,9,white)
    m.lathe(x,z,[[.023,.456],[.036,.484],[.039,.517],[.034,.517],[.031,.501]],9,white)
    m.cylinder(x,.5,z,.032,.004,8,coffee)
    m.cylinder(x,.497,z,.038,.006,9,brass)
  }
  m.place(x,y,z,a,1,start)
}

export function picture(m:Fabric,x:number,y:number,z:number,w:number,h:number,a=0,slot=11){
  const k=m.data.length
  m.box(0,0,0,w,.001+h,.043,walnut)
  m.box(0,.033,.024,w-.066,h-.066,.008,brass)
  m.sign(0,.052,.03,w-.104,h-.104,decor(slot))
  m.place(x,y,z,a,1,k)
}
export function curtains(m:Fabric,x:number,y:number,z:number,w:number,h:number,a=0){
  const start=m.data.length
  m.rod([-w*.56,h+.029,.113],[w*.56,h+.029,.113],.04,brass,7)
  m.sign(0,.095,.057,w*.901,h-.11,decor(9))
  for(const s of [-1,1]){
    const mid=s*w*.406
    m.box(mid,0,.111,w*.272,h,.078,decor(8,1.12))
    for(let j=0;j<5;j++){
      const u=mid+(j-2)*.052*w
      const l=.027*w
      m.quad([u+l,0,.153],[u+l,h,.153],[u,h,.196],[u,0,.196],decor(8),-.142,-1,.185,.997)
      m.quad([u,0,.196],[u,h,.196],[u-l,h,.153],[u-l,0,.153],decor(8),-.157,-1,.357,.997)
      m.cylinder(u,h-.023,.128,.028,.063,6,brass)
    }
  }
  m.place(x,y,z,a,1,start)
}
export function pendant(m:Fabric,x:number,y:number,z:number,drop=.43,r=.284){
  drop=Math.max(.133,drop)
  m.cylinder(x,y-.062,z,.112,.061,9,brass)
  m.cylinder(x,y-drop+.061,z,.013,drop-.112,6,iron)
  m.lathe(x,z,[[r,y-drop-.024],[r,y-drop+.029],[r*.77,y-drop+.18],[r*.19,y-drop+.246],[.026,y-drop+.277]],14,decor(12,.54))
  m.cylinder(x,y-drop-.039,z,r*.87,.032,12,glowing)
  m.cap(rounded(x,z,r*1.31,r*1.31,r*.631,2),y-drop-.04,glowing,true)
}
export function parlourPlant(m:Fabric,x:number,y:number,z:number,r=.207){
  planter(m,x,y,z,r,stone(0xb85837))
  rosette(m,x,y+r,z,r*1.82,r*3.57,13,.4)
}
export function china(m:Fabric,x:number,y:number,z:number,w:number,h:number,a:number){
  const k=m.data.length
  m.box(0,.037,0,w,h-.037,.382,walnut)
  m.box(0,.053,.19,w*.974,.571,.066,ash)
  for(const s of [-1,1]){
    m.sign(s*w*.237,.078,.225,w*.447,.51,decor(15))
    m.box(s*.058,.506,.231,.026,.081,.029,brass)
  }
  m.box(0,h-.081,0,w+.058,.097,.45,walnut)
  m.sign(0,.663,.193,w-.126,h-.773,decor(10))
  m.box(0,.636,.21,.031,h-.698,.032,walnut)
  m.place(x,y,z,a,1,k)
}
export function kitchenette(m:Fabric,x:number,y:number,z:number,w:number,a=0){
  const k=m.data.length
  m.box(0,.051,0,w,.785,.577,walnut)
  m.box(0,.836,0,w+.037,.062,.617,decor(13,.64))
  const n=Math.max(2,Math.round(w/.5))
  for(let i=0;i<n;i++){
    const u=w*((i+.5)/n-.5)
    for(const top of [false,true]){
      const h=top?1.429:.097
      m.box(u,h,top?.061:.292,w/n-.014,top?.624:.71,.046,top?ivory:walnut)
      m.box(u,h+(top?.084:.621),top?.094:.331,.149,.019,.039,iron)
    }
  }
  m.box(0,1.415,-.114,w,.666,.331,stone(0xcdc1ae),0,true)
  m.box(w*.195,.899,.021,.433,.016,.363,metal(0xa2a4a5,.73))
  m.box(w*.195,.916,.021,.377,.008,.323,metal(0x494944))
  m.rod([w*.195,.891,-.21],[w*.195,1.184,-.21],.046,iron)
  m.rod([w*.195,1.181,-.21],[w*.195,1.157,-.017],.041,iron)
  for(const s of [-1,1])m.cylinder(-w*.224+s*w*.081,.897,.006,.105,.019,11,iron)
  m.box(0,1.401,-.012,w-.063,.016,.056,glowing,0,true)
  m.place(x,y,z,a,1,k)
}
export function bed(m:Fabric,x:number,y:number,z:number,w:number,a:number){
  const start=m.data.length
  m.box(0,.082,0,w,.221,1.939,walnut)
  m.box(0,0,-.944,w+.075,1.02,.102,walnut)
  m.sign(0,.525,-.891,w-.05,.409,decor(1))
  cushion(m,0,.3,0,w,.214,1.801,white,.088)
  cushion(m,0,.429,.294,w+.066,.149,1.338,paint(0xf5dbc0))
  rug(m,0,.581,.516,w,.498,1)
  for(const p of [-1,1])cushion(m,.248*p*w,.507,-.613,w*.489,.161,.348,white)
  m.place(x,y,z,a,1,start)
}
export function writingDesk(m:Fabric,x:number,y:number,z:number,w:number,a:number){
  const start=m.data.length
  table(m,0,0,0,0,w,.578,.771,walnut)
  chair(m,0,0,.617,Math.PI)
  notebooks(m,w*.246,.774,0,9)
  m.place(x,y,z,a,1,start)
}
export function mesob(m:Fabric,x:number,y:number,z:number){
  const base=m.data.length
  const shape:XZ[]=[[.271,.013],[.251,.079],[.138,.317],[.143,.404],[.366,.603],[.368,.658],[.343,.671],[.251,.806],[.041,.994],[.019,1.071]]
  m.lathe(0,0,shape,14,decor(12,.44))
  for(const [r,h] of [shape[1],shape[3],shape[4],shape[5],shape[7]])m.cylinder(0,h,0,r+.011,.023,14,paint(0x97372a))
  m.place(x,y,z,tau*.09,1,base)
}
