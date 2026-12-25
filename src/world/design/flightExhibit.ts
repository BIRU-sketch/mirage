import {TAU,Fabric,metal,light,paint,screen,stone,circle,iron,brass,silver,type Vec,type Surface} from './fabric.ts'
import {jet} from './aviation.ts'
import {shuttle} from './kinf.ts'
import {graphite,ink,plaster,steel,cool,plinth} from './exhibitBay.ts'
import {crystal,caption} from './exhibition.ts'
import {intake} from '../labPlan.ts'

const gold=metal(0xd88a28,.35),ceramic=metal(0xf3f2ee,.347),piano=metal(0x131620,.212)
const foil=metal(0xf7c851,.605),flame=light(0xff9f5a,1.255,.527),panel=metal(0x162653,.604)
const pi=Math.PI

/** Align the Y axis of the lathe with the horizontal +Z axis. */
function horizontal(m:Fabric,k:number){
  const p=m.data
  for(let j=k;j<p.length;j+=12)for(const offset of [1,4]){
    const b=p[j+offset]
    p[j+offset]=-p[j+offset+1];p[j+offset+1]=b
  }
}
export function compressor(m:Fabric){
  // A section of a turbofan in a floor stand. The recessed guard
  // protects the full swept volume of the separate turning rotor.
  plinth(m,0,0,5.821,4.43,.294,graphite,ink)
  for(const s of [-1,1]){
    m.box(s*1.68,.294,0,.583,.163,2.781,steel)
    m.rod([s*1.68,.371,.876],[s*1.63,2.204,.098],.202,graphite,6)
    m.rod([s*1.68,.371,-.944],[s*1.63,2.204,.098],.202,graphite,6)
  }
  const k=m.data.length
  m.lathe(0,0,[[.831,-2.134],[1.027,-1.682],[1.453,-1.197],[1.693,-.829],[1.812,.013],[1.855,1.303]],56,gold)
  m.lathe(0,0,[[1.855,1.296],[1.828,1.434],[1.791,1.511],[1.739,1.57],[1.653,1.573],[1.585,1.526],[1.542,1.343]],56,steel)
  m.lathe(0,0,[[1.542,1.346],[1.532,1.188],[1.56,.179],[1.019,-.337]],56,piano)
  m.ring(0,-.41,0,1.549,1.535,.137,42,ink)
  m.ring(0,1.174,0,1.551,.021,.044,48,flame)
  m.ring(0,1.266,0,1.882,.065,.071,56,ceramic)
  m.ring(0,.211,0,1.843,.064,.156,56,graphite)
  m.ring(0,-.833,0,1.728,.158,.113,56,steel)
  m.ring(0,-1.721,0,1.06,.158,.108,48,steel)
  m.lathe(0,0,[[.005,-2.577],[.306,-2.258],[.416,-2.025],[.431,-1.441]],24,graphite)
  m.lathe(0,0,[[.831,-2.134],[.768,-2.134],[.661,-1.653],[.416,-1.553]],24,ink)
  m.cap(circle(0,0,1.555,1.555,56),1.341,crystal)
  for(let i=0;i<28;i++){
    const a=i*TAU/28
    const p=(r:number,y:number):Vec=>[r*Math.cos(a),y,r*Math.sin(a)]
    m.rod(p(1.843,.388),p(1.86,1.234),.027,steel)
    m.rod(p(1.852,1.277),p(1.891,1.277),.058,piano,6,.038,true)
    m.rod(p(.916,-1.908),p(1.513,-.984),.064,iron,6)
  }
  horizontal(m,k)
  m.place(intake.x,intake.y,0,0,1,k)
  for(const x of [-3.984,3.984]){
    plinth(m,x,0,1.119,1.115,.721,steel,graphite)
    const k=m.data.length
    for(let j=0;j<8;j++){
      const a=j/8,b=(j+1)/8
      const p=(a:number,f:number):Vec=>[.178*(f-.5)+.153*Math.sin(a*pi),1.634*a,.377*(f-.5)*Math.cos(3.1*a)]
      m.quad(p(a,0),p(a,1),p(b,1),p(b,0),metal(0x839099,.647))
      m.quad(p(b,0),p(b,1),p(a,1),p(a,0),steel)
    }
    m.place(x,.713,0,x*.412,1,k)
    caption(m,x,.413,.562,1.031)
  }
}

