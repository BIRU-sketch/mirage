import {Fabric,metal,stone,timber,paint,light,screen,rectangle,rounded,circle,brass,type Surface} from './fabric.ts'
import {floorFinish,counter,officeRow,dark,spot,hangingSign,levelNumber} from './offices.ts'
import {slab} from './circulation.ts'
import {decor,parlourPlant,settee,cushion,coffeeTable} from './furnishings.ts'
import {canvas,crystal} from './exhibition.ts'
import {bookcase,chair,table,notebooks} from './joinery.ts'
import {rosette} from './planting.ts'
import {skin} from './glazing.ts'
import type {Venue} from '../venues.ts'

const alabaster=stone(0xeeeae4),slate=decor(14,2.341,0x312f34),sand=decor(13,1.9,0xe1d9cb)
const walnut=timber(0x794733,true),shade=timber(0x452c25,true),desk=timber(0x665047)
const ink=metal(0x1e1d1e,.227),lamp=light(0xfff5e3,1.39,.941)
const opal=light(0xfffdf4,2.217,1.882),silk=paint(0xf3ecda),charcoal=paint(0x47444a)
const bronze=metal(0xceae79,.648)

/** A square recess rotated inside a field of black baffles. The small
 * lamps trace a travelling wave. Each drop is suspended independently. */
function cloud(m:Fabric,h:number){
  const z=3.608,b=h-.538
  const inner=rectangle(0,z,8.631,8.631,Math.PI*.25)
  const rim=rectangle(0,z,13.375,13.375,0)
  slab(m,rim,[inner],b,ink,true)
  m.walls(rim,b,.544,ink)
  m.walls([...inner].reverse(),b,.551,alabaster)
  m.edging(inner,b-.097,.111,.076,dark)
  for(const s of [-1,1]){
    for(let j=0;j<=53;j++){
      const x=-6.508+.246*j,end=6.192-Math.abs(x),d=6.625-Math.max(0,end)
      m.box(x,b-.231,z+s*(6.631-d/2),.078,.24,d,ink,0,true)
      m.box(x,b-.238,z+s*(6.631-d/2),.035,.009,d,metal(0x63636a,.58),0,true)
    }
  }
  for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
    const u=i*.481,v=j*.481,x=(u+v)*.7071,w=z+(v-u)*.7071
    const y=4.572+.463*Math.cos(u*.941)+.272*Math.sin(v*1.122)
    m.rod([x,y+.075,w],[x,h,w],.014,ink,3)
    m.cylinder(x,y+.053,w,.046,.099,6,bronze)
    m.dome(x,y,w,.083,.107,opal,6,2,true)
  }
}

