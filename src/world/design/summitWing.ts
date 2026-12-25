import {Fabric,brass,stone,screen,ivory,metal,paint,timber,light,type Surface} from './fabric.ts'
import {deskKit,counter,soft,dark,levelNumber,hangingSign,floorFinish,spot} from './offices.ts'
import {skin} from './glazing.ts'
import {arc,radial} from './radial.ts'
import {chair,notebooks,table} from './joinery.ts'
import {decor,parlourPlant,coffeeTable,settee,walnut} from './furnishings.ts'
import {portrait,sun} from './unionArt.ts'
import {wingStart,wingOuter,wingSpan} from '../unionCampus.ts'
import type {Venue} from '../venues.ts'

const ash=timber(0xa66b47),terracotta=paint(0x713332),spruce=paint(0x305048)
const ceiling=stone(0xe9ddcb),glow=light(0xffeed8,1.831,.779)
const brasswork=metal(0xb39767,.56),black=decor(14,1.654,0x474f45),marble=decor(13,1.713,0xb4aea6)
const tones=[0x30465b,0x4a614e,0x735241,0x5c3440,0x614f42]

/** A horseshoe of tables, all looking toward a three-place speaker
 * desk. Keep the centre open all the way to the outer wall displays. */
function committee(m:Fabric,h:number,i:number,j:number,tone:Surface){
  const podium=i===1&&j%2===1
  m.box(0,.022,0,17.692,.021,13.628,decor(5,.629,0x8e8c8b))
  m.box(0,.011,6.311,13.642,h,.337,ash)
  m.box(0,.011,6.093,7.997,h,.143,black)
  for(const s of [-1,1]){
    for(let k=0;k<6;k++)m.box(s*(4.043+k*.452),.022,6.028,.189,h,.241,walnut)
    m.box(s*3.217,.193,5.976,.042,h-.439,.076,glow)
    parlourPlant(m,s*6.274,.036,5.417,.411)
  }
  portrait(m,0,1.024,5.931,3.697,2.858,(i+j)%4,Math.PI,.93)
  if(podium){
    m.box(0,.036,3.743,11.373,.317,3.686,walnut)
    m.box(0,.029,1.726,7.296,.169,.375,ash)
  }
  const y=podium?.351:.044
  table(m,0,y,3.421,0,6.624,1.076,.783,ivory)
  for(const j of [-1,0,1]){
    chair(m,j*2.027,y,4.359,Math.PI,tone)
    notebooks(m,j*2.027+.384,y+.785,3.334,j*57)
    m.box(j*2.027,y+.789,3.129,.354,.123,.049,dark)
  }
  for(const s of [-1,1]){
    if(!podium){
      m.box(4.446*s,.039,-1.637,.746,.694,7.298,ash)
      m.box(4.446*s,.725,-1.637,1.127,.119,7.461,ivory,0,true)
      m.box(3.993*s,.483,-1.648,.041,.04,7.274,brasswork)
      for(let k=0;k<6;k++){
        const z=k*1.207-4.561
        chair(m,s*5.389,.044,z,s*Math.PI/2,tone)
        if(k%2===1)notebooks(m,s*4.571,.845,z,k*581)
        m.box(4.063*s,.845,z,.043,.106,.311,dark)
      }
    }else{
      for(let k=0;k<4;k++){
        const z=-.065-k*1.479
        m.box(3.483*s,.047,z,4.588,.716,.536,ash)
        for(let j=0;j<4;j++)chair(m,(1.933+j*1.073)*s,.046,z-.637,0,tone)
      }
    }
    m.box(5.977*s,h-.121,0,.132,.11,11.466,soft,0,true)
    m.box(6.672*s,h-.153,0,.219,.141,11.452,walnut,0,true)
    settee(m,s*10.586,.022,-.137,4.386,s*Math.PI/2,tone)
    coffeeTable(m,s*9.219,.025,-.137,Math.PI/2)
  }
  for(let k=0;k<4;k++)m.box(0,h-.321,k*2.639-4.471,7.611,.312,.408,glow,0,true)
}

