import {Fabric,TAU,stone,metal,paint,tile,light,screen,brass,iron,silver,type Surface,type Vec} from './fabric.ts'
import {ink,steel,cool,plinth,plaster,graphite} from './exhibitBay.ts'
import {illustration} from './lantern.ts'
import {random} from '../movement.ts'

const concrete=stone(0xcac9bb,.189),grit=stone(0x9e917f,.169),tower=metal(0x9ca4a4)
const moving:Surface=[5,0xe8f8f3,-25,0],lake:Surface=[5,0x137792,-26,0]
const cypress=paint(0x426437),fields=[0x667e39,0x708344,0x657439,0x657738,0x6d7d41,0x647634].map(h=>paint(h))

/** A pair of stepped contours follows the downstream channel. */
function banks(m:Fabric){
  const n=29
  for(const s of [-1,1]){
    const point=(i:number,j:number):Vec=>{
      const z=-2.97+5.94*i/n
      const blend=j/13
      const inlet=z<-.54?5.83+.443*Math.sin(z*2.33+s):z<.913?5.423:2.188+1.121*Math.cos(z*1.25)
      const x=s*(inlet+(7.771-inlet)*blend)
      const slope=(1.714-.171*z+.334*Math.sin(x*1.66+1.131*z)+.431*Math.sin(x*.95-2*z))
      const y=.692+Math.min(1.71,(z<-.55?1.082:0)+blend*slope)
      return [x,y,z]
    }
    for(let i=0;i<n;i++){
      for(let j=0;j<13;j++){
        const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1)
        const mat=fields[Math.floor(random(i*1397+j*3577+s)*fields.length)]
        if(s>0){m.triangle(a,b,d,mat);m.triangle(b,c,d,mat)}
        else{m.triangle(b,a,d,mat);m.triangle(c,b,d,mat)}
        if(j===12||i===0||i===n-1){
          const edge=(p:Vec,q:Vec)=>m.quad([p[0],.681,p[2]],p,q,[q[0],.681,q[2]],grit)
          if(j===12)s>0?edge(d,c):edge(c,d)
          if(i===0)s>0?edge(a,d):edge(d,a)
          if(i===n-1)s>0?edge(c,b):edge(b,c)
        }
        if(j>5&&random(i*134+j+s)>.737)m.rod(a,[a[0],a[1]+.175+random(j*389+i)*.231,a[2]],.136,cypress,5,.009)
      }
    }
  }
}

export function modelDam(m:Fabric){
  plinth(m,0,0,15.914,6.396,.714,steel)
  m.box(0,.713,1.257,11.351,.097,3.416,lake)
  m.box(0,.711,-1.844,12.127,1.038,2.259,lake)
  banks(m)
  m.box(0,.726,-.559,13.167,1.539,.609,concrete)
  m.box(0,2.264,-.542,13.341,.044,.564,grit)
  // The lower overflow in the middle and the generating halls either
  // side read at model scale from the public aerial photographs.
  m.box(0,.713,.094,3.507,.272,1.372,grit)
  for(let j=0;j<18;j++){
    const z=-.29+j*.057,y=2.126-j*.077
    m.box(0,.736,z,3.079,y-.746,.071,concrete)
  }
  for(let j=0;j<15;j++){
    const x=(j-7)*.192
    const a:Vec=[x-.0966,2.335,-.41],b:Vec=[x+.0966,2.335,-.41]
    const d:Vec=[x-.0966,.907,1.045],c:Vec=[x+.0966,.907,1.045]
    m.quad(a,d,c,b,moving,1,1,.037*j)
    const y=.807+.012*Math.sin(j*1.71)
    m.quad(d,[x-.104,y,1.537],[x+.101,y,1.537],c,moving,1,1,.035*j)
  }
  for(const side of [-1,1]){
    const n=side===1?8:5
    const count=n*.448
    const x=(1.826+count*.5)*side
    m.box(x,.746,.291,count+.203,.594,1.079,concrete)
    m.box(x,1.259,.277,count+.251,.099,1.101,grit)
    m.box(x,.803,1.036,count+.248,.105,.466,concrete)
    m.box(x,2.305,-.561,count+.763,.043,.151,plaster)
    for(let j=0;j<n;j++){
      const u=(2.054+j*.448)*side
      m.rod([u,1.93,-.391],[u,1.123,.256],.192,ink,8)
      m.box(u,.912,.835,.315,.217,.037,graphite)
      m.box(u,1.256,.83,.398,.098,.084,grit)
      m.cylinder(u,1.352,.312,.129,.094,9,steel)
      m.cylinder(u,1.436,.312,.096,.044,9,metal(0x327998))
      m.box(u-.198,1.324,.732,.028,.354,.033,iron)
    }
    m.box(x,1.677,.732,count+.118,.031,.059,iron)
    m.box(1.61*side,.76,.241,.175,1.146,1.809,concrete)
    m.box(1.55*side,1.966,-.497,.312,.653,.735,grit)
    m.box(1.55*side,2.59,-.493,.434,.096,.831,concrete)
    m.box(1.56*side,2.412,-.091,.204,.092,.043,ink)
    for(let j=0;j<9;j++){
      const x=(1.794+j*.543)*side
      m.box(x,1.146,-.243,.096,1.177,.167,grit)
    }
  }
  m.sign(0,.193,3.204,1.753,.442,screen(217,.58))
}

