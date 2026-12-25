import {Fabric,metal,paint,light,screen,type Surface} from './fabric.ts'
import {graphite,opal} from './contemporary.ts'

const steel=metal(0xa6b4bc,.581),ink=paint(0x172336)
const green=light(0x83ffe0,1.896,.914),display=paint(0x144057)
const warm=light(0xf1cc87,1.386,.743)

/** Compact ticket dispenser beside the reception counter. Its back,
 * service door and plinth remain visible when seen from the queue. */
export function ticketStand(m:Fabric,x:number,z:number,a:number,accent:Surface){
  const k=m.data.length
  m.box(0,.021,0,.721,.06,.539,graphite)
  m.box(0,.076,0,.56,1.238,.354,accent)
  m.box(0,.162,-.182,.519,.818,.027,steel)
  m.box(0,.078,.181,.324,.711,.015,graphite)
  m.box(0,.855,.192,.312,.151,.081,steel)
  m.box(0,.931,.234,.211,.032,.039,ink)
  m.box(0,.899,.269,.145,.013,.102,opal,0,true)
  m.box(0,1.035,.117,.719,.709,.162,graphite,0,true)
  m.box(0,1.065,.204,.65,.636,.013,display)
  m.sign(0,1.521,.216,.633,.158,screen(405,.866))
  for(let i=0;i<3;i++){
    const y=1.108+.135*i
    m.box(0,y,.215,.544,.112,.013,i===2?green:steel)
    m.box(-.044,y+.039,.224,.317-.037*i,.017,.009,ink)
    m.box(.214,y+.038,.224,.038,.036,.011,ink)
  }
  m.box(0,1.756,.138,.674,.018,.041,green,0,true)
  m.place(x,0,z,a,1,k)
}

/** Counter number, customer-facing display and contactless reader. */
export function teller(m:Fabric,x:number,y:number,z:number,index:number,trim:Surface){
  const k=m.data.length
  m.box(0,0,0,.232,.018,.166,graphite)
  m.box(0,.014,0,.049,.156,.049,steel)
  m.box(0,.112,.019,.355,.207,.05,graphite,0,true)
  m.box(0,.127,.049,.323,.173,.013,display)
  for(let j=0;j<4;j++)m.box(-.032,.154+.039*j,.057,.191-(j+index)%4*.027,.009,.007,j===3?green:steel)
  m.box(.122,.155,.057,.027,.128,.006,warm)
  m.box(.303,0,.053,.147,.043,.202,trim)
  m.box(.303,.044,.029,.116,.018,.115,ink)
  m.box(.303,.064,.029,.076,.005,.052,green)
  m.place(x,y,z,0,1,k)
}

/** A wall of self-service machines fitted into an existing furnishing bay.
 * The passage in front of the bay stays free in narrow branch plans. */
export function machines(m:Fabric,x:number,z:number,w:number,a:number,h:number,accent:Surface){
  const k=m.data.length,n=Math.min(3,Math.max(1,Math.floor((w-.08)/1.112)))
  const width=Math.min(w-.05,n*1.18),pitch=(width-.085)/n,top=Math.min(2.391,h-.101)
  m.box(0,.016,.213,width,top,.426,accent)
  m.box(0,.017,.308,width+.031,.086,.57,graphite)
  const plaque=Math.min(width-.148,2.095,(top-1.784)*3.516)
  if(plaque>.5)m.sign(0,top-.058-plaque*.25,.431,plaque,plaque*.25,screen(405,.716))
  for(let i=0;i<n;i++){
    const u=pitch*(i-(n-1)/2)
    m.box(u,.166,.441,pitch-.096,1.577,.084,graphite)
    m.box(u,.199,.491,pitch-.199,.496,.034,steel)
    m.box(u,.736,.518,.534,.141,.098,steel)
    m.box(u,.787,.572,.361,.037,.023,ink)
    m.box(u,.947,.548,pitch-.152,.07,.307,steel,0,true)
    m.box(u,1.021,.614,.224,.022,.129,ink)
    m.box(u,1.066,.492,pitch-.171,.601,.06,display)
    m.sign(u,1.327,.528,pitch-.236,(pitch-.236)*.25,screen(412,.711))
    for(let side of [-1,1])for(let row=0;row<2;row++)
      m.box(u+side*.175,1.122+.082*row,.527,.262,.046,.014,row===0?steel:green)
    m.box(u,1.729,.489,pitch-.231,.023,.067,green)
  }
  for(let i=0;i<=n;i++)m.box(pitch*(i-n/2),.882,.549,.046,.868,.297,steel)
  m.place(x,0,z,a,1,k)
}
