import {Fabric,grass,stone,metal,light,pool,tile,iron,type Surface,type XZ,type Draft,rectangle,TAU} from './fabric.ts'
import {palm,rosette,hedge} from './planting.ts'
import {drape,path} from './landscape.ts'
import {onSite,court,axis,pools,clearPalace} from '../jubilee.ts'
import {random} from '../movement.ts'
import {radians,type Relief} from '../geo.ts'

const basalt=stone(0x7c705f,.32),rim=stone(0xd6ccae)
const sand=tile(0xc8b596,.9),pave=tile(0xb9ad9a,1.08),copper=metal(0x766248,.32)
const lawn=grass(0x576d31),glow=light(0xffd29a,1.5,.029)
const angle=court[2]*radians

export const imperialGarden=(terrain:Relief):Draft=>(m,t,f)=>{
  const y=(u:number,v:number)=>terrain.at(...onSite(u,v))
  const ground=(dest:Fabric,ring:XZ[],surface:Surface,lift:number)=>
    drape(dest,terrain,ring.map(([u,v])=>onSite(u,v)),surface,lift)
  const walk=(points:XZ[],width:number,s:Surface=pave,lift=.148)=>
    ground(t,path(points,width),s,lift)
  const plant=(u:number,v:number,h:number,seed:number)=>{
    const [x,z]=onSite(u,v)
    palm(t,x,y(u,v)-.042,z,h)
    const bed=new Fabric(),a=y(u,v)
    const r=.888+random(seed+710)*.218
    bed.cylinder(0,-.53,0,r,.926,10,rim)
    bed.cylinder(0,.392,0,r-.12,.028,10,grass(0x4b5320))
    for(let j=0;j<5;j++){
      const theta=j*TAU/5
      rosette(f,x+Math.cos(theta)*r*.62,a+.398,z+Math.sin(theta)*r*.62,.511,.591+random(seed+j)*.312,10)
    }
    t.copy(bed,x,a,z)
  }
  const bollard=(u:number,v:number)=>{
    const [x,z]=onSite(u,v),a=y(u,v)
    t.cylinder(x,a-.16,z,.14,.977,6,iron)
    f.cylinder(x,a+.816,z,.137,.216,6,glow)
    f.cylinder(x,a+1.032,z,.182,.077,7,copper)
  }
  const hedgeLine=(u:number,v:number,endU:number,endV:number,h:number,seed:number,color?:number,w=.712)=>{
    const [x,z]=onSite(u,v),[a,b]=onSite(endU,endV)
    hedge(t,[x,y(u,v),z],[a,y(endU,endV),b],w,h,seed,color)
  }
  // Broad lawns between the existing service loops. Leave the three
  // north/south cross drives exposed at v=34, 84 and 175 metres.
  const turf=grass(0x435d24)
  for(const [u,v,w,d] of [
    [-53.65,58.825,32.19,42.527],[-21,58.805,21.72,42.545],
    [34.928,58.8,76.162,42.53],[-25.52,139.6,44.238,99.5],
  ])ground(m,rectangle(u,v,w,d,0),turf,.057)
  for(const sign of [-1,1]){
    const u=axis+sign*4.08
    for(const [v,d] of [[39.12,9.94],[53.08,11.737],[69.21,8.886]]){
      hedgeLine(u,v,u,v+d,.69,sign*77+v,sign===1?0x626e20:0x576e1f)
    }
    hedgeLine(28+sign*4.41,39,28+sign*4.41,46.177,.669,sign*49,0x486628)
    hedgeLine(28+sign*4.41,68,28+sign*4.41,78.356,.647,sign*139,0x597222)
    for(let j=0;j<4;j++){
      const u=28+sign*14.736,v=42+j*10.25
      ground(t,rectangle(u,v,4.86,6.78,0),[4,j%2?0xb75267:0xd5a148,1,0],.121)
    }
    hedgeLine(axis+sign*15.3,117,axis+sign*15.3,169.51,.717,52*sign,0x4d5a23)
    hedgeLine(axis+sign*5.91,126.782,axis+sign*5.91,168.19,.44,73*sign,0xb66153,.956)
  }
  // The shaded arcade at the pavilion uses a lighter paving than
  // the garden paths. Four low beds leave a cross-shaped entry.
  walk([[4,57],[19,57]],3.67)
  walk([[37,57],[67,57]],3.67)
  for(const a of [-1,1])for(const b of [-1,1]){
    const u=28+a*7.89
    hedgeLine(u,57+9*b,u,57+15.92*b,.773,a+b*37,0x516829)
    hedgeLine(u,57+9*b,u+3.2*a,57+9*b,.787,a*21+b*731)
  }
  // Formal court, trimmed inside the north-south drive. Side grass
  // panels follow the DEM on the approach to the two entrances.
  ground(m,rectangle(0,20.9,142.5,14,0),pave,.076)
  for(const side of [-1,1]){
    const center=side*25.74
    for(const sign of [-1,1]){
      const u=center+sign*11.816
      const line:XZ[]=[[u-sign*3.445,14.13],[u+sign*8.321,14.04],[u+sign*8.321,21.76],
        [u+sign*4.29,21.44],[u+sign*.31,20.55],[u-sign*2.23,18.31]]
      ground(t,line,lawn,.153)
      plant(u+sign*3.2,17.92,9.45,1311+side*27+sign*5321)
      bollard(u-sign*2.07,20.54)
    }
    for(const u of [54,62]){
      plant(side*u,18.76,9.46+.148*(u-55),5910+side*u)
    }
  }
  // A tapered alley and small side paths meet the existing carriageway.
  walk([[axis,36.23],[axis,69],[axis+1,79.5]],5.12)
  for(const s of [-1,1]){
    const x=axis+s*(s===-1?5.979:9.6)
    walk([[axis,51],[x,51],[x,67],[axis,67]],2.69,sand,.184)
    for(let j=0;j<3;j++)bollard(axis+s*3.4,45+j*12.34)
  }
  ground(m,rectangle(axis,136.1,40.14,88.1,0),lawn,.092)
  ground(t,rectangle(axis,106.4,35.63,14.17,0),sand,.151)
  walk([[axis,87],[axis,99.3]],6.29)
  walk([[axis,113.51],[axis,176.86]],10.42,sand,.178)
  walk([[axis-19,175],[axis+19,175]],5.47,pave,.191)
  walk([[axis,176],[axis,205.3]],4.58,pave,.194)
  for(const sign of [-1,1]){
    const u=axis+sign*18.112
    walk([[u,98.66],[u,175.55]],2.69)
    plant(u+sign*3.28,116.7,12.65,6357+sign*762)
    plant(u+sign*3.06,154.5,14.27,5113+sign*117)
    for(let i=0;i<=7;i++)bollard(u-sign*1.85,103+i*9.9)
    for(let j=0;j<4;j++)plant(axis+sign*5.8,43+j*9.16,8.188+1.7*random(631*sign+j),233+sign*(51+j))
  }
  for(const basin of pools){
    const {u,v,w,d,y,heads}=basin
    const [x,z]=onSite(u,v)
    const bed=new Fabric(),trim=new Fabric()
    bed.box(0,-1.73,0,w+.817,1.56,d+.817,basalt)
    bed.box(0,-.17,0,w,.17,d,pool(0x487a73))
    for(const s of [-1,1]){
      bed.box(s*(w*.5+.193),-.224,0,.482,.315,d+.895,rim)
      bed.box(0,-.221,s*(d*.5+.212),w-.044,.315,.477,rim)
      trim.box(s*(w*.5+.016),-.046,0,.094,.11,d,copper)
    }
    if(d>20)trim.box(0,-.04,0,.221,.092,d,copper)
    for(const z0 of heads){
      trim.cylinder(0,-.061,z0,.62,.26,12,basalt)
      trim.cylinder(0,.197,z0,.412,.22,12,copper)
      trim.cylinder(0,.416,z0,.332,.078,12,glow)
    }
    m.copy(bed,x,y,z,angle)
    t.copy(trim,x,y,z,angle)
  }
  // Northern garden pavilion. Handrails and planting appear at a shorter range.
  const [X,Z]=onSite(28,57),Y=terrain.at(X,Z)
  m.cylinder(X,Y-1.58,Z,8.72,2.137,24,basalt,sand)
  m.cylinder(X,Y+6.767,Z,8.164,.636,24,rim)
  m.dome(X,Y+7.337,Z,6.928,2.941,sand,20,5)
  t.cylinder(X,Y+10.223,Z,.354,.785,8,copper)
  for(let j=0;j<16;j++){
    const a=j*TAU/16,x=X+7.21*Math.cos(a),z=Z+7.21*Math.sin(a)
    t.cylinder(x,Y+.551,z,.309,6.226,8,rim)
    f.cylinder(x,Y+.538,z,.454,.379,8,basalt)
    f.cylinder(x,Y+6.328,z,.483,.482,8,rim)
    if(j%2===0)rosette(f,x+2*Math.cos(a),terrain.at(x+2*Math.cos(a),z+2*Math.sin(a)),z+2*Math.sin(a),.886,1.316,13)
  }
  for(let j=1;j<=6;j++){
    const r=8.72+.308*j
    const [a,b]=onSite(28,57-r+.18)
    t.box(a,Y-1.051,b,5.62,1.616-j*.146,.342,sand,angle)
  }
  walk([[28,36.88],[28,46.51]],5.47)
  walk([[28,67.27],[28,79]],4.97)
}
export function palaceTrees(terrain:Relief){
  const trees:number[]=[]
  for(const s of [-1,1]){
    for(const u of [axis+(s>0?12.43:-16.61),28+12.77*s]){
      for(let i=0;i<5;i++){
        const [x,z]=onSite(u+random(i*37+u)*1.221,40+i*8.03)
        trees.push(x,terrain.at(x,z),z,(23+Math.round(random(i+u)*16))*4+(i===3?2:0))
      }
    }
    for(let i=0;i<12;i++){
      const [x,z]=onSite(axis+s*(25.45+random(i+292)*3.26),92.97+i*7.34)
      trees.push(x,terrain.at(x,z),z,(21+Math.round(random(i+s)*13))*4+(i%3===0?3:1))
    }
  }
  for(let j=0;j<29;j++){
    const [x,z]=onSite(-64+Math.floor(j/5)*24+3.73*random(j+2),39+9.84*(j%5)+3.41*random(j+18))
    if(clearPalace(x,z))continue
    trees.push(x,terrain.at(x,z),z,(17+Math.round(random(j+900)*21))*4+(j%5===3?2:1))
  }
  return new Float32Array(trees)
}
