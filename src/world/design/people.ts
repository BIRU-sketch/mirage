import {sittingLeg,sittingArm,paperback} from './sitting.ts'
import {arm,leg,bone} from './apparel.ts'
import {contour,portrait as head} from './anatomy.ts'
import {Fabric,paint,metal,circle,rounded,type Vec,type Surface,type XZ} from './fabric.ts'
import {chassis as cloth,stripe as accent,detail as skin} from './vehicles.ts'

// Residents face +X. Models are built at a nominal 1.73 m. Channel four on
// each face selects the hip, knee or shoulder used by the walk cycle.
const hem=paint(0xddd7c9),sole=paint(0x272223),hair=paint(0x201a18)
const gold=metal(0xba8552,.41)
type Section=[y:number,rx:number,rz:number,forward:number]
function form(m:Fabric,k:number,rows:Section[],s:Surface,z=0){
  let last:XZ[]=[]
  for(let j=0;j<rows.length;j++){
    const [y,x,r,offset]=rows[j]
    const ring=circle(offset,z,x,r,k)
    if(j>0)m.link(last,rows[j-1][0],ring,y,s)
    last=ring
  }
  m.cap(last,rows.at(-1)![0],s)
}
// At this range a face covers a handful of pixels. Retain the individual
// face, clothing, accessories and joint pivots while reducing the number of
// cross-sections and sharing vertices around the head and torso.
function middle(m:Fabric,type:number){
  const skirt=type===2||type===3
  for(const side of [-1,1]){
    const z=side*.106
    if(!skirt)m.rod([.012,.44,z],[0,.921,z],.164,bone(accent,side),5,.215)
    m.rod([-.011,.079,z],[.012,.468,z],.121,bone(skirt?skin:accent,side*2),4,.177)
    m.box(.049,.005,z,.246,.112,.123,bone(type===0||type===4?hem:sole,side*2.3))
    m.rod([-.05,1.09,z*2.12],[.01,1.384,z*1.86],.123,bone(cloth,3*side),5,.144,true)
    m.rod([.088,.788,z*2.16],[-.054,1.128,z*2.12],.074,bone(skirt||type===0?skin:cloth,side*5),4,.104,true)
  }
  if(skirt)contour(m,7,[[.321,.227,.25,.003],[.779,.167,.193,-.004],[1.05,.113,.156,0]],[14,0,type===2?5:7,0])
  contour(m,7,[[.795,.129,.198,-.018],[1.071,.119,.176,.011],
    [1.322,.138,type===2?.263:.224,.008],[1.439,.066,.099,-.006]],[14,0,type===5?0:type,0])
  m.rod([0,1.393,0],[.017,1.54,0],.115,skin,5)
  contour(m,8,[[1.484,.054,.057,.052],[1.548,.104,.077,.004],[1.658,.106,.086,0],[1.738,.038,.036,-.013]],[13,0,0,4])
  const covering:Surface=type===2?[14,0,5,4]:[15,0,0,4]
  contour(m,7,[[1.541,.051,.071,-.062],[1.64,.079,.092,-.04],
    [1.701,.124,.103,-.01],[type===3||type===0?1.792:1.756,.063,.057,-.014]],covering)
  if(skirt)m.rod([-.182,1.62,0],[-.094,1.65,0],.159,covering,5,.153,true)
  if(type===5){
    m.dome(-.071,1.749,0,.115,.118,[15,0,3,4],6,2,true)
    m.box(.154,.769,-.121,.106,.181,.218,paint(0x633928))
  }
  if(type===4)m.box(.046,1.674,0,.299,.051,.205,bone(cloth,4))
  if(type===0||type===4)m.box(-.165,1.048,0,.172,.341,.262,accent)
  if(type===3)m.box(.099,.494,-.279,.28,.267,.156,bone(paint(0xbd8b55),-5))
  return m
}

