import {Fabric,paint,metal,light,brass,type Surface,type Vec} from './fabric.ts'
import {pendant,seating} from './homeDetails.ts'
import {cushion} from './furnishings.ts'
import {rosette} from './planting.ts'
import {table,notebooks,chair} from './joinery.ts'
import {lightTray,nestingTables,ringLamp,mat,sectional,swatch,cloth,flax,graphite,cove,opal,chalk,print,battens} from './contemporary.ts'
import type {Style} from './homeStyle.ts'

const pi=Math.PI,semi=pi*.5
const screen=metal(0x151b22,.447),black=metal(0x101213,.296)
const linen=cloth(0xf1f0eb)
const shade=light(0xffe7bd,1.731,1.46)

export function fig(m:Fabric,x:number,y:number,z:number,size:number,pot:Surface){
  const r=size*.174
  m.lathe(x,z,[[.86*r,y],[r,y+r*1.369],[.987*r,y+r*1.573],[.004,y+r*1.573]],9,pot)
  rosette(m,x,y+1.41*r,z,r*1.769,size*.694,10,.343)
}
export function globe(m:Fabric,x:number,y:number,z:number,r:number,h:number,trim:Surface){
  m.rod([x,y+.675*r,z],[x,h,z],.017,trim,5)
  m.cylinder(x,y+.657*r,z,r*.399,r*.611,8,trim)
  m.dome(x,y,z,r,r,shade,10,5,true)
}

/** A daylight panel with a recessed sill, separate pleated curtains and
 * a slim double rail. Artwork and fabric are properly oriented on returns. */
export function sheers(m:Fabric,x:number,z:number,w:number,h:number,a:number,s:Style){
  if(w<.94||h<1.61)return
  const from=m.data.length
  const ceiling=Math.min(h-.123,3.293),height=ceiling-.161
  m.box(0,.092,0,w-.063,height,.03,graphite)
  m.sign(0,.134,.017,w-.163,height-.088,swatch(10))
  m.box(0,.071,.054,w-.042,.059,.156,s.timber)
  m.box(0,ceiling,.072,w,.038,.152,s.edge,0,true)
  for(const sign of [-1,1]){
    const width=Math.min(w*.237,.62)
    const anchor=(w*.5-width*.5)*sign
    for(let i=0;i<10;i++){
      const x=(i/10-.5)*width+anchor,u=x+width/10,z=i%2?.095:.169,b=.267-z
      m.quad([u,.052,b],[u,ceiling,b],[x,ceiling,z],[x,.052,z],s.drape,-.1,-1,(i+1)/10,1)
    }
    m.box(sign*(w*.5-.023),.057,.085,.043,ceiling-.057,.153,cloth(0x847d76,9))
  }
  m.place(x,0,z,a,1,from)
}

function media(m:Fabric,x:number,z:number,w:number,h:number,a:number,s:Style){
  const start=m.data.length
  const tv=Math.min(2.147,w*.628,(h-.936)*1.38),screenH=tv*.5625
  const bottom=Math.max(.612,Math.min(.864,h*.491-screenH*.5))
  const panel=Math.min(w-.073,tv+.755),offset=s.feature===1?0:w*.064*(s.feature===0?1:-1)
  m.box(0,.019,0,w,h-.035,.061,s.colour)
  if(s.feature===0||s.feature===2){
    const width=Math.min(w*.302,1.043)
    const x=(s.feature===0?-1:1)*(w-width)*.5
    battens(m,x,.047,.049,width,h-.093,0,s.timber,.083)
    m.box(offset,.314,.185,panel,Math.min(h-.472,bottom+screenH+.098),.091,s.feature===0?s.top:s.field)
    m.box(offset,.282,.142,panel-.14,.032,.071,cove,0,true)
  }else{
    const width=Math.max(.132,(w-panel)*.5)
    if(s.feature===1)battens(m,0,.109,.031,w-.164,h-.189,0,s.timber,.096)
    for(const sign of [-1,1]){
      m.box(sign*(w*.5-width*.43),.026,.174,.042,h-.066,.024,s.edge)
      m.box(sign*(w*.5-width*.43-.049),.118,.166,.019,h-.263,.021,cove)
    }
    m.box(offset,.234,.161,panel,h-.325,.095,s.feature===1?s.colour:s.timber)
  }
  // Wall-mounted screen, sound bar and a floating handleless console.
  m.box(offset,bottom-.022,.264,tv+.048,screenH+.044,.058,black,0,true)
  m.box(offset,bottom,.294,tv,screenH,.011,screen)
  if(s.pick(18,4)!==0)m.sign(offset,bottom,.301,tv,screenH,swatch(s.pick(16,2)?13:15,0,0xc2cbd2))
  m.box(offset+tv*.442,bottom-.014,.302,.012,.006,.008,cove)
  const consoleW=Math.min(w-.08,tv+1.09),n=Math.ceil(consoleW/.76)
  m.box(0,.159,.308,consoleW,.253,.397,graphite,0,true)
  for(let i=0;i<n;i++)m.box((i+.5-n*.5)*consoleW/n,.172,.517,consoleW/n-.011,.243,.029,s.feature===1?s.timber:s.cupboard)
  m.box(0,.414,.322,consoleW+.018,.027,.46,s.top)
  m.box(offset,.448,.401,tv*.731,.073,.098,black)
  m.box(0,.143,.397,consoleW-.094,.017,.028,cove,0,true)
  if(consoleW>1.7)fig(m,-s.side*(consoleW/2-.192),.444,.402,.421,s.field)
  m.place(x,0,z,a,1,start)
}