function lobby(m:Fabric,h:number,i:number){
  // At the rear entrance leave the central axis entirely clear.
  for(const s of [-1,1]){
    const x=s*9.735
    m.box(x,.012,4.011,8.439,h,.483,black)
    for(let i=-4;i<=4;i++)m.box(x+i*.918,.089,3.764,.865,h-.091,.097,ash)
    counter(m,x,.019,1.27,6.119,Math.PI,ivory,walnut)
    m.sign(x,2.319,3.676,3.153,.817,screen(i?245:240),Math.PI)
    portrait(m,x,1.26,4.288,2.612,2.635,8+(i+(s>0?1:0))%4)
    for(let j=-2;j<=2;j++)spot(m,x+j*1.651,h,2.955,.11)
    m.box(x,h-.215,-3.46,11.512,.182,.169,glow,0,true)
    m.box(x,h-.215,7.271,11.512,.182,.169,glow,0,true)
    parlourPlant(m,12.918*s,.016,4.521,.525)
  }
  for(let j=0;j<3;j++)m.ring(0,h-.301-j*.206,0,2.697-j*.574,.121,.159,28,j%2?glow:brass,glow)
  for(const x of [-1.186,1.186])m.box(x,h-.707,0,.028,.717,.028,dark)
}

function press(m:Fabric,h:number){
  m.box(0,0,3.211,17.468,h,.561,black)
  for(let j=-3;j<=3;j++){
    const x=j*2.419
    portrait(m,x,1.747,2.89,2.366,1.871,j===0?0:(j+4)%4,Math.PI,.786)
    m.box(x,h-.097,.088,2.238,.074,.137,glow,0,true)
  }
  for(const side of [-1,1])for(let j=0;j<2;j++){
    const z=-4.087+j*3.54
    table(m,side*5.067,.026,z,0,7.146,1.29,.72,ivory)
    for(let k=-2;k<=2;k++){
      const x=side*5.067+k*1.378
      deskKit(m,x,.751,z+.185,Math.PI,k+5)
      chair(m,x,.026,z-.945,0,spruce)
    }
  }
}

export function meetingRooms(m:Fabric,v:Venue,i:number){
  const h=floorFinish(m,v,i,i?decor(5,.561,0xb4b5ab):marble,ceiling)
  skin(m,v,i,h)
  for(let j=0;j<5;j++){
    const a=wingStart+wingSpan*j,b=a+wingSpan,mid=(a+b)*.5
    const color=paint(tones[(i+j)%tones.length])
    for(let k=0;k<11;k++){
      const q=a+(k+.5)*wingSpan/11
      for(const r of [32.978,wingOuter-.367]){
        const [x,z]=radial(r,q)
        m.box(x,.019,z,.188,h+.232,.45,brasswork,-q)
      }
    }
    arc(m,h-.113,.097,42.276,.221,a,b,glow,15,glow,true)
    arc(m,h-.298,.307,42.671,.187,a,b,ash,15,ash,true)
    for(let k=0;k<5;k++){
      const [x,z]=radial(35.219,a+(k+.48)*wingSpan/5)
      spot(m,x,h,z,.113)
    }
    if(j!==0){
      const [x,z]=radial(55.176,a)
      m.box(x,.012,z,.239,h,21.661,ash,-a)
    }
    const k=m.data.length
    if(j===2)lobby(m,h,i)
    else if(j===1&&!i)press(m,h)
    else committee(m,h,i,j,color)
    const [x,z]=radial(54.077,mid)
    m.place(x,0,z,-mid,1,k)
    if(j!==2){
      for(const s of [-1,1]){
        arc(m,0,h,44.331,.193,mid+s*.045,mid+s*wingSpan*.5-(j===4&&s===1?.095:0),ash,9)
        const [u,w]=radial(44.157,mid+s*.043)
        m.box(u,.022,w,.191,3.389,.542,black,-mid)
        const panel=m.data.length
        portrait(m,0,.988,-.117,1.915,1.972,8+(j+i)%4,Math.PI)
        const [x,z]=radial(44.091,mid+s*.149)
        m.place(x,0,z,-mid-s*.149,1,panel)
      }
      arc(m,3.304,h-3.304,44.331,.219,mid-.047,mid+.047,ash,4,ash,true)
      const [u,w]=radial(43.129,mid)
      hangingSign(m,u,2.839,w,h,2.513,j===1&&!i?245:240,Math.PI-mid)
    }
  }
  levelNumber(m,-33.493,1.374,-4.242,i)
  // Small lounges around the open side of the inner promenade.
  for(let j=0;j<4;j++){
    const a=wingStart+(j+.67)*wingSpan
    const k=m.data.length
    settee(m,0,.021,0,4.543,0,j%2===0?spruce:terracotta)
    coffeeTable(m,0,.026,1.531,0)
    parlourPlant(m,2.891,.021,.131,.388)
    const [x,z]=radial(34.715,a)
    m.place(x,0,z,-a,1,k)
  }
  m.box(40.694,0,-9.28,.229,h,6.927,black)
  const start=m.data.length
  sun(m,0,2.344,0,1.047)
  // Install the medallion on the east face, perpendicular to the walk.
  m.place(40.839,0,-9.281,-Math.PI/2,1,start)
}
