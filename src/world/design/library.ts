import {table,chair,notebooks,readingLamp,bookcase,curvedSofa,softSeat,lampPole} from './joinery.ts'
import {abrehot,chairs,chairGap,readingBays,bookFloor,readingPitch as lift} from '../library.ts'
import {Fabric,circle,TAU,iron,stone,metal,paint,pane,tile,screen,light,timber,type Draft,type Vec,type XZ} from './fabric.ts'
import {carve} from './openings.ts'
import {liftWell} from './circulation.ts'
import {SiteFrame} from '../siteFrame.ts'
import {libraryCar} from '../library.ts'
import {stairs} from './stairs.ts'
import {rosette} from './planting.ts'
import {random} from '../movement.ts'
import type {Relief} from '../geo.ts'

/** Abrehot. +Z faces the seven columns, the perforated sunshades
 * address General Wingate Street. The sides, banding and small square
 * windows are interpretations of the public elevations. */
const honey=stone(0xca853c,.43),aged=stone(0xae9e8a),ivory=stone(0xf1eadb)
const silver=metal(0xc1c2bd,.36),bronze=metal(0x725c3c,.5),blade=metal(0xb7b5ac,.213)
const smoked=pane(0x214258,lift,3),dark=pane(0x1c313b,3,1)
const limestone=stone(0xdfd4be,.48),pavers=tile(0xbeb8ab,.98)
const lamps=light(0xffdfad,1.617,.63),glass=metal(0x567484,.74)
const oak=timber(0xb88e68),top=lift*4
const R=13.36