export function lightZone(m:Fabric,x:number,z:number,w:number,d:number,h:number,s:Style){
  if(Math.min(w,d)<.73||h<1.626)return
  const r=Math.min(.684,Math.min(w,d)*.168)
  if(w>2.619&&d>2.114&&h>2.544)lightTray(m,x,h,z,w-.451,d-.39,s.task?cove:opal)
  if(h>2.474&&r>.361){
    const base=Math.max(2.13,h-(s.task===1?.762:.592))
    pendant(m,x,base,z,r,h,s)
  }else{
    m.cylinder(x,h-.201,z,r*.796,.062,12,s.edge)
    m.cap(Array.from({length:12},(_,i)=>[x+r*.73*Math.cos(i*pi/6),z+r*.73*Math.sin(i*pi/6)]),h-.205,opal,true)
  }
}

/** The sofa faces a media wall, with a single piece chaise or a
 * separate return seat. In narrower spaces turn the room across the
 * apartment, leaving the entry aisle along its front edge. */
export function lounge(m:Fabric,x:number,z:number,w:number,d:number,h:number,s:Style,sideWall:boolean,accentWall=true){
  const k=m.data.length,a=sideWall?s.side*semi:0
  const width=sideWall?d:w,depth=sideWall?w:d
  const rear=-depth*.5+.071
  if(accentWall)media(m,0,rear,Math.min(width-.128,4.975),h,0,s)
  const span=Math.min(width-.438,3.46),seat=Math.min(depth*.5-.558,rear+4.208)
  const chaise=depth>3.642&&span>2.469&&s.sofa!==2?-s.side:0
  const sofa=s.sofa===1?flax:s.couch
  seating(m,seat,span,s,chaise,sofa)
  const center=rear+(seat-rear)*.51
  mat(m,0,.011,center+.158,Math.min(width-.232,3.922),Math.min(depth-.841,3.151),s.rug)
  if(depth>2.888){
    nestingTables(m,chaise?.276*chaise:0,.015,center+.077,.056*s.side,s.pick(38,3))
  }
  if(width>4.458&&depth>3.496){
    const loc=(width*.5-.526)*(chaise?-s.side:s.side)
    sectional(m,loc,.006,center-.332,1.016,loc>0?1.11:-1.11,s.accent,linen)
  }
  if(width-span>1.041)fig(m,s.side*(width*.5-.362),.015,seat,.973,s.field)
  lightZone(m,0,center,Math.min(width,5.24),Math.min(depth,4.619),h,s)
  m.place(x,0,z,a,1,k)
}

