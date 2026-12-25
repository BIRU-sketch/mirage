import {Fabric,paint,iron,brass,metal,silver,stone,light,screen,timber,rectangle,type Surface} from './fabric.ts'
import {walnut,decor} from './furnishings.ts'
import {dark,soft,deskKit} from './offices.ts'
import {table,chair} from './joinery.ts'
import {jebena} from './buna.ts'
import {crystal} from './exhibition.ts'

const clay=paint(0x84331b),chalk=paint(0xf6efda),red=paint(0x9a3625),brown=paint(0x2d1410)
const packet=[red,paint(0xba572a),paint(0x86301b),paint(0x47352c)]
const leather=paint(0x703628),cedar=timber(0xa47b54)
const chrome=metal(0xd2d0c6,.72),stoneTop=decor(13,1.12)
export function cup(m:Fabric,x:number,y:number,z:number){
  m.cylinder(x,y,z,.067,.009,9,chalk)
  m.lathe(x,z,[[.023,y+.008],[.041,y+.058],[.04,y+.067],[.035,y+.067],[.035,y+.058]],9,chalk)
  m.cylinder(x,y+.055,z,.037,.005,9,brown)
  m.cylinder(x,y+.043,z,.038,.006,9,clay)
}
export function cafePair(m:Fabric,x:number,y:number,z:number,a=0,service=1,shade:Surface=leather){
  const start=m.data.length
  table(m,0,0,0,0,.942,.811,.768,cedar)
  for(const s of [-1,1]){
    chair(m,s*.713,0,-.019*s,Math.PI*s*.5+.093*s,shade)
    if(service>0)cup(m,s*.284,.77,s*.115)
  }
  if(service>1)jebena(m,0,.769,-.124)
  else if(service===1){
    m.cylinder(0,.768,-.237,.045,.14,7,chrome)
    m.cylinder(0,.907,-.237,.051,.022,7,chalk)
  }
  m.place(x,y,z,a,1,start)
}
function dispenser(m:Fabric,x:number,y:number,z:number){
  const start=m.data.length
  m.box(0,0,0,.812,.059,.475,chrome)
  m.box(0,.04,-.151,.773,.452,.171,chrome)
  m.box(0,.331,0,.827,.166,.528,iron,0,true)
  m.box(0,.472,0,.846,.059,.546,silver)
  for(const s of [-1,1]){
    m.box(s*.399,0,0,.041,.49,.468,red)
    m.cylinder(s*.177,.266,.141,.051,.069,9,chrome)
    m.rod([s*.177,.289,.142],[s*.225,.28,.37],.037,dark,6)
    m.box(s*.174,.39,.264,.197,.044,.012,light(0x95cace,1.37,.56))
    cup(m,s*.177,.057,.149)
    for(let j=0;j<3;j++)m.cylinder(s*(.087+j*.101),.531,-.108,.046,.068,8,chalk)
  }
  m.place(x,y,z,0,1,start)
}
function bags(m:Fabric,x:number,y:number,z:number,n:number,brand:number){
  const w=n*.196+.112
  m.box(x,y,z,w,.047,.386,walnut,0,true)
  m.box(x,y-.017,z+.128,w-.061,.021,.041,soft,0,true)
  for(let j=0;j<n;j++){
    const a=x+(j-(n-1)*.5)*.196
    const b=packet[(j*7+Math.floor(j/4)*2)%4]
    const h=y+.299+(j%3)*.012
    const bottom=rectangle(a,z,.163,.126,0)
    m.walls(bottom,y+.047,h-y-.047,b)
    m.link(bottom,h,rectangle(a,z,.147,.021,0),h+.044,b)
    m.box(a,h+.041,z,.156,.023,.036,brass)
    m.box(a,y+.117,z+.064,.114,.103,.005,chalk)
    m.sign(a,y+.152,z+.068,.116,.031,screen(brand,.25))
  }
}
/** Restored waiting-room counter. Back face sits against a wall. */
export function coffeeBar(m:Fabric,x:number,y:number,z:number,a=0,brand=154){
  const start=m.data.length
  m.box(0,0,.327,7.077,.902,.663,walnut)
  m.box(0,.889,.342,7.21,.091,.722,stoneTop)
  for(const side of [-1,1]){
    const u=side*2.078
    bags(m,u,1.511,.172,13,brand)
    bags(m,u,2.007,.172,13,brand)
    m.box(u,0,2.014,2.497,.963,.879,walnut)
    for(let i=-1;i<=1;i++){
      m.box(u+i*.797,.105,2.457,.741,.804,.063,timber(0x663b29,true),0,true)
      m.box(u+i*.797,.167,2.497,.659,.688,.028,walnut)
    }
    m.box(u,.946,2.023,2.573,.116,.914,stoneTop,0,true)
    m.box(u,.046,2.459,2.446,.056,.051,brass)
    m.box(u,.927,2.467,2.461,.031,.027,soft,0,true)
    dispenser(m,side*1.273,.98,.307)
    for(let j=0;j<4;j++)m.cylinder(side*(2.05+j*.207),.979,.457,.072,.286,7,j===3?chrome:chalk)
    m.box(side*3.253,1.037,2.021,.031,.019,.757,brass)
  }
  deskKit(m,-2.373,1.063,2.022,Math.PI,1)
  deskKit(m,1.824,1.063,2.022,Math.PI,5)
  jebena(m,-1.321,1.062,2.104)
  for(let j=0;j<3;j++)cup(m,-1.017-.165*j,1.064,2.327)
  bags(m,2.731,1.064,2.12,4,brand)
  m.box(0,0,2.032,1.729,.396,.861,dark)
  const pastry=paint(0xb2682f),glaze=paint(0xe8b05d)
  for(let i=0;i<3;i++){
    const h=.392+i*.261
    m.box(0,h,2.023,1.739,.037,.861,chrome,0,true)
    m.box(0,h-.024,2.397,1.659,.026,.027,soft,0,true)
    for(let j=-3;j<=3;j++){
      m.cylinder(.202*j,h+.037,2.269,.083,.071,8,i===1?pastry:glaze,i===0?pastry:glaze)
    }
  }
  m.box(0,1.184,2.021,1.746,.071,.881,dark,0,true)
  m.walls(rectangle(0,2.021,1.708,.858,0),.423,.79,crystal)
  for(const side of [-1,1])m.box(side*.839,.412,2.451,.044,.781,.041,chrome)
  m.box(0,1.577,.058,1.418,.769,.106,stone(0x41332b))
  m.sign(0,1.801,.116,1.374,.352,screen(brand,.269))
  m.place(x,y,z,a,1,start)
}
