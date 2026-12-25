import {court} from './court.ts'
import {type Relief} from '../geo.ts'
import {bays,parkingAt,parkingRing,courtOrigin,arenaWalks,practiceLot} from '../arenasite.ts'
import {stadiumRadius} from '../arena.ts'
import {random} from '../movement.ts'
import {Fabric,type Draft,type Vec,type XZ,type Surface,stone,paint,metal,light,screen,tile,grass,ivory,brass,slate,iron,teal,silver,pearl,circle,rounded} from './fabric.ts'
import {drape,path} from './landscape.ts'
import {taxiRank} from './taxiRank.ts'
import {rosette} from './planting.ts'

const white=paint(0xeee6c9),kerb=stone(0xc7bba7),lamp=light(0xffdfab,2.19)
const verdigris=metal(0x24524e,.32),pale=metal(0xd4d2c1)
const terrace=tile(0xc7b6a1,.83),brick=tile(0xb88768,.55)

function courts(m:Fabric,t:Fabric,f:Fabric){
  m.prism(rounded(0,0,99.2,58.54,2.6),-2.6,2.6,slate,terrace)
  court(m,t,f,'football',-32,-3.4,23,40,28.6,45)
  court(m,t,f,'basketball',-5,-3.4,15,28,21.6,36.54)
  for(const x of [17,35])court(m,t,f,'tennis',x,-3.4,10.97,23.77,17.7,36.54)
  for(const x of [-47,-17,7,45]){
    for(let j=-5;j<=5;j++)t.box(x,.01,j*4.4-3.4,.12,3.9,.12,verdigris)
    t.box(x,3.9,-3.4,.091,.13,44.34,verdigris)
    for(let j=0;j<3;j++)f.box(x,.68+j,-3.4,.071,.046,44.34,verdigris)
  }
  for(const x of [-33,-4,28]){
    for(let j=0;j<4;j++)t.box(x,.01+j*.392,21.66+j*.89,19.5,.559,.91,j%2?pale:verdigris)
    m.box(x,4.38,23.99,20.78,.397,6.31,pale,0,true)
    t.box(x,4.78,23.99,20.21,.13,6.02,paint(0x295168,4))
    for(const j of [-8,0,8])t.box(x+j,-.08,26.15,.23,4.54,.233,verdigris)
  }
  for(const side of [-1,1])for(const x of [-47,-17,7,45]){
    t.rod([x,0,side*21],[x,11,side*21],.227,silver,5,.139)
    t.box(x,10.78,side*21,2.4,.61,.55,lamp)
  }
}

export const practice:Draft=courts

const north:XZ[]=[[-487,-3775],[-477,-3786],[-446,-3798],[-427,-3804],[-405,-3812],[-394,-3824],[-328,-3747],[-280,-3697],[-245,-3658],[-252,-3650],[-286,-3684],[-300,-3692],[-326,-3724],[-379,-3786],[-411,-3799],[-441,-3797]]
const west:XZ[]=[[-537,-3656],[-511,-3676],[-498,-3654],[-487,-3627],[-467,-3603],[-435,-3590],[-429,-3559],[-501,-3559],[-508,-3598],[-512,-3631]]
const lawn=grass(0x657438)
const arcs=[
  [-403,-3812,-386,-3797,3],[-383,-3788,-303,-3703,9],[-286,-3691,-256,-3661,4],
  [-274,-3689,-232,-3642,6],[-258,-3655,-288,-3689,5],
  [-450,-3798,-397,-3815,6],[-488,-3775,-460,-3787,4],
  [-528,-3657,-502,-3614,6],[-499,-3604,-466,-3581,4],
  [-506,-3581,-503,-3565,3],[-496,-3575,-441,-3574,7],
  [-450,-3574,-440,-3575,2],[-435,-3596,-460,-3605,4],
  [-380,-3564,-319,-3569,7],[-303,-3585,-278,-3606,4],
  [-254,-3539,-212,-3578,5],[-374,-3791,-310,-3717,8],
  [-534,-3717,-563,-3711,3],[-569,-3749,-524,-3760,5],
]
const trees:XZ[]=[]
for(const [i,[ax,az,bx,bz,count]] of arcs.entries())for(let j=0;j<count;j++){
  const x=ax+(bx-ax)*j/(count-1)+1.84*(random(314*i+j)-.5)
  const z=az+(bz-az)*j/(count-1)+1.78*(random(162*i+j)-.5)
  if(stadiumRadius(x,z)<74.8||practiceLot(x,z,1)||bays.some(b=>(b.x-x)**2+(b.z-z)**2<4**2))continue
  if(trees.some(([a,b])=>(a-x)**2+(b-z)**2<6.4**2))continue
  trees.push([x,z])
}
export function arenaTrees(terrain:Relief){
  return new Float32Array(trees.flatMap(([x,z],i)=>[x,terrain.at(x,z)+.09,z,4*(6+Math.floor(random(i+26)*8))+((i%9===1)?1:i%2+2)]))
}

