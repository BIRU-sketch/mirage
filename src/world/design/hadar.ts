import {Fabric,paint,stone,metal,brass,screen,type Vec,type Surface} from './fabric.ts'
import {exhibit} from './furnishings.ts'
import {vitrine,caption,canvas} from './exhibition.ts'
import {dark,task} from './offices.ts'

const earth=stone(0xa47545),calcite=stone(0xd3af7c),cast=stone(0xf5ebcf),replaced=paint(0x668da5)
const felt=paint(0x282621),iron=metal(0x43514a,.39),mount=metal(0x434345,.276)
const stand=paint(0x424b38)

/** Two interpretive displays in the public history gallery. Approximate
 * one-metre scale. The horizontal study contains separated fragments,
 * the upright cast uses a second colour for reconstructed sections. */
function study(m:Fabric,x:number,y:number,z:number,fragments:boolean){
  const start=m.data.length
  const mineral=fragments?calcite:cast
  const dot=(v:Vec,r:number,h:number,mat:Surface,rz=1)=>m.dome(...v,r,h,mat,7,3,true,rz)
  const limb=(a:Vec,b:Vec,dia:number,mat:Surface)=>{
    m.rod(a,b,dia,mat,6,dia*.81,true)
    dot(a,dia*.777,dia*.587,mat)
    dot(b,dia*.69,dia*.58,mat)
  }
  for(let j=0;j<13;j++){
    if(fragments&&j%4===1)continue
    const h=.511+j*.033
    m.cylinder(.006*Math.sin(j),h,-.037-.026*Math.sin(j*.34),j<7?.018:.013,.021,6,j%4?mineral:fragments?earth:replaced)
  }
  for(const s of [-1,1]){
    for(let i=0;i<9;i++){
      if(fragments&&(i+3*s)%3===0)continue
      const a=.658+i*.021,b=(.124-i*.0041)*s
      const mat=fragments?i%2?earth:calcite:i%4===1?replaced:cast
      const c:Vec=[s*.009,a,-.057],e:Vec=[b,a-.032,-.014]
      m.rod(c,e,.012,mat,5)
      if(fragments&&s>0)continue
      m.rod(e,[b*.912,a-.043,.048],.011,mat,5)
      m.rod([b*.912,a-.043,.048],[b*.285,a-.071,.071],.009,mat,5)
    }
    const pelvis:Vec=[.066*s,.521,.002],leg:Vec=[.049*s,.273,.026]
    dot([s*.081,.575,-.027],.043,.06,mineral,.413)
    m.rod([s*.018,.552,-.037],pelvis,.054,mineral,6,.036)
    m.rod(pelvis,[s*.011,.486,.042],.023,mineral,5)
    if(s<0||!fragments){
      limb(pelvis,leg,.032,s<0?mineral:replaced)
      limb([s*.053,.247,.018],[s*.072,.084,-.019],.022,s<0?mineral:replaced)
    }else limb([s*.058,.274,.022],[s*.072,.134,-.023],.026,earth)
    const shoulder:Vec=[.137*s,.836,-.022],elbow:Vec=[s*.179,.634,.003],wrist:Vec=[s*.19,.451,.072]
    m.rod([s*.011,.844,.012],shoulder,.014,mineral,5)
    limb(shoulder,elbow,.023,mineral)
    if(s===1||!fragments){
      limb([elbow[0],.617,.012],wrist,.016,fragments?earth:cast)
      m.rod([elbow[0]+s*.018,.619,.013],[s*.212,.471,.063],.012,cast,5)
    }
    if(!fragments){
      const ankle:Vec=[s*.072,.054,-.021]
      limb(ankle,[s*.094,.029,.087],.024,replaced)
      for(let j=-2;j<=2;j++){
        m.rod([s*.195,.438,.083],[s*(.211+j*.011),.361+.005*j*j,.091],.009,replaced,4)
        m.rod(ankle,[s*(.097+j*.012),.019,.133-.004*j],.014,replaced,4)
      }
    }
  }
  if(!fragments){
    dot([0,.977,-.018],.068,.069,cast,1.278)
    dot([0,.924,.045],.048,.047,cast,1.384)
    for(const s of [-1,1])dot([s*.033,.964,.041],.022,.018,mount,.677)
    dot([0,.931,.091],.011,.013,mount,.48)
    m.rod([0,0,-.099],[0,.983,-.099],.013,mount,6)
    m.rod([-.137,.57,-.079],[.137,.57,-.079],.013,mount)
  }else{
    dot([-.039,.987,-.014],.037,.052,earth,.47)
    dot([.054,.994,-.014],.028,.038,calcite,.47)
    m.rod([-.034,.922,0],[.003,.894,.017],.021,calcite,6)
    m.rod([.039,.923,-.002],[.003,.894,.017],.022,earth,6)
    // Rotate onto the felt while retaining unit normals.
    const v=m.data
    for(let k=start;k<v.length;k+=12){
      const a=v[k+1],b=v[k+4]
      v[k+1]=v[k+2]*.51+.061;v[k+2]=.531-a
      v[k+4]=v[k+5];v[k+5]=-b
    }
  }
  m.place(x,y,z,0,1,start)
}

