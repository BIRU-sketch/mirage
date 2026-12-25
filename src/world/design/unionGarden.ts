import {Fabric,TAU,metal,stone,tile,pool,light,silver,grass,pearl,brass,type XZ,type Vec,type Draft} from './fabric.ts'
import {arc,radial} from './radial.ts'
import {hedge,palm,rosette} from './planting.ts'
import {apron,congress,congressY} from '../unionCampus.ts'
import {random} from '../movement.ts'
import type {Relief} from '../geo.ts'
import {stairs} from './stairs.ts'

const y=apron-congressY
const rim=stone(0x3b4241),shell=stone(0xe1d5bb,.672),glint=metal(0xc8ded8,.625)
const blue=pool(0x1b6376),white=light(0xc6e9ff,1.64,.52),sand=tile(0xc8b79f,.94)
const grey=metal(0x343938,.371)

/** Three overlapping reflecting basins with concentric weirs. */
function fountain(m:Fabric,t:Fabric,f:Fabric){
  const z=82.718
  m.cylinder(0,y-.981,z,8.951,1.148,54,rim,blue,17.78)
  m.ring(0,y+.156,z,8.967,.58,.211,54,rim,shell,17.793)
  t.ring(0,y+.329,z,8.451,.087,.147,54,glint,glint,17.296)
  t.ring(0,y+.211,z,8.378,.034,.048,54,white,white,17.211)
  for(let j=0;j<3;j++){
    const v=z+6.02-j*6.616,h=.169+.174*j,r=5.954-j*.979
    m.cylinder(0,y+.164,v,r,h,32,rim,blue)
    t.ring(0,y+.166+h,v,r+.011,.223,.122,32,rim,glint)
    t.ring(0,y+.196+h,v,r-.321,.066,.057,32,white)
    t.cylinder(0,y+h+.165,v,1.856,.127,32,silver,pool(0x498496))
    // Thin streams, crossing over a shallow drop into the pool below.
    for(let k=0;k<12;k++){
      const a=k*TAU/12
      const p=(s:number):[number,number,number]=>{
        const [x,b]=radial(1.39+(r-2.11)*s,a)
        return [x,y+.323+h+(4.287+j*.732)*s*(1-s)-.138*s,v+b]
      }
      f.rod([p(0)[0],y+h+.277,p(0)[2]],p(0),.094,brass)
      for(let n=0;n<5;n++)f.rod(p(n/5),p((n+1)/5),.042,glint)
    }
    t.cylinder(0,y+.16+h,v,.241,.731,9,rim,white)
  }
}

/** 54 member flags follow the ring road. The Ethiopian and AU flags
 * stand over the central promenade. The order is a design choice. */
