import {Fabric,brass,metal,stone,ivory,timber,iron,light,screen,rectangle,silver,paint,TAU,type Surface,type Vec} from './fabric.ts'
import {decor,walnut,exhibit} from './furnishings.ts'
import {dark,soft,bronze,spot} from './offices.ts'
import {stairs} from './stairs.ts'
import {chair} from './joinery.ts'

const blackout=paint(0x1d1b21),velvet=paint(0x691b25)
const ash=timber(0xb68a5f),steel=metal(0x4a4b4e,.61)
const cone=light(0xffd79a,3.76,.772)

function drum(m:Fabric,x:number,y:number,z:number,r:number,h:number){
  m.cylinder(x,y,z,r,h,12,timber(0x8e4f32,true),ivory)
  for(const t of [y+.019,y+h-.02])m.ring(x,t,z,r+.016,.034,.032,12,silver)
  for(let j=0;j<9;j++){
    const a=j*TAU/9
    m.rod([x+(r+.016)*Math.sin(a),y+.027,z+(r+.016)*Math.cos(a)],
      [x+(r+.018)*Math.sin(a+.31),y+h-.012,z+(r+.018)*Math.cos(a+.31)],.014,silver)
  }
}
function percussion(m:Fabric){
  drum(m,4.015,2.724,-17.253,.308,.759)
  drum(m,4.653,2.759,-17.217,.266,.703)
  drum(m,3.398,2.681,-17.459,.251,.649)
  for(const x of [3.134,4.86]){
    m.cylinder(x,2.714,-17.882,.233,.024,8,iron)
    m.cylinder(x,2.735,-17.882,.017,1.472,6,silver)
    m.lathe(x,-17.882,[[.316,4.092],[.114,4.111],[.062,4.145],[.017,4.18]],14,brass)
  }
  chair(m,4.139,2.69,-18.151,0,blackout)
}

export function mic(m:Fabric,x:number,z:number,h:number){
  const foot=2.707
  m.cylinder(x,foot,z,.169,.039,9,dark)
  m.cylinder(x,foot+.03,z,.018,h-.032,6,steel)
  m.rod([x-.032,foot+h-.043,z+.163],[x+.092,foot+h+.093,z-.393],.021,iron,6)
  m.rod([x+.071,foot+h+.039,z-.257],[x+.097,foot+h+.103,z-.453],.039,dark,8,.057)
  m.dome(x+.097,foot+h+.109,z-.459,.039,.04,steel,7,4,true)
  let point:Vec=[x,foot+.014,z]
  for(let j=0;j<16;j++){
    const next:Vec=[x+.551*Math.sin(j*.581)-j*.343,foot+.011,z-j*.196+.319*Math.sin(j*.923)]
    m.rod(point,next,.015,blackout)
    point=next
  }
}
function keys(m:Fabric,x:number,z:number,a:number){
  const start=m.data.length
  for(const s of [-1,1]){
    m.rod([s*.476,0,.077],[-s*.51,.709,.077],.052,iron)
    m.box(s*.416,.017,.019,.071,.046,.589,iron)
  }
  m.box(0,.717,0,1.453,.115,.439,dark,0,true)
  for(let j=0;j<51;j++){
    const u=(j-25)*.026
    m.box(u,.831,-.093,.024,.037,.217,ivory)
    if(![2,6].includes(j%7))m.box(u+.013,.864,-.056,.016,.027,.135,blackout)
  }
  for(let i=0;i<12;i++)m.box(.21+i*.022,.835,.126,.013,.021,.009,silver)
  m.box(-.406,.832,.134,.186,.016,.08,light(0x71bdbd,1.7,.6))
  chair(m,0,0,-.547,0,blackout)
  m.place(x,2.713,z,a,1,start)
}
function drapes(m:Fabric,x:number,z:number,w:number,h:number,tint:Surface,n:number,depth=.28){
  const point=(i:number,top:boolean):Vec=>[x-w/2+i*w/n,2.708+(top?h:.101+.089*Math.cos(i*TAU/8)),z+Math.sin(i*TAU/8)*depth]
  for(let i=0;i<n;i++)m.quad(point(i,false),point(i,true),point(i+1,true),point(i+1,false),tint,w/n,h,w*i/n)
}

/** Orchestra platform and house curtain. The surrounding fly tower,
 * stage wings and orchestra are in the same space as the audience. */
export function stage(m:Fabric){
  m.box(0,.109,-25.107,28.992,2.567,24.482,walnut)
  m.box(0,2.669,-25.108,28.961,.038,24.454,ash)
  for(let k=-2;k<=2;k++){
    m.box(k*5.136,1.496,-12.837,4.886,.95,.12,walnut)
    m.box(k*5.136,1.559,-12.759,4.759,.814,.081,timber(0x774b35,true))
    m.box(k*5.136,2.738,-13.179,.837,.35,.53,blackout)
    m.box(k*5.136,2.756,-12.893,.791,.241,.057,dark)
    for(const s of [-1,1])m.box(k*5.136+1.167*s,2.716,-13.057,.284,.078,.223,cone)
  }
  for(const s of [-1,1]){
    stairs(m,{from:[s*12.416,-10.477],to:[s*12.416,-12.819],base:1.367,rise:1.321,width:1.563})
    m.box(s*11.594,2.66,-14.85,5.808,15.619,1.211,stone(0xb9a286,.59))
    m.box(s*8.874,2.656,-14.231,.625,15.032,.41,walnut)
    for(const u of [8.43,8.64,9.339])m.box(s*u,2.686,-13.921,.111,12.889,.283,bronze)
    for(let j=0;j<7;j++){
      const h=3.78+j*1.497
      m.box(s*11.653,h,-14.184,2.851,1.377,.25,walnut)
      m.box(s*11.653,h+.105,-14.032,2.665,1.161,.081,decor(15,.846))
    }
    drapes(m,s*7.648,-14.989,2.951,11.565,velvet,56)
    for(let j=0;j<3;j++)drapes(m,s*8.611,-18.24-j*4.033,4.862,11.471,blackout,48)
    for(let j=0;j<5;j++){
      const x=s*(7.842-j*.936)
      m.box(x,13.583,-12.743,.736,.621,.682,iron)
      m.rod([x,13.61,-12.746],[x,13.201,-12.504],.416,blackout,9,.546)
      m.dome(x,13.181,-12.463,.239,.163,j%2?cone:soft,9,3,true)
    }
  }
  m.box(0,14.194,-14.782,23.292,4.007,1.259,walnut,0,true)
  m.box(0,14.046,-14.001,17.417,.191,.206,bronze)
  m.box(0,15.481,-14.071,18.921,.076,.179,brass)
  m.box(0,13.185,-14.816,16.98,1.175,.382,velvet)
  // A contemporary production projects a painting of the highlands.
  m.box(0,2.629,-25.719,24.694,14.723,.179,blackout)
  m.sign(0,3.092,-25.607,15.603,9.841,exhibit(11))
  for(let j=0;j<4;j++){
    m.box(0,14.738,-15.939-j*2.28,19.973,.103,.083,steel)
    for(let k=-3;k<=3;k++)spot(m,2.617*k,14.704,-15.939-j*2.28,.168)
  }
  percussion(m)
  keys(m,-4.583,-17.568,-.149)
  for(const x of [-2.41,0,2.41])mic(m,x,-14.892,1.462)
}
