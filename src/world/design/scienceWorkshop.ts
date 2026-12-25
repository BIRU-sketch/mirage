import {Fabric,TAU,metal,timber,stone,paint,light,brass,ivory,screen,iron,silver} from './fabric.ts'
import {arc,radial,panorama} from './radial.ts'
import {hangingSign,spot,counter,deskKit,soft,task,dark} from './offices.ts'
import {bays} from '../labPlan.ts'
import {inBay,graphite,steel,plaster,ink,plinth,interfaceStand,cool} from './exhibitBay.ts'
import {decor,exhibit} from './furnishings.ts'
import {table,chair,notebooks,bookcase,readingLamp,softSeat} from './joinery.ts'
import {illustration} from './lantern.ts'
import {crystal} from './exhibition.ts'
import {jebena} from './buna.ts'
import {planter} from './planting.ts'
import {pylon} from './energyLab.ts'

const oak=timber(0xb78362),midnight=paint(0x1c242f),indigo=paint(0x314267)
const pi=Math.PI

function paper(m:Fabric){
  // Reading ledge and a small reference collection beside the court.
  for(const s of [-1,1]){
    table(m,s*3.524,.028,.671,0,5.243,1.581,.777,oak)
    for(let j=-1;j<=1;j++){
      const x=s*3.524+j*1.582
      readingLamp(m,x,.813,.67,0)
      for(const d of [-1,1]){
        chair(m,x,.019,d*1.159+.671,d===1?pi:0,indigo)
        if(j*d*s!==1)notebooks(m,x-.166,.809,d*.417+.671,j*59+s*71+d*463)
      }
    }
    for(let j=0;j<2;j++)bookcase(m,s*(2.209+j*3.212),.028,-2.466,3.124,0,421+s*188+j*15,5)
    m.box(s*3.829,.022,-2.623,6.416,2.383,.119,graphite)
  }
}
function forum(m:Fabric){
  // An open 32-place forum, with individual writing tablets, aisle
  // lights and two sliding panes at the back.
  m.box(0,.024,-2.849,13.938,4.431,.373,midnight,0,true)
  m.sign(0,.782,-2.654,6.931,3.073,illustration(15,.628))
  m.box(0,.036,-1.86,12.613,.162,1.747,graphite)
  m.box(0,.187,-1.012,12.642,.025,.028,cool)
  m.box(4.89,.178,-1.622,.789,1.219,.38,oak)
  m.box(4.89,1.37,-1.622,1.021,.097,.554,ink)
  m.sign(4.89,.772,-1.42,.734,.197,screen(227,.622))
  for(const s of [-1,1]){
    m.box(s*6.831,0,.099,.118,4.392,5.852,crystal)
    m.box(s*6.822,4.342,.099,.171,.162,5.851,graphite)
    m.box(s*6.822,.012,.099,.166,.146,5.855,graphite)
    m.box(s*6.822,0,3.008,.167,4.482,.179,graphite)
    m.box(s*4.038,.018,3.004,5.574,4.279,.064,crystal)
    m.box(s*4.038,4.296,3.003,5.634,.111,.17,graphite)
    m.box(s*1.264,0,3.008,.109,4.381,.131,graphite)
    for(let j=0;j<4;j++)for(let k=0;k<4;k++){
      const x=(1.224+j*1.246)*s,z=-.327+k*.863
      chair(m,x,.021,z,pi,indigo)
      m.box(x+.258,.647,z-.219,.349,.039,.246,oak)
      m.box(x+.287,.267,z-.166,.03,.38,.031,steel)
    }
  }
}
function lab(m:Fabric){
  const hue=paint(0x264542)
  for(let s=-1;s<2;s++){
    const x=4.751*s
    table(m,x,.022,.113,0,3.942,1.608,.874,plaster)
    for(const side of [-1,1]){
      deskKit(m,x+side*.923,.897,.317,0,93+s+side)
      m.box(x+.921*side,.896,-.492,1.196,.392,.55,graphite)
      m.sign(x+.923*side,.934,-.772,.918,.302,screen(228,.538),pi)
      m.box(x+side*.909,.893,.133,.923,.017,.158,ink)
      softSeat(m,x+.964*side,.019,1.463,0,hue,.651)
    }
    m.box(x,.022,-2.442,4.189,3.946,.199,graphite)
    m.sign(x,.751,-2.326,4.008,2.973,illustration([4,5,3][s+1]))
    for(let j=-2;j<=2;j++)m.box(x+j*.704,.262,-2.33,.434,.036,.04,cool)
  }
}