// Soft-sided crossbody worn diagonally across the torso. Both shoulder
// webs are attached to the spine so walking does not tug at the wrist.
function sling(m:Fabric,fine:boolean){
  const body=paint(0x542e22),trim=paint(0x351e18),strap=paint(0x724631)
  const flap=paint(0x8e4f30)
  const bag=rounded(.157,-.117,.109,.233,.033,fine?3:1)
  const top=rounded(.156,-.117,.086,.204,.031,fine?3:1)
  m.link(bag,.774,top,.975,body)
  m.cap(bag,.774,trim,true);m.cap(top,.975,flap)
  m.box(.207,.88,-.117,.014,.082,.207,flap)
  m.box(.212,.915,-.117,.014,.067,.206,flap)
  m.box(.22,.88,-.118,.011,.074,.03,trim)
  m.box(.227,.89,-.118,.008,.018,.024,gold)
  const knots:Vec[]=[[.183,.922,-.164],[.169,1.01,-.118],[.173,1.16,-.021],
    [.151,1.3,.062],[.106,1.376,.119],[.052,1.412,.139],[-.024,1.429,.143],
    [-.113,1.382,.142],[-.152,1.31,.103],[-.155,1.247,.053],[-.157,1.198,.002],
    [-.159,1.134,-.098],[-.128,1.051,-.163],[-.063,.986,-.204],[.073,.938,-.212],[.147,.87,-.213]]
  for(let i=1;i<knots.length;i++)m.rod(knots[i-1],knots[i],.032,strap,fine?6:4)
  if(fine){
    m.box(.175,1.079,-.072,.016,.052,.045,gold)
    m.box(.18,1.08,-.072,.01,.036,.037,strap)
    for(let i=0;i<8;i++)m.box(.221,.923,-.211+i*.026,.002,.004,.013,hem)
  }
}

export function resident(type:number,lod:number){
  const m=new Fabric(),high=lod===0,wrap=type===2,skirt=type===2||type===3
  const n=high?16:9
  if(lod===1)return middle(m,type)
  if(lod===2){
    for(const side of [-1,1]){
      m.rod([.01,.042,side*.103],[0,.883,side*.107],.149,bone(accent,side),4,.2)
      m.rod([0,.834,side*.227],[0,1.344,side*.205],.102,bone(cloth,side*3))
    }
    if(skirt)m.cylinder(0,.39,0,.245,.58,5,cloth)
    m.rod([0,.804,0],[0,1.46,0],.379,cloth,5,.47)
    m.rod([0,1.458,0],[0,1.68,0],.231,skin)
    m.rod([0,1.625,0],[0,1.754,0],.245,hair,5,.15,true)
    return m
  }
  for(const side of [-1,1]){
    const z=side*.105
    leg(m,side,z*.883,type,high)
  }
  if(skirt){
    contour(m,high?30:16,[[.304,.234,.253,.005],[.337,.231,.255,.003],
      [.405,.223,.238,.002],[.551,.208,.229,.001],[.716,.17,.192,-.004],
      [.842,.12,.159,-.003],[1.045,.121,.15,.001]],[14,0,wrap?5:7,0],0,(p,a)=>{
        const w=(1.087-p[1])*(.015*Math.cos(a*9)+.008*Math.sin(a*13))
        p[0]+=w*Math.cos(a)
        p[2]+=w*Math.sin(a)
        p[1]+=.006*Math.sin(a*6)
      })
  }
  if(!skirt){
    contour(m,12,[[.742,.125,.183,-.018],[.821,.137,.168,-.006],[.937,.139,.17,-.004]],[14,0,11,0])
    form(m,12,[[.865,.133,.17,-.006],[.899,.135,.168,-.006]],sole)
    if(type===1)m.box(.135,.849,0,.012,.025,.045,gold)
  }
  const lower=type===1?.857:.789
  contour(m,n+6,[[lower,.177,.217,-.007],[lower+.036,.165,.201,-.009],[.94,.151,.18,0],
    [1.029,.137,.172,-.002],[1.086,.122,.17,0],[1.187,.138,.196,.007],
    [1.283,.139,.207,.008],[1.349,.116,.242,.003],[1.381,.103,.244,-.007],
    [1.402,.102,.203,-.007],[1.421,.096,.149,-.007],[1.439,.086,.084,-.004],
    [1.448,.074,.072,-.003]],
    [14,0,type===5?0:type,0],0,(p,a)=>{
      const folds=.005*Math.sin(a*8+.36)+.004*Math.sin(p[1]*48+a*3)
      p[0]+=folds*Math.cos(a);p[2]+=folds*Math.sin(a)
      if(p[1]>1.42)p[1]-=.019*Math.max(0,Math.cos(a))**2
    })
  if(type===1){
    for(const s of [-1,1]){
      const a:Vec=[.092,1.408,s*.064],b:Vec=[.056,1.442,s*.058]
      const c:Vec=[.123,1.353,s*.064],d:Vec=[.118,1.39,s*.009]
      const collar:Surface=[17,0xded7cb,0,0]
      m.quad(a,b,d,c,collar);m.quad(c,d,b,a,collar)
    }
  }
  if(wrap){
    contour(m,n+4,[[1.07,.118,.212,-.033],[1.327,.149,.286,-.017],[1.399,.143,.268,-.02],[1.452,.121,.172,-.014],[1.48,.102,.109,-.023]],[14,0,5,0])
    const shawl:Surface=[14,-1,5,0]
    for(let j=0;j<9;j++)for(let i=0;i<9;i++){
      const point=(u:number,v:number):Vec=>[.153+.021*Math.sin(v*4.6)+.009*Math.cos(u*13),
        .679+.767*v,-.139+.211*v+.149*(u-.5)]
      const u=i/9,v=j/9
      m.quad(point(u,v),point(u,v+1/9),point(u+1/9,v+1/9),point(u+1/9,v),shawl,1/9,-1/9,u,1-v)
    }
  }
  if(type===0||type===4){
    const pack=type===4?accent:paint(0x504135)
    contour(m,12,[[.989,.061,.112,-.168],[1.048,.096,.149,-.162],[1.288,.093,.142,-.165],
      [1.365,.067,.123,-.154],[1.385,.053,.071,-.143]],pack)
    if(high){
      contour(m,10,[[1.031,.018,.085,-.25],[1.089,.052,.116,-.237],
        [1.193,.044,.106,-.246],[1.222,.026,.101,-.239]],pack)
      m.rod([-.291,1.178,-.068],[-.291,1.178,.068],.008,hem)
      for(const hand of [-1,1]){
        const q:Vec[]=[[-.16,1.04,.148],[.028,1.038,.173],[.107,1.152,.149],
          [.125,1.278,.131],[.088,1.384,.126],[.039,1.414,.134],[-.039,1.414,.134],[-.152,1.318,.112]]
        for(let i=0;i<q.length;i++)q[i][2]*=hand
        for(let i=1;i<q.length;i++)m.rod(q[i-1],q[i],.035,pack)
        m.box(.114,1.169,.143*hand,.019,.041,.028,sole)
      }
    }
  }
  if(type===5)sling(m,high)
  head(m,type,high)
  for(const side of [-1,1]){
    arm(m,side,type,high)
    if(type===3&&side===-1){
      const carry=(mat:Surface)=>bone(mat,-5)
      const sack=carry(paint(0xbb8b57)),piping=carry(paint(0x653c29))
      const base=rounded(.091,-.289,.31,.142,.037,2)
      const rim=rounded(.09,-.283,.267,.104,.038,2)
      m.link(base,.457,rim,.687,sack)
      m.link(rim,.687,rim,.708,piping)
      m.cap(base,.457,sack,true);m.cap(rim,.708,piping)
      for(const front of [-1,1]){
        m.rod([-.013,.692,-.283+.041*front],[.078,.804,-.237],.017,piping)
        m.rod([.078,.804,-.237],[.19,.692,-.283+.041*front],.017,piping)
      }
      m.box(.094,.551,-.351,.21,.027,.011,carry(hem))
    }
  }
  return m
}