/** Bed, low reading pendants, contrasting folded duvet and storage. */
export function bedroom(m:Fabric,x:number,z:number,w:number,d:number,h:number,a:number,s:Style,enclosed=true){
  const start=m.data.length,floor=-d*.5+.105
  const wide=w>3.66,width=Math.min(w-1.032,wide?1.873:1.523)
  const center=w>4.062?-.345:0,edge=Math.min(width+.887,w-.178)
  m.box(center,0,floor,edge,Math.min(1.234,h-.311),.139,s.timber)
  for(const side of [-1,1]){
    const at=center+side*(width*.5+.244)
    m.box(at,.165,floor+.245,.399,.296,.347,s.cupboard)
    m.box(at,.464,floor+.245,.421,.029,.369,s.top)
    m.box(at,.316,floor+.421,.369,.015,.022,s.edge)
    globe(m,at,Math.min(1.156,h-.291),floor+.256,.106,h,s.edge)
    cushion(m,center+side*width*.251,.189,floor+.155,width*.49,.921,.157,s.couch,.094)
  }
  const bedZ=floor+1.183
  mat(m,center,.012,bedZ+.253,Math.min(w-.917,width+.931),2.062,(s.rug+2)%4)
  m.box(center,.037,bedZ,width-.112,.179,1.916,graphite)
  cushion(m,center,.131,bedZ,width+.063,.206,2.038,s.couch,.067)
  cushion(m,center,.351,bedZ,width,.241,1.953,linen,.085)
  cushion(m,center,.58,bedZ+.261,width+.036,.113,1.478,flax,.104)
  for(const side of [-1,1]){
    cushion(m,center+side*width*.243,.587,bedZ-.721,width*.449,.16,.467,chalk,.117)
    cushion(m,center+side*width*.216,.636,bedZ-.451,width*.336,.193,.312,s.accent,.088)
  }
  m.box(center,.689,bedZ+.713,width+.045,.039,.422,s.couch)
  for(const sign of [-1,1])m.box(center+sign*(width/2+.022),.264,bedZ+.713,.025,.437,.422,s.couch)
  if(h>2.127)print(m,center,1.388,floor-.032,Math.min(1.705,edge-.421),Math.min(h-1.546,.861),0,s.art,s.edge)
  if(w>4.062){
    const span=Math.min(1.886,d-1.266)
    closet(m,w*.5-.327,floor+.212+span/2,span,h,semi,s)
  }
  // A footboard print set across the front edge would float in open
  // plans and can overlap a bedroom door. Hang it on the side return.
  if(enclosed&&d>5.193&&w>3.111)print(m,-w*.5+.092,1.028,floor+3.462,1.319,.776,-semi,(s.art-11)%4+12,s.edge)
  if(enclosed&&w>3.09)sheers(m,-w*.5+.099,floor+1.447,Math.min(d-.814,1.632),h,-semi,s)
  lightZone(m,0,.216,w-.345,d-.381,h,s)
  m.place(x,0,z,a,1,start)
}

export function closet(m:Fabric,x:number,z:number,w:number,h:number,a:number,s:Style){
  const from=m.data.length,n=Math.max(2,Math.ceil(w/.593)),height=Math.min(2.496,h-.084)
  m.box(0,.031,0,w,height-.032,.548,s.timber)
  for(let j=0;j<n;j++){
    const u=(j-(n-1)/2)*w/n
    m.box(u,.127,.285,w/n-.015,height-.158,.035,j===n-1?s.timber:s.cupboard)
    m.box(u+(j%2===0?1:-1)*(w/(2*n)-.063),.728,.325,.022,.618,.041,s.edge)
  }
  m.place(x,0,z,a,1,from)
}

export function workNook(m:Fabric,x:number,z:number,w:number,h:number,a:number,s:Style){
  const from=m.data.length
  table(m,0,0,.469,0,w,.668,.749,s.timber)
  m.box(0,.764,.301,.236,.212,.13,graphite)
  m.box(0,.912,.287,.82,.479,.063,graphite)
  m.sign(0,.936,.322,.771,.434,swatch(15))
  m.box(0,.768,.624,.483,.018,.134,graphite)
  m.box(.372,.765,.621,.066,.03,.091,s.field)
  if(w>1.638)notebooks(m,-w*.387,.766,.444,s.seed)
  chair(m,0,0,1.162,pi,s.couch)
  if(h>2.186)print(m,0,1.571,.047,w*.717,.512,0,14,s.edge)
  m.place(x,0,z,a,1,from)
}
