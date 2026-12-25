import {Fabric,screen,metal,grass,tile,paint,slate,iron,silver,stone,pearl,type Surface,type Vec} from './fabric.ts'
import {chassis,stripe,detail} from './vehicles.ts'
const timber=paint(0x875432,4),honey=paint(0xbc8b59),cedar=paint(0x5e4228)
const canvas=paint(0xf1e2c9),dark=paint(0x332c24)
const counter=metal(0xb9bcc0)
function crate(m:Fabric,x:number,y:number,z:number,s:Surface){
  m.box(x,y,z,.66,.27,.581,honey)
  for(const a of [-1,1])m.box(x+a*.331,y+.181,z,.039,.132,.596,cedar)
  for(let j=0;j<2;j++)m.box(x,y+.036+j*.131,z+.291,.664,.023,.025,cedar)
  m.dome(x,y+.246,z,.308,.21,s,8,2,false,.848)
}
function brolly(m:Fabric,x:number,z:number,s:Surface){
  m.cylinder(x,0,z,.042,2.64,5,iron)
  const n=12
  for(let i=0;i<n;i++){
    const point=(j:number,h:number,r:number):Vec=>[x+Math.cos(Math.PI*j/6)*r,h,z+Math.sin(Math.PI*j/6)*r]
    const a=point(i,2.416,1.556),b=point(i+1,2.416,1.556),c:Vec=[x,2.962,z]
    const paint=i%3?s:canvas
    m.triangle(a,c,b,paint);m.triangle(b,c,a,paint)
    m.quad(point(i,2.27,1.555),a,b,point(i+1,2.27,1.555),paint)
    m.rod([x,2.54,z],a,.039,silver)
  }
  m.cylinder(x,2.948,z,.091,.09,6,silver)
}
function table(m:Fabric,x:number,z:number,w:number,d:number,h:number,s:Surface){
  for(const a of [-1,1])for(const b of [-1,1])m.box(x+a*w*.425,-.16,z+b*d*.415,.088,h+.17,.088,cedar)
  m.box(x,h-.066,z,w,.081,d,s,0,true)
}