export function seated(fine=true,reading=false,profile=reading?3:0,portraitOnly=false){
  const m=new Fabric()
  const torso:Surface=[14,0,profile,0]
  if(fine)contour(m,22,[[.556,.137,.181,-.019],[.612,.151,.177,-.008],
    [.654,.144,.168,.004],[.741,.125,.157,.013],[.817,.119,.17,.039],
    [.898,.135,.187,.065],[.971,.135,.212,.069],[1.021,.119,.239,.075],
    [1.056,.104,.215,.079],[1.076,.095,.154,.087],[1.094,.074,.085,.098]],
    torso,0,(p,a)=>{
      p[0]+=.007*Math.sin(a*7+p[1]*32)*Math.cos(a)
      p[2]+=.0064*Math.cos(a*10+p[1]*43)*Math.sin(a)
    })
  else contour(m,10,[[.509,.138,.177,-.045],[.79,.131,.186,.023],
    [1.024,.135,.225,.091],[1.088,.111,.112,.103]],torso)
  const start=m.data.length
  if(fine||portraitOnly){
    head(m,profile||1,fine)
    m.place(.116,-.372,0,0,1,start)
    if(reading){
      // Look down into a folded paperback. The neck stays rooted in
      // the collar. The facial UVs remain in the head's rest frame.
      const c=Math.cos(.372),s=Math.sin(.372)
      for(let i=start;i<m.data.length;i+=12){
        const x=m.data[i]-.116,y=m.data[i+1]-1.104
        m.data[i]=.116+c*x+s*y
        m.data[i+1]=1.104-s*x+c*y
        const u=m.data[i+3],v=m.data[i+4]
        m.data[i+3]=c*u+s*v;m.data[i+4]=c*v-s*u
      }
    }
  }else{
    m.rod([.098,1.029,0],[.122,1.207,0],.124,skin,5)
    m.rod([.126,1.119,0],[.154,1.297,0],.175,skin,6,.203,true)
    m.rod([.106,1.243,0],[.106,1.369,0],.219,hair,6,.17,true)
  }
  for(const side of [-1,1]){
    if(fine){
      sittingLeg(m,side,reading)
      sittingArm(m,side,reading)
      if(reading)paperback(m,side)
    }else{
      const z=side*.115
      m.rod([-.082,.583,z],[.373,.551,z*1.18],.211,accent,7,.166)
      m.rod([.408,.09,z*1.53],[.373,.551,z*1.18],.13,accent,6,.163)
      m.box(.456,.007,z*1.53,.256,.09,.108,sole)
      m.rod([.093,1.01,z*1.66],[.147,.745,z*1.84],.137,cloth,7,.11)
      m.rod([.147,.745,z*1.84],[.381,.682,z*.41],.102,skin,6,.088)
    }
  }
  return m
}

