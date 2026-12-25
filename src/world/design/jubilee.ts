import {Fabric,stone,paint,tile,pane,metal,light,type Vec,type Surface,type Draft} from './fabric.ts'
import {bead} from './sculpt.ts'
import {hip} from './heritage.ts'
import {palaceGround} from '../jubilee.ts'
import type {Relief} from '../geo.ts'

const chalk=stone(0xf5eddb),plaster=stone(0xe3d6bb),cap=stone(0xc0ac85)
const footing=stone(0x786556,.51),slabs=tile(0xb69d80,1.219)
const sand=paint(0xb69a71),lead=metal(0x816c50,.26),gilt=metal(0xe4bd64,.62)
const glazing=pane(0x334449,5.7,5),sash=metal(0x9c8d72,.17)
const painted=paint(0x7e4836),wood=paint(0x69432d),lamp=light(0xffc272,1.64,.04)

function arrange(m:Fabric,x:number,y:number,z:number,w:number,h:number,angle:number){
  const g=new Fabric()
  g.box(0,0,0,w+.34,h+.22,.131,cap)
  g.box(0,.076,.079,w,h,.075,glazing)
  g.box(0,-.041,.085,w+.44,.175,.297,chalk)
  m.copy(g,x,y,z,angle)
}
function detail(f:Fabric,x:number,y:number,z:number,w:number,h:number,a:number,doors=false){
  const h0=doors?.17:h*.81
  const g=new Fabric()
  for(const side of [-1,1]){
    g.box(side*(w*.5+.065),-.018,.12,.136,h+.214,.14,chalk)
    if(doors){
      g.box(side*w*.246,.068,.126,w*.472,h*.7,.136,wood)
      g.box(side*w*.06,1.23,.216,.064,.494,.062,gilt)
    }
  }
  g.box(0,h0,.166,w,.075,.082,sash)
  g.box(0,.08,.166,.063,h,.079,sash)
  g.box(0,h+.172,.143,w+.407,.112,.27,chalk)
  f.copy(g,x,y,z,a)
}
// Stone tympanum. Two small reclining lions on either side of a
// central roundel stand out in relief even under oblique light.
function crest(f:Fabric,x:number,y:number,z:number){
  const group=new Fabric()
  bead(group,0,.846,.011,.519,.599,.185,chalk,10)
  bead(group,0,.84,.123,.375,.448,.124,cap,10)
  for(const a of [-1,1]){
    bead(group,2.52*a,.479,.056,1.514,.346,.261,chalk,9)
    bead(group,3.61*a,.439,.163,.576,.369,.191,plaster,8)
    bead(group,1.364*a,.718,.074,.463,.556,.239,plaster,9)
    bead(group,1.137*a,1.116,.181,.348,.318,.321,chalk,8)
    bead(group,.947*a,1.074,.391,.179,.171,.136,chalk,6)
    for(let i=0;i<4;i++){
      const p:Vec=[(1.14+i*.113)*a,1.3-i*.05,.231]
      const q:Vec=[(1.21+i*.196)*a,.671-i*.057,.304]
      group.rod(p,q,.099,chalk,4,.032)
    }
    group.rod([1.35*a,.7,.275],[.436*a,.146,.216],.126,chalk,6,.103)
    group.rod([3.78*a,.314,.154],[4.313*a,.213,.112],.117,plaster,6,.041)
  }
  f.copy(group,x,y,z)
}