// A front-sided exterior coat and physical frames. The clear inward
// faces look onto the real city, including neighbouring buildings.
function curtain(m:Fabric,d:Fabric,x:number,z:number,w:number,a:number,bottom=0,y=top){
  const c=Math.cos(a),s=Math.sin(a)
  const p=(u:number,h:number):Vec=>[x+c*u,h,z+s*u]
  const r=.5*w
  m.quad(p(r,bottom),p(r,y),p(-r,y),p(-r,bottom),smoked,w,y-bottom,0,bottom)
  const n=Math.ceil(w/1.89)
  for(let i=0;i<=n;i++){
    const off=i*w/n-r
    d.box(...p(off,bottom),.083,y-bottom,.139,iron,a,true)
  }
  for(let j=0;j<4;j++)for(const dh of [.23,2.67]){
    const level=j*lift+dh
    if(level>bottom&&level<y)d.box(...p(0,level),w,.107,.153,iron,a,true)
  }
}
function shell(m:Fabric,d:Fabric,c:Fabric){
  // The galleries form the outside skin. Keep the centre of the
  // glazed entrance and the lantern open right through to the sky.
  m.box(0,-7,0,63.3,6.999,63.59,aged)
  m.box(0,-.16,0,64.6,.16,64.4,limestone)
  curtain(m,d,0,-27.57,60,Math.PI)
  m.box(29.81,0,-.63,.38,top,53.6,aged)
  curtain(m,d,-30,-2.17,50.64,Math.PI/2)
  // West and north reading rooms. The reveal walls are visible from below.
  for(const s of [-1,1]){
    m.box(s*26.16,0,-28.41,7.86,top,3.16,aged)
    if(s>0)for(let j=0;j<3;j++){
      const g=lift*(j+1)
      d.box(.08,g-.37,-27.69,45.24,.41,.58,blade,0,true)
      d.box(30.05,g-.37,.28,.44,.41,54,blade,0,true)
    }
  }
  for(let j=0;j<8;j++){
    const z=-21+j*6.12
    d.box(30.08,1.34,z,.26,top-3,4.68,dark)
    d.box(30.32,1.34,z-.84,.79,top-3,.22,blade)
  }
  curtain(m,d,14.12,23.707,23.58,0)
  curtain(m,d,-11.51,23.707,18.36,0)
  curtain(m,d,0,23.707,4.71,0,4.64)
  m.box(27.75,0,24.65,4.5,top,5.9,aged)
  m.cylinder(-25.27,0,22.729,5.57,top,44,honey)
  for(const s of [-1,1]){
    d.box(s*2.31,0,23.71,.184,4.66,.84,bronze)
    d.box(s*3.52,.013,23.93,2.18,4.52,.15,dark)
    d.box(s*2.431,0,22.1,.136,4.65,3.28,bronze)
    c.box(s*2.203,.945,23.71,.044,1.27,.095,silver)
  }
  d.box(0,4.49,24.6,10.66,.281,4.32,bronze,0,true)
  c.box(0,4.463,26.17,9.37,.047,.074,lamps)
  d.sign(0,5.17,23.755,9.3,2.06,screen(128,.316))
  for(let j=0;j<7;j++){
    const x=-22.59+j*7.22
    // Splayed concrete columns. Dark courses interrupt the fine relief.
    m.cylinder(x,.013,29,1.028,top,16,aged)
    for(let a=0;a<5;a++){
      const y=.53+a*4.24
      d.cylinder(x,y-.055,29,1.059,.142,16,bronze)
      for(let k=-1;k<=1;k++){
        const t=k*.676
        const offset=1.025
        c.sign(x-Math.sin(t)*offset,y+.113,29+Math.cos(t)*offset,.646,3.773,screen(136+(j+a+(k===0?0:2))%4,.029),t,true)
      }
    }
    d.cylinder(x,0,29,1.152,.536,16,limestone)
    c.cylinder(x,.519,29,1.193,.043,16,bronze)
  }
  const surface=stone(0x3a3830)
  for(let i=0;i<6;i++){
    const a=-.44+i*.422
    for(let j=0;j<4;j++){
      const x=-25.27+Math.sin(a)*5.558,z=22.729+Math.cos(a)*5.558
      const y=2.66+j*5.181
      c.box(x,y,z,.712,.689,.131,surface,-a,true)
      c.box(x,y+.049,z,.564,.56,.161,dark,-a,true)
    }
  }
  // Deep metal fins, four-storey corner and a low courtyard inscription.
  curtain(m,d,-31.08,-4.24,41.47,Math.PI*.5,6.52,18.99)
  d.box(-30.49,6.52,-4.24,1.18,.163,41.49,blade,0,true)
  for(let j=0;j<15;j++){
    const z=-24.49+j*2.892
    d.box(-31.276,5.98,z,1.4,13.47,.219,blade,0,true)
    d.box(-31.933,5.98,z,.188,13.47,.985,blade,0,true)
    for(let n=0;n<4;n++){
      c.sign(-32.032,6.141+n*3.292,z,.905,3.106,screen(138+(n+j)%2,.061),Math.PI/2,true)
    }
  }
  for(let j=0;j<9;j++)d.cylinder(-31,.11,-23.21+j*5.12,.346,6.56,9,aged)
  d.sign(-32.312,-1.693,1.22,13.37,1.63,screen(128,.264),Math.PI/2)
  // Heavy, low-sloped roof with an open 28 m light well.
  for(const s of [-1,1]){
    m.box(0,top,s*23,66.21,2.32,18,aged,0,true)
    m.box(s*23.55,top,0,19.1,2.32,28,aged,0,true)
    d.box(0,top+2.24,s*32,66.39,.148,.258,blade)
    d.box(s*33.1,top+2.24,0,.251,.148,64,blade)
    d.box(0,top-.078,s*31.634,65.017,.11,.18,bronze,0,true)
    d.box(s*32.61,top-.078,0,.18,.11,63.1,bronze,0,true)
    c.box(0,top-.112,s*31.48,64.856,.083,.129,lamps,0,true)
  }
  for(let i=-2;i<=2;i++){
    for(let j=0;j<4;j++)d.box(i*7.83,top+2.33,-22.97+j*1.986,7.5,.155,1.853,glass)
  }
  for(let j=-7;j<=7;j++){
    const z=j*2
    const h=top+4.94-Math.abs(z)*.149
    for(const side of [-1,1]){
      m.rod([z,top+4.94,0],[z,top+2.83,14.12*side],.17,ivory)
      if(j!==0)c.rod([z,top+4.04,0],[z,top+2.171,14.15*side],.102,silver)
      for(let k=0;k<7;k++)if(j%2===0){
        c.rod([z,top+4.03-.278*k,2*k*side],[z,top+4.78-.3*k,2*(k+1)*side],.071,ivory)
        c.rod([z,top+4.03-.278*k,2*k*side],[z,top+4.98-.3*k,2*k*side],.066,ivory)
      }
    }
    d.rod([-14.1,h,z],[14.1,h,z],.131,silver,5)
  }
  // A thin upward-facing skin. Looking up, the real sky is visible.
  for(const s of [-1,1]){
    const far=14*s,near=0
    const a:Vec=[-14,top+4.88,near],b:Vec=[-14,top+2.79,far]
    const e:Vec=[14,top+2.79,far],f:Vec=[14,top+4.88,near]
    if(s>0)m.quad(a,b,e,f,glass,28,14)
    else m.quad(f,e,b,a,glass,28,14)
  }
}
function annulus(m:Fabric,y:number){
  const hole=circle(0,0,R,R,64)
  const outside:XZ[]=hole.map(([x,z])=>{
    const k=1/Math.max(Math.abs(x)/29.72,Math.abs(z)/25.67)
    return [x*k,z*k-1.98]
  })
  m.link(outside,y-.51,outside,y,ivory)
  m.link(outside,y,hole,y,tile(0xd6c7af,.82))
  m.link(hole,y,hole,y-.51,ivory)
  m.link(hole,y-.51,outside,y-.51,timber(0x95613e,false,-1))
}
function rails(m:Fabric,detail:Fabric,fine:Fabric,j:number){
  const y=j*lift
  const lightLine=metal(0x9f9993,.62)
  for(let i=0;i<64;i++){
    const a=i*TAU/64,b=(i+1)*TAU/64
    const pos=(t:number,k:number,offset=0):Vec=>[Math.cos(t)*(R+.1+offset),y+k,Math.sin(t)*(R+.1+offset)]
    // Leave each landing open at the top and bottom of its run.
    const served=(stage:number,top:boolean)=>{
      if(stage<0||stage>2)return false
      const t=(a+b)*.5-stage*TAU/4
      return Math.sin(t)<-.71&&Math.abs(Math.cos(t)-(top?.521:-.521))<.161
    }
    if(served(j-1,true)||served(j,false))continue
    m.rod(pos(a,.18),pos(b,.18),.399,ivory,4)
    detail.rod(pos(a,.21),pos(a,1.112),.056,lightLine)
    detail.rod(pos(a,1.096),pos(b,1.096),.092,bronze,5)
    for(const h of [.387,.53,.66,.79,.92])fine.rod(pos(a,h),pos(b,h),.019,silver,3)
    if(i%3===2)fine.rod(pos(a,-.528,.5),pos(b,-.528,.5),.126,lamps)
  }
}
function stairwell(m:Fabric){
  for(let j=0;j<3;j++){
    const start=m.data.length
    const y=j*lift
    stairs(m,{from:[-6.42,-11.6],to:[-.92,-11.6],width:2.35,base:y,rise:lift*.5})
    m.box(0,y+lift*.5-.269,-11.6,1.84,.269,2.405,ivory,0,true)
    stairs(m,{from:[.92,-11.6],to:[6.42,-11.6],width:2.35,base:y+lift*.5,rise:lift*.5})
    for(const s of [-1,1]){
      m.box(s*7.61,y+(s>0?lift:0)-.279,-11.6,2.38,.275,2.422,ivory,0,true)
      const z=-11.6+s*1.096
      m.rod([-.92,y+lift*.5+1.09,z],[.92,y+lift*.5+1.09,z],.104,bronze)
      for(const h of [.39,.64,.9])m.rod([-.92,y+lift*.5+h,z],[.92,y+lift*.5+h,z],.041,silver)
    }
    m.place(0,0,0,j*Math.PI*.5,1,start)
  }
}