// A separate silhouette for training groups. Shoulders and elbows share
// the everyday rig, allowing several running speeds in one draw.
export function athlete(lod:number){
  const m=new Fabric(),near=!lod
  if(lod===2)return resident(1,2)
  const top:Surface=[14,0,0,0],white=paint(0xf0eee5)
  const n=near?12:7
  contour(m,n,[[.802,.133,.166,-.01],[.86,.143,.174,-.008],[1.034,.109,.151,.008],
    [1.238,.126,.184,.009],[1.353,.104,.213,.002],[1.414,.081,.114,0]],top)
  contour(m,n,[[.732,.131,.17,-.023],[.846,.127,.16,-.022]],accent)
  if(near){
    head(m,0,true)
    contour(m,12,[[.819,.137,.172,-.01],[.84,.144,.176,-.008]],hem)
    contour(m,12,[[1.245,.139,.188,.002],[1.289,.131,.2,.004]],[14,0,8,0])
    contour(m,12,[[1.28,.132,.2,.004],[1.315,.121,.208,.004]],white)
    contour(m,12,[[1.4,.099,.142,.002],[1.426,.073,.087,0]],accent)
  }else{
    m.rod([0,1.39,0],[.018,1.552,0],.105,skin,5)
    contour(m,7,[[1.483,.05,.054,.045],[1.546,.1,.074,.006],[1.668,.098,.083,0],[1.729,.057,.055,-.013]],[13,0,0,4])
    contour(m,7,[[1.524,.046,.059,-.056],[1.67,.104,.096,-.024],[1.775,.054,.057,-.016]],[15,0,0,4])
  }
  for(const s of [-1,1]){
    const z=s*.094
    const calf=bone(skin,s*2),foot=bone(hem,s*2.3),upper=bone(skin,s*3),hand=bone(skin,s*5)
    const thigh=bone(accent,s)
    if(near){
      leg(m,s,z,6,true)
      contour(m,9,[[.592,.094,.083,.012],[.724,.116,.091,-.007],[.86,.115,.084,-.021]],thigh,z)
      form(m,9,[[.59,.097,.084,.012],[.623,.102,.085,.01]],bone(cloth,s),z)
      arm(m,s,6,true)
    }else{
      m.rod([.008,.42,z],[.012,.65,z],.115,bone(skin,s),4,.152)
      m.rod([.01,.592,z],[-.021,.854,z],.163,thigh,5,.188)
      m.rod([-.016,.071,z],[.016,.476,z],.099,calf,4,.136)
      m.box(.045,.006,z,.239,.103,.11,foot)
    }
    if(near)continue
    const u=s*.208
    m.rod([-.05,1.097,u],[.01,1.377,u*.89],.105,upper,5,.133,true)
    m.rod([-.043,1.239,u],[0,1.384,u*.88],.147,bone(cloth,s*3),near?10:5,.134,true)
    m.rod([.069,.883,u*1.11],[-.054,1.13,u],.065,hand,near?8:5,.109,true)
    m.rod([.1,.798,u*1.12],[.066,.895,u*1.11],.077,hand,near?7:4,.082,true)
  }
  return m
}