function foyer(m:Fabric,h:number){
  cloud(m,h)
  // The long passage is kept clear on each side for the theatre.
  for(const s of [-1,1]){
    for(const z of [-10.379,-3.216,10.421]){
      const x=(z< -9?10.773:8.146)*s
      m.prism(rounded(x,z,1.007,1.007,.087),.018,h-.011,slate)
      m.box(x,.018,z,1.059,.113,1.059,ink)
      m.box(x,h-.137,z,1.087,.097,1.081,dark)
    }
    for(let j=-2;j<=2;j++){
      const x=s*22.328,z=j*4.091
      spot(m,x,h,z,.139)
      spot(m,s*12.847,h,z,.118)
    }
    m.box(15.815*s,h-.057,10.426,13.97,.059,.114,lamp,0,true)
    for(const z of [-12.611,8.224]){
      const x=z<0?s*15.61:s*17.618
      const a=z<0?0:s*Math.PI*.5
      const first=m.data.length
      m.prism(rounded(0,0,5.947,4.427,.843),.019,.011,decor(5,.434,0x998c80))
      settee(m,0,.033,-1.297,3.101,0,silk)
      coffeeTable(m,0,.031,0,0)
      for(const d of [-1,1])settee(m,d*1.227,.032,1.273,1.145,Math.PI+d*.264,charcoal)
      parlourPlant(m,2.219,.033,-1.096,.352)
      m.place(x,0,z,a,1,first)
    }
    for(const [z,slot] of [[11.772,s<0?268:269],[-8.763,271]]){
      hangingSign(m,s*22.781,3.559,z,h,3.504,slot,s*Math.PI*.5)
    }
    hangingSign(m,8.047*s,3.308,-15.481,h,3.602,267)
    // Spandrels and inset panes beyond the waiting area. The adjacent
    // wings meet this wall at an oblique angle behind the shared threshold.
    m.box(16.411*s,.015,-15.765,14.497,1.061,.363,sand)
    m.box(16.411*s,4.166,-15.731,14.497,h-4.167,.392,sand)
    m.box(16.411*s,1.061,-15.702,14.497,.087,.458,dark)
    m.box(16.411*s,4.157,-15.479,14.491,.029,.076,lamp,0,true)
    for(let n=0;n<7;n++){
      const u=(9.492+2.327*n)*s
      m.box(u,.923,-15.711,.153,3.325,.313,ink)
      if(n%3===1)m.box(u,1.01,-15.614,1.677,3.232,.313,walnut)
    }
    m.box(16.173*s,6.561,-15.538,14.328,.63,.112,ink)
    m.box(23.524*s,3.624,.057,.362,h-3.619,30.81,sand)
    m.box(23.282*s,6.561,.059,.139,.63,30.853,ink)
    m.box(23.587*s,.021,-12.603,.323,3.657,4.676,walnut)
    m.box(23.538*s,.023,8.727,.421,3.688,2.993,walnut)
    for(let i=0;i<3;i++){
      const x=s*(12.819+i*4.27)
      m.box(x,0,15.937,.132,h,.319,dark)
    }
    m.box(s*23.616,0,1.288,.41,h,14.079,walnut)
    for(let j=0;j<4;j++)canvas(m,s*23.39,1.203,-4.14+j*3.434,2.391,2.817,4*j+(s>0?3:2),s*Math.PI*.5)
    // Public information pods face the east-west passage.
    counter(m,19.982*s,.021,1.395,5.84,s*Math.PI*.5,sand,ink)
    parlourPlant(m,19.98*s,.019,4.722,.348)
  }
  m.box(0,.017,-7.736,10.244,h,.557,slate)
  m.box(0,.147,-7.392,9.096,h-.223,.148,walnut)
  for(let i=-31;i<=31;i++)m.box(i*.139,.117,-7.268,.061,h-.155,.103,shade)
  m.box(0,1.961,-7.098,6.491,1.761,.271,ink,0,true)
  m.sign(0,2.024,-6.959,6.361,1.59,screen(265,1.163))
  counter(m,0,.023,-4.206,9.339,0,slate,sand)
  for(const s of [-1,1]){
    m.box(4.69*s,.113,-4.209,.176,1.038,1.09,bronze)
    parlourPlant(m,5.48*s,.024,-4.698,.431)
    for(const k of [0,1])m.box(s*(5.47+k*.284),.025,4.131,.016,.01,16.377,bronze)
  }
  for(let j=-3;j<=3;j++)spot(m,j*2.479,h,-5.987,.122)
  m.box(0,.026,-15.806,11.928,h-.024,.302,sand)
  m.box(0,1.017,-15.579,8.87,2.344,.204,dark)
  m.sign(0,1.096,-15.468,8.736,2.184,screen(267,1.094))
}

/** High cream backs, pressed arms and a five-spoke base. */
function delegate(m:Fabric,x:number,z:number,a:number){
  const k=m.data.length
  for(let j=0;j<5;j++){
    const ang=j*2*Math.PI/5,u=.324*Math.sin(ang),v=.324*Math.cos(ang)
    m.rod([0,.187,0],[u,.11,v],.037,dark)
    m.box(u,.035,v,.052,.078,.074,dark,ang)
  }
  m.cylinder(0,.126,0,.052,.299,7,dark)
  cushion(m,0,.407,0,.57,.116,.513,silk)
  const bottom=rounded(0,-.236,.565,.133,.048,1),top=rounded(0,-.32,.467,.144,.052,1)
  m.link(bottom,.457,top,1.275,silk)
  m.cap(top,1.275,silk)
  for(const s of [-1,1])cushion(m,.294*s,.498,-.017,.067,.213,.408,silk)
  // Thin client, flexible microphone, and blotter on the tabletop.
  m.box(0,.822,.613,.529,.014,.334,ink)
  m.box(0,.836,.719,.389,.248,.037,dark,0,true)
  m.box(0,.85,.696,.363,.212,.011,paint(0x35525d))
  m.rod([.293,.833,.722],[.233,1.137,.528],.016,dark)
  m.rod([.236,1.129,.532],[.222,1.158,.512],.039,ink)
  m.place(x,0,z,a,1,k)
}

