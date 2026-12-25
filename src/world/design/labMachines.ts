import {Fabric,TAU,metal,light,paint,brass,iron,screen,stone,type Vec} from './fabric.ts'
import {plinth,plaster,steel,ink,cool,graphite} from './exhibitBay.ts'
import {crystal} from './exhibition.ts'
import {illustration} from './lantern.ts'

const orange=metal(0xf07b20,.32),ceramic=metal(0xe8eceb,.45),blue=metal(0x2a6094,.302)
const inside=paint(0x111929),sand=light(0xffb457,1.842,.731),pulse=light(0x49cbed,1.56,.846)
const pi=Math.PI

/** Two articulated manipulators arrange a sculpture on a shared dais. */
export function manipulators(m:Fabric){
  plinth(m,0,0,10.31,3.627,.446,plaster)
  m.cylinder(0,.437,0,1.123,.623,20,graphite,steel)
  m.ring(0,1.063,0,.922,.078,.017,20,cool)
  for(let i=0;i<7;i++){
    const t=TAU*i/7,x=.422*Math.sin(t),z=.422*Math.cos(t)
    m.box(x,1.064,z,.381,.622+.517*Math.sin(t+.437),.346,i%2?blue:brass,t)
  }
  for(const side of [-1,1]){
    const s=side
    const skin=s===1?ceramic:orange
    const joints:Vec[]=[[3.376*s,.817,0],[3.126*s,1.316,.036],[3.466*s,3.452+.438*s,.038],[1.424*s,2.897+.551*s,.006],[.81*s,2.414+.447*s,.08]]
    const x=3.376*s
    m.cylinder(x,.444,0,.898,.163,16,graphite)
    m.cylinder(x,.59,0,.672,.231,16,skin)
    m.cylinder(x,.823,0,.721,.071,16,pulse)
    for(let i=1;i<joints.length;i++){
      const [a,y,z]=joints[i]
      const r=.422-i*.062
      m.rod(joints[i-1],joints[i],r*1.745,skin,8,r*1.43)
      m.rod([a,y,z-r*1.141],[a,y,z+r*1.141],r*2,graphite,14,r*2,true)
      for(const s of [-1,1]){
        m.rod([a,y,z+r*s],[a,y,z+r*1.351*s],r*1.527,skin,14,r*1.488,true)
        m.rod([a,y,z+r*1.321*s],[a,y,z+r*1.408*s],r*.933,steel,10,r*.936,true)
      }
      const [b,h,t]=joints[i-1]
      if(i>1)m.rod([b,h,t-.31],[a,y,z-.266],.078,ink,6)
    }
    const [u,y,z]=joints[4]
    m.rod([u,y,z],[u-.243*s,y-.177,z],.138,steel,8,.091,true)
    for(const k of [-1,1]){
      m.rod([u-.239*s,y-.176,z],[u-.293*s,y-.216,z+.158*k],.063,graphite)
      m.rod([u-.293*s,y-.216,z+.158*k],[u-.371*s,y-.422,z+.144*k],.064,steel)
    }
  }
}

export function synapses(m:Fabric){
  plinth(m,0,0,10.674,3.363,.391,graphite)
  const node=(x:number,i:number):Vec=>[x*1.746,2.474+.478*i,Math.sin(i*2.711+x)*.466]
  for(let x=-2;x<=2;x++){
    const count=4-Math.abs(x)
    for(let i=-count;i<=count;i++){
      const p=node(x,i)
      m.dome(...p,.117,.117,(x+i)%3===1?sand:pulse,8,4,true)
      if(x<2){
        const n=4-Math.abs(x+1)
        for(let j=-n;j<=n;j++)if(Math.abs(i-j)<2.73)m.rod(p,node(x+1,j),.016,(x+j)%4?blue:cool)
      }
    }
    const [a,,z]=node(x,-count)
    m.rod([a,.373,z],node(x,-count),.044,steel)
    m.cylinder(a,.401,z,.179,.127,8,ink)
  }
  m.box(0,.401,.978,8.324,.04,.041,cool)
}

export function electronics(m:Fabric){
  plinth(m,0,0,11.275,4.017,.854,graphite)
  for(let j=-2;j<=2;j++){
    const x=j*2.113
    m.box(x,.851,0,1.43,.147,2.743,inside)
    m.box(x,.981,0,1.197,.062,2.566,metal(0x26564d))
    for(let n=-3;n<=3;n++){
      m.box(x+.317,1.037,n*.342,.283,.166,.221,ink)
      m.box(x+.258,1.201,n*.342,.071,.022,.092,sand)
      m.box(x-.213,1.036,n*.342,.424,.032,.077,brass)
    }
    m.box(x-.177,1.059,.219,.608,.147,.573,graphite)
    m.box(x-.177,1.206,.219,.419,.017,.408,ceramic)
    m.cylinder(x-.156,1.059,-.651,.306,.347,12,steel,graphite)
    for(let k=0;k<4;k++)m.box(x-.161,1.396,-.649,.552,.025,.056,ceramic,pi*k/4)
    m.box(x,.866,-1.379,1.729,1.631,.166,ink)
    m.sign(x,.915,-1.286,1.617,1.511,illustration([5,4,15,14,2][j+2],.379))
  }
}
export function printLab(m:Fabric){
  for(let i=-1;i<=1;i++){
    const x=i*3.883
    plinth(m,x,.019,2.842,2.896,.681,steel)
    m.box(x,.681,.012,2.34,.117,2.341,graphite)
    for(const s of [-1,1]){
      for(const d of [-1,1])m.box(x+1.186*s,.679,1.181*d,.111,2.874,.111,steel)
      m.box(x+1.154*s,3.417,0,.083,.044,2.222,cool,0,true)
    }
    m.box(x,3.529,0,2.497,.172,2.506,graphite,0,true)
    const steps=26+(i+1)*7
    for(let j=0;j<steps;j++){
      const y=.801+j*.043,r=.358+.146*Math.cos(.214*j+i*.529)
      m.box(x,y,0,r*2,.041,r*2,i===1?plaster:i===-1?orange:blue,j*.053)
    }
    m.box(x,1.192+.043*steps,0,2.289,.113,.227,graphite)
    m.rod([x,.812+.043*steps,0],[x,1.331+.043*steps,0],.077,steel,8,.349,true)
    m.cylinder(x,1.012+.043*steps,0,.198,.036,9,sand)
    m.sign(x,.758,1.203,2.315,2.778,crystal)
  }
}