function carPark(m:Fabric,t:Fabric,f:Fabric,terrain:Relief){
  drape(m,terrain,parkingRing,tile(0x565658,-1.83),.138)
  for(const {u,v} of bays){
    const at=(a:number,b:number):Vec=>{
      const [x,z]=parkingAt(a,b)
      return [x,terrain.at(x,z)+.187,z]
    }
    t.quad(at(u-1.447,v-2.68),at(u-1.447,v+2.68),at(u-1.33,v+2.68),at(u-1.33,v-2.68),white)
    const [x,z]=parkingAt(u,v-2.38)
    f.box(x,terrain.at(x,z)+.16,z,1.45,.13,.21,kerb,-16*Math.PI/180)
  }
  for(const [v,start,end] of [[-23,-39,38],[-11,-34,34],[8,-27,23],[27,-19,3],[46,-11,4]]){
    const length=end-start
    for(let j=0;j<length;j+=11){
      const len=Math.min(length-j,10.9)
      if(len<3.1)continue
      const [x,z]=parkingAt(start+j+len/2,v)
      const y=terrain.at(x,z)
      const a=-16*Math.PI/180
      t.box(x,y+3.52,z,len,.24,5.5,pale,a,true)
      t.box(x,y+3.761,z,len-.26,.08,5.2,paint(0x243843,4),a)
      for(const side of [-1,1]){
        const [px,pz]=parkingAt(start+j+len/2+side*(len/2-.18),v-2.38)
        t.box(px,y-.71,pz,.146,4.31,.14,silver,a)
      }
      f.box(x,y+3.49,z,len*.629,.069,.14,lamp,a,true)
    }
  }
}

function kiosk(t:Fabric,f:Fabric,x:number,y:number,z:number,a:number,id:number){
  const stand=new Fabric()
  stand.box(0,-.35,0,5.4,3.28,3.77,verdigris)
  stand.box(0,.68,1.84,4.37,1.61,.21,teal)
  stand.box(0,.8,2.03,4.96,.13,.61,kerb)
  stand.box(0,2.95,0,6.08,.18,4.86,pale,0,true)
  stand.box(0,2.39,2.27,6.01,.57,.21,brass)
  stand.sign(0,2.443,2.4,4.54,.48,screen(id))
  t.copy(stand,x,y,z,a)
  const detail=new Fabric()
  for(let j=-2;j<=2;j++){
    detail.box(j*.91,1.001,2.01,.062,1.33,.061,silver)
    detail.cylinder(.92*j+.29,.863,2.21,.082,.204,7,ivory)
  }
  f.copy(detail,x,y,z,a)
}

export function approach(terrain:Relief):Draft{
  return (m,t,f)=>{
    carPark(m,t,f,terrain)
    taxiRank(m,t,f,terrain)
    drape(m,terrain,west,lawn,.105)
    drape(m,terrain,north,lawn,.105)
    for(const line of arenaWalks)drape(m,terrain,path(line,4.63),terrace,.19)
    for(const [x,z,r] of [[-467,-3576,7.33],[-491,-3582,6.92],[-445,-3575,4.71],[-409,-3805,7],[-333,-3741,5],[-291,-3692,5]]){
      const y=terrain.at(x,z)
      drape(m,terrain,circle(x,z,r,r,24),brick,.219)
      t.cylinder(x,y-.18,z,r*.51,.92,17,kerb,grass(0x586c37))
      t.ring(x,y+.65,z,r*.537,.26,.16,19,brass)
      for(let i=0;i<7;i++){
        const a=Math.PI*2*i/7
        rosette(f,x+Math.cos(a)*r*.33,y+.7,z+Math.sin(a)*r*.33,1.1,1.12,i%3+9)
      }
    }
    for(const [x,z] of trees){
      const y=terrain.at(x,z)
      t.cylinder(x,y-.12,z,1.61,.44,8,kerb,lawn)
    }
    for(const [i,[x,z]] of [[-484,-3604],[-469,-3595],[-453,-3589],[-435,-3585],[-426,-3571],[-499,-3623],[-514,-3640],
      [-483,-3769],[-445,-3794],[-410,-3797],[-391,-3785],[-373,-3768],[-353,-3747],[-334,-3726],
      [-315,-3707],[-294,-3684],[-274,-3666],[-355,-3573],[-320,-3578],[-300,-3598]].entries()){
      const y=terrain.at(x,z)
      t.rod([x,y,z],[x,y+6.33,z],.206,iron,5,.115)
      t.cylinder(x,y+6.17,z,.58,.154,8,lamp,lamp)
      t.cylinder(x,y+6.32,z,.68,.096,8,verdigris)
      if(i%3===0){
        t.box(x-.512,y+2.26,z,.833,2.21,.1,verdigris)
        f.sign(x-.512,y+2.27,z+.053,.818,2.16,screen(41),0,true)
      }
    }
    for(const [x,z,a,id] of [[-457,-3574,-.07,16],[-475,-3574,.16,17],[-413,-3802,0,20],[-330,-3736,2.2,18]]){
      kiosk(t,f,x,terrain.at(x,z)+.12,z,a,id)
    }
  }
}