function portico(m:Fabric,t:Fabric,f:Fabric,x:number,terrain:Relief){
  const base=palaceGround(terrain,x,26)
  const front=19.43
  const height=12.32
  m.box(x,-7,16.4,13.74,7.12,6.86,footing)
  m.box(x,.113,16.4,13.96,.16,7.048,slabs)
  const steps=Math.max(2,Math.ceil((.294-base)/.193))
  const tread=Math.min(.36,6.81/steps)
  for(let j=0;j<steps;j++){
    const v=19.868+(j+.5)*tread
    const rise=.28+(.036+base-.28)*(j+1)/steps
    t.box(x,base-1.16,v,13.617,rise-base+1.16,tread+.013,slabs)
    f.box(x,rise+.002,v,6.1,.013,tread+.007,painted)
  }
  for(const u of [-5.39,-1.894,1.894,5.39]){
    m.box(x+u,.273,front,.881,height-.273,.887,chalk)
    t.box(x+u,.278,front,1.15,.466,1.178,cap)
    t.box(x+u,height-.326,front,1.123,.408,1.127,chalk)
    f.box(x+u,.783,front+.452,.611,10.859,.058,plaster)
    f.box(x+u,.61,front+.709,.256,.119,.28,lamp)
  }
  m.box(x,height,16.76,13.99,.914,7.951,plaster,0,true)
  t.box(x,height+.105,16.73,14.43,.225,8.31,cap,0,true)
  t.box(x,height+.789,16.73,14.465,.268,8.396,chalk,0,true)
  const b=height+.987,v=20.891
  const a:Vec=[x-7.09,b,v],e:Vec=[x+7.09,b,v],p:Vec=[x,b+2.65,v]
  const A:Vec=[x-7.09,b,13.39],E:Vec=[x+7.09,b,13.39],P:Vec=[x,b+2.65,13.39]
  m.triangle(a,e,p,plaster)
  m.quad(a,p,P,A,sand)
  m.quad(e,E,P,p,sand)
  t.rod(a,p,.184,chalk,4)
  t.rod(p,e,.184,chalk,4)
  crest(f,x,b+.042,v+.028)
  for(let k=-1;k<=1;k++){
    const u=x+k*3.586
    arrange(t,u,.261,13.68,1.967,5.137,0)
    detail(f,u,.261,13.68,1.967,5.137,0,true)
    f.box(u,11.995,17.14,.42,.337,.41,lamp,0,true)
  }
  t.cylinder(x,15.624,17.318,.051,4.739,7,lead)
  f.flag(x,18.788,17.318,3.17)
}

/** The north wing stands over an exposed lower level on the descending
 * west side. The rear return and south loggia are asymmetric. */