export function pylon(m:Fabric,x:number,z:number,h:number){
  const k=m.data.length
  const corner=(i:number,s:number,d:number):Vec=>{
    const w=.631-i*.079
    return [w*s,i*.497,w*d]
  }
  for(const s of [-1,1]){
    for(const d of [-1,1]){
      m.rod(corner(0,s,d),corner(6,s,d),.063,steel,4,.039)
      for(let i=0;i<6;i++){
        const a=corner(i,s,d)
        m.rod(a,corner(i+1,-s,d),.029,tower)
        m.rod(a,corner(i+1,s,-d),.029,tower)
        if(s===1)m.rod(a,corner(i,-s,d),.031,tower)
        if(d===1)m.rod(a,corner(i,s,-d),.031,tower)
      }
    }
    for(let j=0;j<3;j++){
      const y=2.779+.593*j,r=j===0?1.598:j===1?1.122:1.446
      m.rod([0,y,0],[s*r,y+.386,0],.077,tower)
      m.rod([0,y+.408,0],[s*r,y+.386,0],.063,tower)
      m.rod([s*r,y+.401,0],[s*r,y+.091,0],.046,graphite)
      for(let k=0;k<4;k++)m.cylinder(s*r,y+.109+k*.063,0,.058,.037,6,plaster)
    }
  }
  m.cylinder(0,2.673,0,.112,1.811,6,steel)
  m.place(x,.216,z,0,h/4.5,k)
}

export function transmission(m:Fabric){
  plinth(m,0,0,14.57,3.746,.237,plaster)
  for(let j=-1;j<=1;j++){
    const k=m.data.length
    pylon(m,0,0,4.22)
    m.place(j*5.474,0,0,Math.PI/2,1,k)
    if(j===1)continue
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const z=s*(i===0?1.598:i===1?1.122:1.446)*.938
      const y=.216+(2.87+i*.593)*.938
      const p=(t:number):Vec=>[(j+t)*5.474,y-1.058*t*(1-t),z]
      for(let k=0;k<12;k++)m.rod(p(k/12),p((k+1)/12),.022,cool)
    }
  }
}

export function waterWheel(m:Fabric){
  plinth(m,0,.051,6.519,4.031,.311,steel)
  const metalBlue=metal(0x356071,.51),shine=metal(0xced6d9,.509)
  for(const x of [-2.023,2.023]){
    m.box(x,.297,0,.532,1.742,.677,graphite)
    m.rod([x,2.159,-.198],[x,2.159,.244],.86,shine,16,.769,true)
  }
  m.rod([-2.229,2.113,0],[2.249,2.113,0],.611,graphite,20,.611,true)
  for(const s of [-1,1]){
    const x=1.266*s
    m.rod([x,2.115,0],[x+.123,2.115,0],3.359,metalBlue,42,3.311,true)
    m.rod([x-.013,2.115,0],[x+.136,2.115,0],2.915,shine,42,2.915,true)
  }
  for(let j=0;j<19;j++){
    const p=(t:number,k:number):Vec=>{
      const a=TAU*j/19+t*.519+k*.184,r=1.158+.484*k
      return [(t-.5)*2.501,r*Math.sin(a)+2.115,r*Math.cos(a)]
    }
    for(let i=0;i<7;i++){
      const a=i/7,b=(i+1)/7
      m.quad(p(a,0),p(a,1),p(b,1),p(b,0),shine)
      m.quad(p(a,0),p(b,0),p(b,1),p(a,1),metalBlue)
      m.rod(p(a,1),p(b,1),.027,brass)
    }
  }
}
export function energyArray(m:Fabric){
  plinth(m,0,0,12.473,4.347,.552,graphite)
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
    const k=m.data.length
    m.rod([0,0,0],[0,.491,-.179],.083,steel)
    m.rod([0,0,0],[0,.732,-.476],.093,steel)
    const p=(x:number,v:number):Vec=>[x,.274+.57*v,.529-1.084*v]
    m.quad(p(-1.086,0),p(1.086,0),p(1.086,1),p(-1.086,1),metal(0x193859,.7))
    m.quad(p(-1.086,1),p(1.086,1),p(1.086,0),p(-1.086,0),steel)
    for(let n=0;n<=8;n++)m.rod(p(-1.087+n*.272,0),p(-1.087+n*.272,1),n%8===0?.043:.013,steel)
    for(let n=0;n<=4;n++)m.rod(p(-1.087,n/4),p(1.087,n/4),n%4===0?.043:.013,steel)
    m.place(i*2.362,.552,j*1.319,0,1,k)
  }
}