function banners(t:Fabric,f:Fabric,sign:number){
  for(let j=0;j<27;j++){
    const a=sign*(.327+.02181*j)
    const [x,z]=radial(101.13,a)
    const start=t.data.length
    t.cylinder(0,y-.22,0,.102,10.558,7,silver,brass)
    t.cylinder(0,y-.167,0,.337,.483,8,shell,grey)
    t.rod([0,y+.298,0],[0,y+.617,0],.25,grey,6,.197)
    t.flag(0,y+8.828,0,1.828,sign===1?28+j:27-j)
    t.place(x,0,z,-a,1,start)
    f.dome(x,10.37+y,z,.115,.151,brass,6,3,true)
  }
}
export const forecourt=(terrain:Relief):Draft=>(m,t,f)=>{
  pavilion(m,t,f)
  const grade=(x:number,z:number)=>congress.ground(terrain,x,z)-congressY
  const platform:XZ[]=[[-77,35.819],[69,35.819],[87,47.3],[83,54.12]]
  for(let j=0;j<=30;j++)platform.push(radial(99.71,.996-1.983*j/30))
  platform.push([-81.28,54.19],[-87.3,44.96])
  m.prism(platform,-3.494,3.494+y,foot,sand)
  m.box(0,-1.916,101.11,58.874,1.198,15.275,foot)
  t.box(0,y-.022,103.871,58.766,.042,9.611,sand)
  for(const s of [-1,1]){
    const c=s*Math.PI/2
    arc(m,y-.012,.07,99.22,2.98,.31*s,1.021*s,stone(0x77766e),25)
    const border:XZ[]=[[12.601,56.737],[79.617,56.737]]
    for(let j=0;j<=20;j++)border.push(radial(97.63,.947-j*.03185))
    border.push([26.451,93.811])
    const bed=border.map(([u,z]):XZ=>[u*s,z])
    m.prism(s===1?bed:bed.reverse(),y+.015,.176,shell,grass(0x54772e))
    for(let j=0;j<8;j++){
      const z=58.323+j*5.48
      const x=(13.093+j*1.513)*s
      t.tree(x,y+.109,z,6.064+random(j+514)*1.943,1)
      const u=x+3.329*s
      hedge(t,[x+1.027*s,y+.187,z],[u+1.706*s,y+.187,z],1.443,.71,52+j)
      rosette(f,u,y+.198,z+1.694,.897,.827,9)
      f.cylinder(x-1.422*s,y-.038,z,.129,1.097,7,grey)
      f.cylinder(x-1.422*s,y+.966,z,.142,.161,7,pearl)
    }
    for(let j=0;j<5;j++)palm(t,(29.168+j*6.945)*s,y+.136,64.421+(j%2)*4.897,4.819+2.427*random(j+2))
    for(let j=0;j<5;j++){
      const x=(25.023+j*10.747)*s
      t.box(x,y-.045,48.36,1.939,.058,15.46,tile(0x958775,.827))
      for(const k of [-1,1])t.box(x+.934*k,y+.009,48.36,.038,.016,15.498,silver)
    }
    t.box(46.114*s,y+.008,52.421,70.43,.021,.167,rim)
    t.box(20.183*s,y+.002,77.029,.191,.021,55.327,rim,-s*.293)
    t.cylinder(7.261*s,y-.11,103.476,.111,13.314,8,silver,brass)
    t.flag(7.261*s,y+10.818,103.476,2.973,s>0?55:56)
    banners(t,f,s)
    // Ring walk behind the auditorium, giving way to the natural slope.
    for(let j=0;j<24;j++){
      const a=c+s*(.036+j*.0596),[x,z]=radial(82.614+11.443*random(j*37),a)
      if(Math.abs(x)<11)continue
      const h=grade(x,z)
      t.tree(x,h-.11,z,6.391+random(j+117)*8.964,j%3)
    }
    for(let j=0;j<4;j++){
      const z=4.969+j*8.85,x=(s===1?76.731:106.281)*s
      t.tree(x,grade(x,z)-.14,z,8.338+1.129*j,2)
    }
  }
  // Side threshold and paved walk south of the conference centre.
  m.box(-74.57,-2.786,16.48,7.286,2.803,29.32,sand)
  stairs(t,{from:[-74.314,34.798],to:[-74.314,31.132],base:-1.286,rise:1.303,width:6.117,steps:8})
  t.box(0,y-.055,102.374,24.046,.104,.738,rim)
  for(let j=-5;j<=5;j++)f.cylinder(2.005*j,y+.044,102.35,.132,.745,9,grey,pearl)
  fountain(m,t,f)
}
const foot=stone(0xb5aa99,.466)

/** Open-sided, folded canopy beside the southern conference entrance. */
function pavilion(m:Fabric,t:Fabric,f:Fabric){
  const shade=stone(0xf2ecdd),truss=metal(0xc1c8ca,.368),under=stone(0xb8aba1)
  m.box(-94.087,-5.814,16.619,31.801,4.781,35.816,foot)
  m.box(-94.087,-1.071,16.619,31.873,.112,35.872,sand)
  stairs(t,{from:[-79.833,16.45],to:[-78.156,16.45],base:-.96,rise:.986,width:8.091,steps:6})
  for(let k=0;k<=9;k++){
    const x=-108.913+k*3.289
    const p=(u:number,v:number):Vec=>[x+3.289*u,4.273+.977*Math.sin(u*Math.PI)+2.547*Math.sin(v*Math.PI),.177+v*32.868]
    for(const s of [0,1]){
      t.rod([x,-1.017,p(0,s)[2]],p(0,s),.219,truss,6)
      if(k<9){
        t.rod(p(0,s),p(1,s),.146,truss)
        f.box(x+1.631,4.07,p(0,s)[2],1.917,.067,.183,pearl,0,true)
      }
    }
    for(let j=0;j<10;j++){
      const a=j/10,b=(j+1)/10
      t.rod(p(0,a),p(0,b),.182,truss)
      if(k<9)for(let i=0;i<6;i++){
        const u=i/6,v=(i+1)/6
        m.quad(p(u,a),p(u,b),p(v,b),p(v,a),shade)
        t.quad(p(v,a),p(v,b),p(u,b),p(u,a),under)
      }
    }
  }
  for(let j=0;j<3;j++){
    const x=-102.331+j*7.338
    for(const z of [5.649,11.363,21.784,27.518]){
      f.box(x,-.971,z,3.419,.721,1.587,foot)
      f.box(x,-.263,z,3.503,.072,1.747,shell,0,true)
      for(let i=-1;i<=1;i++)f.cylinder(x+i*1.119,-.207,z,.181,.414,8,grey,brass)
    }
  }
}