export function airframe(m:Fabric){
  plinth(m,0,0,13.31,5.153,.291,graphite)
  m.box(0,.292,.003,12.751,.028,2.409,paint(0x484d55))
  for(const s of [-1,1]){
    m.box(0,.323,s*.911,12.486,.011,.073,plaster)
    for(let j=0;j<8;j++)m.box(s*5.744,.324,(j-3.5)*.207,.988,.013,.118,plaster)
  }
  for(let j=-6;j<=6;j++)m.box(j*.833,.322,0,.411,.012,.057,plaster)
  // A model of the same original airliner active outside at Bole.
  m.copy(jet(),.156,.333,.027,-.041,.238)
  for(const x of [-2.321,2.61])caption(m,x,.052,2.591,1.121)
}

export function earthObserver(m:Fabric){
  // The illustrated spacecraft is mounted above a circular model
  // stage like the early remote sensing satellite on display.
  m.cylinder(0,.021,0,3.217,.209,36,graphite,steel)
  m.ring(0,.22,0,3.114,.091,.044,36,cool)
  m.ring(0,.223,0,2.921,.018,.028,36,ink)
  m.lathe(0,0,[[1.147,.231],[1.147,.37],[.616,.483],[.278,.742],[.121,1.43],[.422,1.734]],20,steel)
  const start=m.data.length
  m.box(0,1.698,0,1.886,1.829,1.773,foil,0,true)
  m.box(0,2.679,1.041,1.09,.806,.35,graphite)
  m.rod([0,2.927,1.191],[0,2.927,1.543],.701,steel,18,.406,true)
  m.rod([0,2.927,1.542],[0,2.927,1.739],.387,piano,18,.378,true)
  m.rod([0,2.927,1.74],[0,2.927,1.749],.288,metal(0x275078,.751),18,.293,true)
  m.box(0,1.711,.893,1.331,.813,.031,graphite)
  for(let i=0;i<9;i++)m.box(.138*(i-4),1.764,.922,.042,.73,.051,steel)
  m.box(0,3.499,0,1.943,.076,1.796,ceramic)
  m.box(0,1.698,0,1.928,.071,1.79,ceramic)
  m.cylinder(.487,3.564,.424,.296,.244,12,steel,plaster)
  for(const s of [-1,1]){
    m.box(s*.811,1.784,.892,.089,1.701,.096,ceramic)
    for(let i=0;i<5;i++)m.box(s*.953,1.866+i*.331,0,.029,.064,1.769,steel)
    m.rod([s*.624,3.54,-.571],[s*.842,4.557,-.735],.024,steel)
    m.rod([s*.863,2.636,0],[s*1.477,2.636,0],.191,steel,10)
    m.box(s*3.887,1.616,0,4.924,2.007,.127,steel)
    for(let j=0;j<4;j++){
      const x=s*(2.077+j*1.208)
      m.box(x,1.683,.012,1.157,1.888,.146,panel)
      for(let k=0;k<10;k++)m.box(x,1.777+k*.188,.087,1.156,.013,.013,steel)
      for(let k=-1;k<=1;k++)m.box(x+k*.299,1.689,.087,.012,1.879,.022,steel)
    }
  }
  for(const [i,col] of [0xd62f24,0xffc82e,0x21764a].entries())m.box(.661,2.672+.111*i,.891,.222,.111,.033,paint(col))
  m.place(0,0,0,-.109,1,start)
}

export function urbanFlight(m:Fabric){
  plinth(m,0,0,11.114,6.267,.522,steel,graphite)
  m.cylinder(0,.513,0,3.109,.194,48,ink,graphite)
  m.ring(0,.694,0,2.878,.082,.027,48,cool)
  m.ring(0,.697,0,2.633,.035,.024,48,plaster)
  for(const s of [-1,1]){
    m.box(s*.648,.707,0,.159,.009,2.321,plaster)
    for(let j=0;j<5;j++)m.box(s*(3.344+.339*j),.525,.24,.163,.009,2.973,ink)
    m.box(s*4.044,.529,-1.532,1.738,.026,.069,cool)
    m.box(s*4.044,.529,2.098,1.738,.026,.069,cool)
  }
  m.box(0,.706,0,1.289,.01,.117,plaster)
  const ship=shuttle(2)
  // Only the miniature is static. Remove the moving-flight attributes.
  for(let i=8;i<ship.data.length;i+=12){
    // The aircraft shader uses classes 10 and 11 for the fuselage
    // paint. Indoors those ids are a traffic signal and a clock dial.
    if(ship.data[i]===10||ship.data[i]===11){ship.data[i]=1;ship.data[i+2]=.398}
    if(ship.data[i]===16||ship.data[i]===17){ship.data[i]=1;ship.data[i+2]=.32;ship.data[i+3]=0}
    if(ship.data[i]===18){ship.data[i]=3;ship.data[i+2]=2.073;ship.data[i+3]=.296}
  }
  m.copy(ship,.113,.681,.38,1.214,.652)
  m.sign(0,.085,3.149,1.551,.374,screen(106))
}