function bar(m:Fabric){
  m.box(0,.014,-2.973,13.276,3.978,.287,timber(0x724532,true))
  m.box(0,.049,-2.52,12.682,.886,.692,graphite)
  for(const y of [1.627,2.302,2.977]){
    for(const x of [-4.862,4.862]){
      m.box(x,y,-2.591,2.777,.083,.472,oak)
      m.box(x,y-.034,-2.502,2.688,.052,.051,soft,0,true)
      for(let j=0;j<5;j++){
        const u=x+(j-2)*.524
        m.cylinder(u,y+.083,-2.563,.123,.37,8,j%2?graphite:brass)
        m.cylinder(u,y+.445,-2.563,.131,.044,8,ink)
      }
    }
  }
  m.sign(0,1.708,-2.818,5.711,1.46,screen(173,.754))
  counter(m,0,.031,.115,12.747,0,oak,ink)
  for(let j=0;j<3;j++){
    const u=-3.32+3.199*j
    jebena(m,u,1.061,.044)
    for(const side of [-1,1]){
      m.cylinder(u+.186*side,1.061,.219,.061,.014,8,ivory)
      m.cylinder(u+.186*side,1.075,.219,.046,.081,10,ivory,ink)
    }
  }
  for(const x of [-7.446,7.446])planter(m,x,.026,.409,.532,graphite)
}
function terrace(m:Fabric){
  for(let j=-2;j<=2;j++){
    const x=3.229*j,z=1.344*(j%2===0?1:-1)
    m.cylinder(x,.031,z,.199,.692,9,graphite)
    m.cylinder(x,.714,z,.749,.083,24,oak)
    for(const s of [-1,1]){
      chair(m,x+.373*s,.018,z+s*1.021,s===1?pi-.391:-.391,paint(s===1?0x5b2439:0x646b43))
      m.cylinder(x+.118*s,.797,z+.429*s,.074,.019,9,ivory)
      m.cylinder(x+.118*s,.814,z+.429*s,.041,.077,9,ivory,ink)
    }
    if(j%2===0)jebena(m,x,.801,z)
  }
}

function skyline(m:Fabric){
  // A family of 2057 design maquettes. Their shallow stepped
  // silhouettes are lit from below through a translucent base.
  plinth(m,0,0,12.217,5.578,.661,graphite)
  for(let i=-3;i<=3;i++){
    const x=i*1.562,z=Math.sin(i*13.619)*.972
    const n=18-(Math.abs(i)*4+i%2)
    m.cylinder(x,.663,z,.742,.053,16,cool)
    for(let j=0;j<n;j++){
      const a=j*.081*i+.168*j,k=1.039-.012*j
      m.box(x,.716+j*.177,z,k,.179,k,indigo,a)
      m.box(x,.871+j*.177,z,k+.071,.029,k+.071,steel,a)
    }
    m.cylinder(x,.716+n*.177,z,.131,.571,7,steel)
    m.cylinder(x,1.263+n*.177,z,.038,.096,7,light(0xef583a,1.339,.811))
  }
}

function innovations(m:Fabric,id:number){
  const hue=id%2?indigo:graphite
  for(let j=-1;j<=1;j++){
    const x=j*4.718,w=4.061
    m.box(x,.031,-1.859,w,3.911,.144,hue)
    m.box(x,3.868,-.377,w,.132,3.261,hue,0,true)
    m.box(x,3.766,.891,w-.092,.119,.119,task,0,true)
    m.box(x,3.514,1.14,w,.538,.171,hue)
    m.sign(x,3.536,1.233,1.944,.466,screen(id,.317))
    m.sign(x,.432,-1.776,w-.227,3.091,illustration(((j+1)*5+id)%16,.303))
    m.box(x,.021,.901,2.334,.994,.776,hue)
    m.box(x,.937,.9,2.419,.121,.819,plaster)
    m.box(x,.188,1.31,1.315,.087,.04,cool)
    m.box(x,.777,1.31,2.273,.021,.04,brass)
    deskKit(m,x+.199,1.066,.962,pi,j+3)
    notebooks(m,x-.678,1.064,1.072,2294+j)
    for(const s of [-1,1])m.box(x+1.985*s,.029,1.211,.119,3.712,.124,steel)
  }
}

export function workshops(m:Fabric,h:number){
  const programmes=[228,227,173,173,225,226,230]
  for(let i=3;i<bays.length;i++){
    const a=bays[i],label=programmes[i-3]
    const [x,z]=radial(49.662,a-.147)
    hangingSign(m,x,3.417,z,h,4.679,label,pi/2-a)
    const inside=[paper,terrace,bar,terrace,skyline,paper,terrace][i-3]
    const outside=[lab,forum,terrace,bar,undefined,undefined,undefined][i-3]
    inBay(m,i,true,inside)
    inBay(m,i,false,outside??(m=>innovations(m,label)))
    for(const r of [43.081,56.403]){
      for(let j=-3;j<=3;j++){
        const [x,z]=radial(r,a+j*.051)
        const h1=h-.792-.33*Math.cos(j*2+i)
        m.cylinder(x,h1+.052,z,.022,h-h1,6,iron)
        m.cylinder(x,h1,z,.224,.151,9,graphite)
        m.cap(Array.from({length:9},(_,i)=>radial(.204,TAU*i/9).map((p,k)=>p+(k?z:x)) as [number,number]),h1-.037,soft,true)
      }
    }
  }
}