function council(m:Fabric,h:number){
  const z=-5.121
  // Preserve circulation behind the paneling and at both ends.
  for(const s of [-1,1]){
    m.box(s*11.441,0,z,.29,h,16.947,shade)
    for(let j=-58;j<=58;j++)m.box(s*11.239,0,z+j*.144,.124,h,.088,walnut)
    for(let j=-2;j<=2;j++){
      const w=z+j*2.759
      m.box(s*11.121,.253,w,.148,2.913,1.537,ink)
      m.box(s*11.048,.422,w,.076,2.525,1.322,crystal)
      m.box(s*10.913,2.936,w,.328,.053,1.289,lamp,0,true)
      canvas(m,s*10.987,1.238,w,.931,1.032,j+3+(s>0?7:0),s*Math.PI*.5,brass,false)
      spot(m,s*10.362,h,w)
    }
    m.box(s*5.482,.03,z-7.951,7.582,h,.179,walnut)
    m.box(s*6.812,.021,z+7.579,9.397,h,.083,crystal)
    m.box(s*6.812,h-.26,z+7.579,9.414,.262,.179,dark)
    m.box(s*6.812,.023,z+7.579,9.414,.067,.179,dark)
    m.box(s*2.094,0,z+7.579,.109,h,.142,bronze)
    m.box(0,.073,z+s*1.756,13.683,.673,.312,shade)
    m.box(0,.74,z+s*1.756,14.373,.083,1.372,desk,0,true)
    m.box(s*6.572,.057,z,.263,.684,2.198,shade)
    m.box(s*6.572,.74,z,1.224,.083,2.177,desk)
    for(let i=-5;i<=5;i++)delegate(m,i*1.163,z+s*2.716,s>0?Math.PI:0)
    for(const w of [-.571,.571])delegate(m,s*7.461,z+w,Math.PI*.5*s)
    for(let j=-2;j<=2;j++){
      const x=j*3.376
      spot(m,x,h,z+5.446*s,.111)
    }
    settee(m,s*16.733,.024,4.721,3.462,Math.PI,charcoal)
    coffeeTable(m,s*16.733,.021,3.26,0)
    for(let j=0;j<3;j++)bookcase(m,s*22.92,.021,-11.03+j*5.017,4.132,s*Math.PI*.5,172+j,8)
    parlourPlant(m,s*9.851,.019,z-6.711,.456)
  }
  m.box(0,.023,z-7.836,7.748,h,.218,shade)
  m.box(0,.883,z-7.655,6.491,2.127,.183,ink,0,true)
  m.sign(0,1.134,z-7.553,6.29,1.572,screen(266,.812))
  m.box(0,.219,z,11.6,.379,1.403,dark)
  for(let j=-5;j<=5;j++)rosette(m,j,.584,z,.453,.346,8,.427)
  // Interlocked bronze hexagons reflect the overhead lights on the stone.
  for(let j=-2;j<=2;j++)for(const side of [-1,1]){
    const q=circle(2.75*j+side*.649,z+side*1.32,1.421,1.421,6,.524)
    m.edging(q,h-.203,.201,.106,bronze)
    m.edging(q,h-.239,.037,.085,lamp)
  }
  hangingSign(m,0,3.196,3.253,h,3.873,266)
}

function clerks(m:Fabric,h:number,i:number){
  const publicDesk=i===1
  for(const s of [-1,1]){
    m.box(s*11.92,.019,0,.243,h,20.53,crystal)
    for(let j=-2;j<=2;j++){
      m.box(s*11.92,0,j*5.09,.249,h,.143,dark)
      m.box(s*5.33,h-.115,j*5.09,7.727,.126,.089,ink,0,true)
      m.box(s*5.33,h-.121,j*5.09,6.574,.012,.067,lamp,0,true)
    }
    for(let j=-1;j<=1;j++){
      const z=j*6.416
      if(publicDesk){
        counter(m,s*5.735,.019,z,6.348,0,sand,shade)
        for(let k=-1;k<=1;k++)chair(m,s*5.735+k*1.677,.022,z+1.135,Math.PI)
      }else officeRow(m,s*5.735,z,4,7.368,0,alabaster)
    }
    for(let j=0;j<4;j++)bookcase(m,s*22.971,.019,-10.845+6.919*j,4.847,s*Math.PI*.5,i*39+j,7)
    table(m,s*16.82,.021,11.894,0,5.929,1.672,.759,desk)
    for(const d of [-1,1])for(let k=-1;k<=1;k++){
      const x=s*16.82+k*1.69
      chair(m,x,.019,11.894+d*1.129,d>0?Math.PI:0)
      notebooks(m,x,.78,11.894+d*.498,28+k+i)
    }
    for(const z of [-12.573,12.881])parlourPlant(m,s*10.774,.019,z,.466)
    m.box(6.383*s,h-.151,13.539,9.166,.088,.133,lamp,0,true)
  }
  hangingSign(m,0,2.861,10.889,h,4.629,publicDesk?271:270)
  m.box(0,.022,-13.267,19.987,h,.289,walnut)
  for(let j=-2;j<=2;j++)canvas(m,j*3.821,1.113,-13.106,2.677,1.863,(j+4+i*5)%16)
}

export function mayoralHall(m:Fabric,v:Venue,i:number){
  const mat:Surface=i===0?slate:i===3?sand:decor(5,.463,0xaba5a2)
  const h=floorFinish(m,v,i,mat,alabaster)
  skin(m,v,i,h,dark)
  levelNumber(m,18.382,1.536,-4.492,i,0,1.062)
  if(!i)foyer(m,h)
  else if(i===3)council(m,h)
  else clerks(m,h,i)
}