export function hadar(m:Fabric){
  // Down the short axis of the horizontal case to the upright replica.
  vitrine(m,0,.023,-.28,1.374,2.184,1.047,.79,dark,felt,false)
  study(m,0,.845,-.303,true)
  caption(m,0,.556,.817,.829,144)
  vitrine(m,0,.019,-4.003,1.064,.947,2.219,.654,mount,cast)
  study(m,0,.701,-3.982,false)
  caption(m,0,.292,-3.515,.792,144)
  for(const s of [-1,1]){
    m.box(s*2.847,.02,-5.498,5.688,3.025,.168,stand)
    m.box(2.733*s,.148,-5.373,5.357,1.982,.143,iron)
    m.box(2.733*s,2.309,-5.366,5.363,.021,.15,brass)
    m.sign(s*2.721,1.176,-5.276,2.634,.661,screen(s>0?144:149,.219))
    m.sign(s*4.756,.776,-5.277,.965,.949,exhibit(s>0?14:13))
    for(let i=0;i<6;i++){
      const u=s*(.437+i*.578)
      m.box(u,.571,-5.254,.017,.38-.022*(i%4),.011,brass)
      m.box(u+s*.253,.604,-5.247,.515,.018,.012,cast)
      for(let j=0;j<4;j++)m.box(u+s*.238,.444-j*.041,-5.261,.357-.028*((i+j)%3),.013,.013,cast)
    }
  }
  m.box(0,2.525,-5.313,3.709,.443,.105,stand)
  m.sign(0,2.42,-5.237,2.618,.651,screen(145,.14))
  // Small finds in cool side-lit cabinets, different station groups.
  for(let j=0;j<3;j++){
    const z=j*3.635-3.316
    vitrine(m,8.884,.021,z,1.042,3.284,2.247,.642,iron,cast)
    for(let k=0;k<4;k++){
      const u=z-1.156+k*.746
      const r=.126+.057*Math.sin(j*5.7+k*3.163),h=.168+(j*7+k)%4*.067
      m.cylinder(8.841,.686,u,.283,.057,8,mount)
      m.lathe(8.834,u,[[r*.8,.735],[r,.746+h*.536],[r*.62,.742+h],[.002,.784+h]],7,k%2?earth:calcite,.836,k)
      caption(m,8.349,.315,u,.241,undefined,Math.PI*.5)
    }
  }
  for(let j=0;j<3;j++){
    const z=7.933
    canvas(m,2.49-j*3.969,.628,10.411,2.654,1.943,[15,13,12][j],Math.PI,dark)
    m.box(2.39-j*3.969,.042,z,2.411,.838,.417,stand)
    m.box(2.39-j*3.969,.854,z,2.521,.089,.529,cast)
  }
  for(let j=-2;j<=1;j++){
    const u=j*3.362+.726
    m.box(u,2.878,-8.276,2.206,.054,.113,task,0,true)
  }
}
