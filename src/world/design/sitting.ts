import {shoe} from './apparel.ts'
import {contour} from './anatomy.ts'
import {Fabric,type Vec,type Surface,paint} from './fabric.ts'
import {detail as skin} from './vehicles.ts'

const denim:Surface=[14,0,11,0]

// Seamless rings on a line from joint to joint, using the same textile
// coordinates, colour slots and normals as the vertical body mesh.
function limb(g:Fabric,a:Vec,b:Vec,radii:number[],cloth:Surface){
  const delta=b[0]-a[0],up=b[1]-a[1],across=b[2]-a[2]
  const length=Math.hypot(delta,up,across)
  const c=up/length,s=Math.hypot(delta,across)/length
  const first=g.data.length
  contour(g,12,radii.map((r,i)=>[i*length/(radii.length-1),r,r*.96,0]),cloth)
  for(let j=first;j<g.data.length;j+=12){
    for(let k=j;k<=j+3;k+=3){
      const x=g.data[k],y=g.data[k+1]
      g.data[k]=x*c+y*s;g.data[k+1]=y*c-x*s
    }
    if(cloth[0]===14)g.data[j+9]=1
  }
  g.place(...a,Math.atan2(across,delta),1,first)
}

export function sittingLeg(m:Fabric,side:number,reading:boolean){
  const knee=side*(reading?.098:.14)
  const ankle=side*(reading?.124:.161)
  const foot=.408+.039*side
  const start=m.data.length
  shoe(m,side,0,reading?4:1,true)
  m.place(foot,0,ankle,side*.189,1,start)
  for(let i=start;i<m.data.length;i+=12)m.data[i+11]=0
  const calf:Vec=[foot-.014,.124,ankle]
  const kneecap:Vec=[.368,.534,knee]
  limb(m,calf,kneecap,[.072,.075,.068,.07,.079,.074,.072,.078],denim)
  limb(m,[foot-.014,.107,ankle],[foot-.014,.138,ankle],[.074,.078,.075],denim)
  // The bottom of the thigh is tangent to the .474 m slats.
  limb(m,[-.103,.581,side*.083],[.369,.548,knee],
    [.073,.106,.103,.097,.096,.09,.082,.076],denim)
  contour(m,12,[[.465,.04,.045,.354],[.512,.085,.069,.365],[.567,.077,.071,.368],
    [.607,.059,.051,.363],[.622,.025,.026,.35]],denim,knee)
}
export function sittingArm(m:Fabric,side:number,reading:boolean){
  const cloth:Surface=[14,0,reading?9.375:9,0]
  const shoulder:Vec=[.082,1.011,.204*side]
  const elbow:Vec=[.158,.76,.215*side]
  const wrist:Vec=[.33,reading?.707:.692,(reading?.127:.065)*side]
  limb(m,elbow,shoulder,[.046,.05,.054,.059,.058],skin)
  limb(m,[.127,.879,.215*side],shoulder,[.071,.069,.075,.074,.065],cloth)
  contour(m,12,[[.992,.074,.065,.088],[1.022,.069,.064,.082],
    [1.056,.06,.055,.081],[1.077,.027,.027,.076]],cloth,side*.202)
  m.dome(...elbow,.048,.052,skin,9,4,true,.968)
  limb(m,elbow,wrist,[.043,.051,.047,.043,.039,.031,.03],skin)
  const palm:Vec=[.388,reading?.713:.683,side*(reading?.112:.041)]
  limb(m,wrist,palm,[.026,.034,.037,.03],skin)
  const tip=reading?.432:.434
  for(let i=0;i<4;i++){
    const z=palm[2]+side*(i-1.5)*.014
    const joint:Vec=[tip-.013-.004*Math.abs(i-2),palm[1]-.008,z-.004*side]
    m.rod([palm[0]-.012,palm[1],z],joint,.017,skin,6,.015)
    m.rod(joint,[joint[0]+.014,palm[1]-.019,z-.009*side],.016,skin,6,.013,true)
  }
  const thumb:Vec=[palm[0]+.008,palm[1]+.028,palm[2]-.017*side]
  m.rod([palm[0]-.021,palm[1]+.016,palm[2]],thumb,.023,skin,7,.021)
  m.rod(thumb,[palm[0]+.021,palm[1]+.018,palm[2]-.023*side],.021,skin,6,.014,true)
}

export function paperback(m:Fabric,side:number){
  const paper=paint(0xe8ddbd),cover=paint(0xac5939)
  const leaf=(u:number,v:number,b:number):Vec=>[.343+.113*v+.025*u,.689+.154*v+.038*u-b,side*.134*u]
  const a=leaf(0,0,0),b=leaf(1,0,0),c=leaf(1,1,0),d=leaf(0,1,0)
  if(side>0)m.quad(a,b,c,d,paper)
  else m.quad(d,c,b,a,paper)
  const e=leaf(0,0,.014),f=leaf(1,0,.014),g=leaf(1,1,.014),h=leaf(0,1,.014)
  if(side>0)m.quad(h,g,f,e,cover)
  else m.quad(e,f,g,h,cover)
  m.quad(f,g,c,b,paper);m.quad(b,c,g,f,paper)
  m.quad(d,c,g,h,paper);m.quad(h,g,c,d,paper)
  m.quad(e,a,b,f,paper);m.quad(f,b,a,e,paper)
  for(let i=0;i<13;i++){
    const t=.098+i*.064
    m.rod(leaf(.11,t,-.002),leaf(i===12?.68:.9,t,-.002),.002,paint(0x756858),3)
  }
}