export function stall(type:number){
  const m=new Fabric()
  if(type===0||type===1){
    brolly(m,-1.14,-.54,chassis)
    table(m,0,0,2.88,1.14,.78,timber)
    m.box(0,.239,.562,2.903,.53,.066,stripe)
    m.sign(0,.34,.61,1.54,.41,screen(type===0?18:30,.1))
    const veg=[0x8ca337,0xce4525,0xfb9423,0x92a129,0x68374c,0xdac356,0x4d8028,0xb9251c]
    const spice=[0x9c2b17,0x733323,0xe38812,0xddb462,0xdc4a25,0xb36928,0xcc8211,0x842212]
    for(let j=0;j<8;j++){
      const x=(j%4-1.5)*.703,z=j<4?.294:-.31
      const s=paint((type===0?veg:spice)[j])
      if(type===0)crate(m,x,.778,z,s)
      else{
        m.cylinder(x,.78,z,.299,.212,9,honey)
        m.lathe(x,z,[[.291,.994],[.231,1.08],[.06,1.23]],10,s)
      }
    }
    crate(m,-1.685,.02,-.14,grass(0x468330))
    crate(m,-1.679,.338,-.146,paint(0xee8c32))
    m.dome(1.05,.05,-1.62,.28,.26,stripe,8,2)
  }else if(type===2){
    brolly(m,0,-.62,chassis)
    table(m,0,0,1.84,.766,.7,honey)
    m.box(0,.2,.373,1.89,.49,.03,canvas)
    m.sign(0,.23,.405,1.48,.41,screen(16,.3))
    // A jebena, handle and spout, roasting pan, cups and low stools.
    m.lathe(-.58,0,[[.065,.714],[.156,.782],[.185,.867],[.163,.961],[.046,1.05],[.045,1.203],[.059,1.23]],9,dark)
    m.rod([-.538,.855,0],[-.33,1.096,0],.069,dark,6,.028)
    m.rod([-.64,.84,0],[-.829,.89,0],.064,dark)
    m.rod([-.829,.89,0],[-.683,1.041,0],.064,dark)
    m.rod([-.683,1.041,0],[-.578,1.09,0],.064,dark)
    m.box(.327,.707,0,.93,.048,.53,dark)
    for(let j=0;j<8;j++){
      const a=.036+j%4*.193,b=j<4?-.118:.112
      m.cylinder(a,.731,b,.055,.103,7,canvas,cedar)
    }
    m.cylinder(1.068,.012,.04,.209,.388,8,iron)
    m.cylinder(1.068,.406,.04,.244,.066,8,iron,cedar)
    for(const x of [-1.31,1.53]){
      table(m,x,.86,.38,.369,.446,chassis)
      table(m,x+.09,-.824,.41,.36,.36,cedar)
    }
  }else if(type===3){
    for(const x of [-1.9,1.9])for(const z of [-.96,.96])m.rod([x,-.098,z],[x,2.64,z],.08,iron)
    m.box(0,2.62,0,4,.086,2.3,chassis,0,true)
    m.box(0,2.27,1,4,.39,.07,stripe)
    for(let j=0;j<7;j++){
      const x=j*.524-1.563
      const fabric=[canvas,chassis,stripe,detail,paint(0x95a7c6),paint(0xb85844),canvas][j]
      m.box(x,1.21,-.48,.434,1.34,.106,fabric)
      m.box(x,1.36,-.419,.441,.046,.044,cedar)
      m.box(x,1.43,-.419,.441,.026,.044,honey)
    }
    table(m,0,.43,3.52,.88,.84,timber)
    for(let i=0;i<5;i++){
      const x=-1.29+.616*i
      for(let j=0;j<3;j++)m.box(x,.84+j*.086,.43,.595,.081,.596,[chassis,canvas,stripe][(i+j)%3])
    }
    m.sign(0,2.29,1.041,1.56,.36,screen(31))
  }else{
    m.box(0,.24,0,2.67,1.24,1.36,chassis)
    m.box(0,1.44,0,2.91,.07,1.56,counter)
    for(const x of [-1.22,1.22]){
      m.box(x,.22,0,.13,2.31,.12,iron)
      m.rod([x,.2,.67],[x,.2,.816],.507,dark,8,.507,true)
    }
    m.box(0,2.43,0,2.922,.22,1.66,stripe,0,true)
    m.sign(0,.52,.692,2.33,.597,screen(17))
    for(let i=-3;i<=3;i++)m.dome(i*.37,1.52,-.11,.168,.149,paint(0xbd7938),7,2)
  }
  return m
}
export function bench(){
  const m=new Fabric()
  for(const x of [-.81,.81])m.box(x,-.15,0,.186,.622,.495,iron)
  for(let i=0;i<4;i++)m.box(0,.428,i*.126-.189,1.998,.066,.112,timber)
  for(let i=0;i<3;i++)m.box(0,.696+.102*i,-.255,1.998,.096,.094,timber)
  for(const x of [-.894,.894])m.box(x,.4,-.264,.094,.53,.085,iron)
  return m
}
export function shelter(){
  const m=new Fabric()
  for(const x of [-2.26,2.26])m.box(x,-.2,-.73,.116,2.91,.161,silver)
  m.box(0,2.62,0,4.93,.224,1.93,iron,0,true)
  m.box(0,2.58,.965,4.821,.056,.065,pearl)
  m.box(0,2.23,.724,4.51,.381,.072,chassis)
  m.sign(0,2.207,.775,1.77,.372,screen(40))
  m.copy(bench(),-.82,0,-.118)
  m.box(1.76,.02,-.56,.88,2.31,.198,slate)
  m.sign(1.76,1.82,-.44,.765,.206,screen(7))
  for(let i=0;i<6;i++)m.box(1.76,.74+i*.141,-.46,.647,.057,.051,i%3?chassis:canvas)
  return m
}

// Personal belongings and a sheltered place to rest beside a coffee stall.
// There is no gameplay label, collectible, or interaction attached to it.
export function restingPlace(){
  const m=new Fabric()
  m.box(-.21,.027,-.681,1.95,.094,.77,paint(0x796453))
  m.rod([-1.01,.231,-.34],[-1.01,.231,-1.016],.317,chassis,8,.317,true)
  m.box(-.56,.081,-.75,.424,.165,.577,stripe)
  m.box(1.11,.021,.012,.45,.47,.427,paint(0x51453b))
  m.box(1.071,.465,.078,.429,.074,.32,paint(0x8f4e34))
  m.box(1.072,.541,.076,.374,.054,.29,paint(0xe6d1ad))
  m.cylinder(.716,.019,.432,.059,.227,7,silver)
  m.cylinder(.716,.248,.432,.039,.084,7,metal(0x477791))
  return m
}


// Beyond a block only the counter, goods, canopy and roof colour survive at
// screen scale. Keep the footprint of the close mesh exactly.
export function farStall(type:number){
  const m=new Fabric()
  if(type<3){
    m.box(0,.12,0,type===2?1.9:2.91,.77,1.1,stripe)
    const x=type===2?0:-1.14
    m.box(x,.41,-.54,.085,2.29,.085,iron)
    m.lathe(x,-.54,[[1.54,2.28],[1.54,2.44],[.024,2.96]],8,chassis)
    if(type<2)for(let i=0;i<4;i++)m.box((i-1.5)*.7,.89,.05,.678,.29,.76,[honey,chassis,stripe,detail][i])
  }else{
    m.box(0,.11,0,3,.96,1.46,chassis)
    m.box(0,1.02,-.58,3,1.57,.17,detail)
    m.box(0,2.52,0,type===3?4:3,.14,1.91,stripe,0,true)
  }
  return m
}