export function palace(terrain:Relief):Draft{
  return (m,t,f)=>{
    const bay=(x:number,v:number,w:number,d:number,h:number)=>{
      m.box(x,-10,v,w,10,d,footing)
      m.box(x,-.062,v,w,h+.062,d,plaster)
      m.box(x,h-.23,v,w+.664,.434,d+.664,chalk,0,true)
      t.box(x,.018,v,w+.562,.362,d+.562,cap)
      t.box(x,6.187,v,w+.26,.159,d+.26,chalk)
      t.box(x,h-.832,v,w+.241,.226,d+.241,cap)
      hip(m,x,h+.341,v,w+.398,d+.395,Math.min(d*.157,3.24),sand)
    }
    bay(0,4.71,140.8,17.929,12.708)
    bay(55.83,-17.36,29.147,27.216,13.009)
    bay(25.876,-11.391,30.823,16.152,12.194)
    bay(-22.53,-7.52,24.05,9.366,12.217)
    bay(-48.924,-5.086,28.62,4.137,12.21)
    bay(-85.414,4.259,30.095,11.12,6.05)
    bay(76.013,4.35,11.557,10.96,6.027)
    m.box(14.91,13.361,.65,26.66,2.91,13.32,plaster)
    m.box(14.91,16.23,.65,27.067,.443,13.847,chalk)
    for(let j=-4;j<=4;j++)t.box(14.91+j*2.83,14.87,7.341,2.38,1.16,.095,glazing)
    for(const x of [-25.74,25.74])portico(m,t,f,x,terrain)
    // Tall public rooms below, a narrow metal band and short windows above.
    for(let i=-19;i<=19;i++){
      const x=i*3.562
      const hall=Math.abs(Math.abs(x)-25.74)<5.051
      const section=i%5===0||Math.abs(i)===19
      if(!hall){
        arrange(t,x,1.034,13.689,1.687,4.671,0)
        detail(f,x,1.034,13.689,1.687,4.671,0)
      }
      arrange(t,x,8.386,13.689,1.68,2.657,0)
      detail(f,x,8.386,13.689,1.68,2.657,0)
      if(!hall&&section){
        t.box(x-1.557,.388,13.744,.416,11.38,.216,chalk)
        f.box(x-1.557,.411,14.148,.396,.119,.312,lamp)
      }
    }
    const row=(x:number,z:number,width:number,a:number,n:number,lower=false)=>{
      for(let j=0;j<n;j++){
        const k=((j+.5)/n-.5)*width,X=x+Math.cos(a)*k,Z=z+Math.sin(a)*k
        arrange(t,X,1.14,Z,1.623,4.28,a)
        arrange(t,X,8.147,Z,1.574,2.838,a)
        if(lower&&palaceGround(terrain,X,Z)<-3)arrange(t,X,-2.82,Z,1.324,1.676,a)
        detail(f,X,1.14,Z,1.623,4.28,a)
      }
    }
    row(55.91,-30.99,28.5,Math.PI,7,true)
    row(25.87,-19.48,30.61,Math.PI,8,true)
    row(0,-4.282,20.39,Math.PI,5)
    row(-22.51,-12.226,23.02,Math.PI,6,true)
    row(-48.8,-7.177,27.5,Math.PI,7)
    row(70.427,-9.421,43.712,-Math.PI*.5,12,true)
    row(-70.42,4.044,17.3,Math.PI*.5,4)
    for(let i=-4;i<=4;i++){
      const x=-85.59+i*3.018
      arrange(t,x,.957,9.83,1.637,3.66,0)
      arrange(t,x,.957,-1.319,1.637,3.66,Math.PI)
    }
    // Raised garden terraces on the fall toward the stream.
    m.box(32,-10,-27.83,74.08,6.698,20.98,footing)
    m.box(32,-3.31,-27.82,74.26,.237,21.12,slabs)
    // A balustrade runs beside the four descending pools. The water
    // sheets tip over rounded slate sills and land on the tier below.
    const slate=stone(0x3c4743,.223),water:Surface=[8,0x7dafa2,3,0]
    for(const x of [28.08,58.64]){
      for(let j=0;j<=19;j++){
        const z=-36.94-j,level=-3.074-.182*j
        t.box(x,level-1.334,z,.382,1.591,1.027,slate)
        if(j%3===0)f.box(x,level,z,.389,.822,.391,cap)
      }
      t.rod([x,-2.23,-36.97],[x,-5.68,-55.98],.163,chalk,4)
    }
    for(let i=0;i<4;i++){
      const z=-40.55-i*4.46,y=-4.15-i*.821
      m.box(43.36,-10,z,29.758,y+10,4.611,footing)
      t.box(43.36,y-.012,z,29.022,.082,4.139,[8,0x699588,0,0])
      if(i===3)t.box(43.36,y+.017,z-2.151,29.811,.144,.276,chalk)
      else for(const edge of [28.718,58.022])t.box(edge,y+.017,z-2.151,.45,.144,.276,chalk)
      if(i<3){
        t.box(43.36,y-1.01,z-2.15,29.01,1.102,.376,slate)
        const edge:Vec[]=[[28.97,y+.076,z-1.93],[28.97,y+.096,z-2.276],
          [28.97,y-.014,z-2.453],[28.97,y-.203,z-2.511],[28.97,y-.769,z-2.58]]
        const other=([x,h,v]:Vec):Vec=>[x+28.77,h,v]
        for(let k=1;k<edge.length;k++){
          const a=edge[k-1],b=edge[k]
          t.quad(b,a,other(a),other(b),water,28.77,a[1]-b[1],0,b[1]-y)
        }
        t.box(43.36,y+.036,z-2.04,28.777,.05,.33,[8,0x78a59a,0,0])
      }
    }
    m.wash();t.wash()
  }
}