function readingRooms(m:Fabric){
  const scarlet=paint(0xbb2838),wool=paint(0x757980),cream=stone(0xe5ded1)
  for(const {x,y,z,a,id} of readingBays){
    const offset=m.data.length
    table(m,0,0,0,0,3.04,1.36,.762,cream)
    for(const u of chairs){
      chair(m,u,0,-chairGap,0)
      chair(m,u,0,chairGap,Math.PI)
      if(random(id+Math.round(11*u))>.38)notebooks(m,u,.767,.369,id+Math.round(10*u))
    }
    readingLamp(m,0,.768,0,0)
    m.place(x,y+.022,z,a,1,offset)
  }
  for(let j=0;j<4;j++){
    const y=j*lift+.021
    for(const side of [-1,1]){
      for(let k=0;k<7;k++){
        bookcase(m,side*25.16,y,k*4.38-12.84,3.27,Math.PI*.5,63+j*27+k)
        if(j>0&&k!==2)bookcase(m,side*27.82,y,k*4.38-12.84,3.19,Math.PI*.5,39+j*43+k)
      }
      for(let k=0;k<3;k++)for(let row=0;row<2;row++)
        bookcase(m,side*(2.2+k*4.31),y,-19.71-row*4.32,3.62,0,32+j*123+k*6+row)
      if(j>0)for(let k=0;k<3;k++)bookcase(m,side*(3.71+k*4.37),y,19.44,3.54,0,11+j*69+k)
      m.box(side*19.77,y+2.212,-15.59,4.14,1.103,.136,iron,0,true)
      m.sign(side*19.77,y+2.25,-15.514,4.026,1.024,screen(j||side<0?129:130,.25))
      for(const u of [-1,1])m.rod([side*19.77+u*1.59,y+3.276,-15.59],[side*19.77+u*1.59,y+5.13,-15.59],.028,silver)
      lampPole(m,side*23.59,y,15.97)
    }
  }
  curvedSofa(m,-10.56,.022,12.87,1.7,2.32,scarlet,6)
  curvedSofa(m,-6.73,.022,14.45,4.16,1.98,wool,5)
  curvedSofa(m,10.61,.022,12.77,-.27,1.67,scarlet,5)
  for(let j=0;j<5;j++)softSeat(m,8.7+random(j+113)*4.5,.022,15.56+j*1.048,.1,j%3?wool:scarlet)
  // Ground-floor help counter, book returns and two low reading lamps.
  m.box(-11.7,.017,18.68,8.24,1.067,1.031,oak)
  m.box(-11.7,1.076,18.68,8.42,.074,1.132,cream,0,true)
  m.box(-11.7,.814,19.203,8.15,.031,.067,lamps,0,true)
  for(let j=0;j<3;j++){
    const x=-14.6+j*2.72
    m.box(x,1.139,18.63,.08,.315,.066,iron)
    m.box(x,1.352,18.63,.714,.412,.054,iron)
    notebooks(m,x+.66,1.152,18.776,56+j)
    chair(m,x,.02,17.67,0)
  }
}
function hall(m:Fabric,d:Fabric,c:Fabric){
  const start=[m.data.length,d.data.length,c.data.length]
  m.box(0,-.034,-1.54,58.6,.045,49.67,timber(0xb88e68,false,-1))
  for(let i=1;i<4;i++){
    annulus(m,lift*i)
    rails(m,d,c,i)
  }
  const car={...libraryCar,frame:new SiteFrame(0,-16.96,0),levels:libraryCar.levels.map(y=>y-bookFloor)}
  carve(m,{x:0,y:.051,z:-16.96,a:0,w:car.width-.051,d:car.depth-.051,h:top-1.21})
  liftWell(m,car,timber(0x996747,true))
  stairwell(d)
  readingRooms(c)
  for(let i=0;i<12;i++){
    const a=(i+.5)*TAU/12,r=16.04
    const x=r*Math.cos(a),z=r*Math.sin(a)
    d.cylinder(x,0,z,.424,top,10,ivory)
    for(let j=0;j<4;j++){
      const y=lift*j
      c.cylinder(x,y+.017,z,.45,.078,10,silver)
      if(j!==3)c.cylinder(x,y+lift-.81,z,.486,.36,10,ivory)
    }
  }
  for(let j=0;j<4;j++){
    const k=lift*(j+1)-.686
    for(const s of [-1,1])for(let i=-2;i<=2;i++){
      d.box(s*20.6,k,i*8,.135,.079,4.3,lamps,0,true)
      d.box(i*8,k,s*19.9,4.3,.079,.135,lamps,0,true)
    }
  }
  // Circular indoor garden, white terrazzo bench and spreading palms.
  d.cylinder(0,.01,0,4.13,.47,48,limestone,stone(0x392b22))
  d.ring(0,.412,0,4.266,.509,.121,48,ivory)
  for(let j=0;j<12;j++){
    const a=j*2.4,r=.394+3*Math.sqrt(j/12)
    rosette(c,r*Math.sin(a),.48,r*Math.cos(a),.803,1.25+.49*random(j+92),12,.77)
  }
  for(const [x,z,h] of [[-.86,-.69,4.36],[1.85,.38,3.26],[.28,.87,6.68]]){
    d.rod([x,0,z],[x*.82,h,z*.82],.256,aged,7,.13)
    rosette(c,x*.82,h,z*.82,1.95,h*.28,19,.758)
  }
  for(let i=0;i<3;i++)[m,d,c][i].shelter(start[i])
}
export function library(ground:Relief):Draft{
  return (m,d,c)=>{
    shell(m,d,c)
    hall(m,d,c)
    // Follow the slope up from the east walk. Two uninterrupted ends
    // link the steps to the ends of the column platform.
    const finish=tile(0xaaa493,.743)
    const apron=(u:number,v:number):Vec=>[u,Math.max(abrehot.ground(ground,u,v)+.21-bookFloor,-1.251),v]
    for(let k=0;k<17;k++)for(let j=0;j<5;j++){
      const x=-34+k*4,z=32.19+j*3.98
      const a=apron(x,z),b=apron(x,z+3.98),e=apron(x+4,z+3.98),f=apron(x+4,z)
      m.quad(a,b,e,f,finish,4,3.98)
    }
    for(const s of [-1,1])for(const x of [12.58,23.43]){
      const [u,y,v]=apron(x*s,45.58)
      d.box(u,y-.73,v,8.17,1.184,5.59,aged)
      d.box(u,y+.419,v,8.25,.12,5.68,limestone)
      d.box(u,y+.538,v,7.94,.07,5.25,stone(0x4d6731))
      for(const sign of [-1,1])d.tree(u+sign*2.36,y+.606,v,5.6+.37*sign,1)
      for(let j=0;j<5;j++)rosette(c,u-3.29+j*1.634,y+.604,v-1.74,.846,1.32,12,.864)
    }
    for(let i=0;i<8;i++)m.box(0,-3.41,32.385+i*.371,27.2,3.39-(i+1)*.154,.375,pavers)
    for(const s of [-1,1]){
      m.box(s*14.06,-3.34,33.444,.933,3.578,3.91,limestone)
      for(let i=0;i<4;i++){
        const u=s*(15.6+i*4.23),v=35.31
        const y=abrehot.ground(ground,u,v)-bookFloor
        d.cylinder(u,y-.26,v,.117,1.16,6,iron)
        c.cylinder(u,y+.76,v,.122,.114,6,lamps)
      }
    }
    for(let j=0;j<15;j++)d.box(-32.456-j*.357,-5.214,23.407,.366,5.202-(j+1)*.172,8.05,aged)
  }
}
