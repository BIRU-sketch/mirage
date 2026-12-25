import {Fabric,paint,metal,stone,tile,light,type Vec} from './fabric.ts'
import {graphite,flax,opal,cove,swatch,travertine,chalk,ringLamp,print,cloth} from './contemporary.ts'
import type {Style} from './homeStyle.ts'
import {table,chair} from './joinery.ts'
import {fig,globe} from './living.ts'
import {cushion} from './furnishings.ts'

const black=metal(0x17191e,.316),chrome=metal(0xc8cbd2,.741),glaze=metal(0xf1f1ed,.361)
const inset=paint(0x6d7072),screen=metal(0x1b232c,.448)
const pi=Math.PI
function tap(m:Fabric,x:number,y:number,z:number){
  m.cylinder(x,y,z,.029,.292,7,chrome)
  m.box(x,y+.273,z+.083,.043,.043,.211,chrome)
  m.cylinder(x,y+.233,z+.174,.024,.069,6,chrome)
  m.box(x+.051,y+.144,z,.098,.023,.026,chrome)
}

/** A fitted galley in metres. Local positive z always faces the cook. */
export function galley(m:Fabric,x:number,z:number,w:number,h:number,a:number,s:Style){
  const k=m.data.length
  const tall=w>2.517&&h>2.157,span=w-(tall?.784:0),cx=(span-w)*.5
  const n=Math.max(2,Math.ceil(span/.682)),top=Math.min(h-.197,2.384),run=span/n
  const front=s.feature===1?s.timber:s.cupboard
  m.box(cx,.019,.261,span-.064,.172,.488,graphite)
  m.box(cx,.137,.287,span,.716,.542,s.timber)
  m.box(cx,.85,.331,span+.011,.047,.678,s.top,0,true)
  m.box(cx,.89,.025,span,top-.898,.058,s.top)
  const oven=span>1.25&&n>2?n-1:-1
  const sink=n>=4?1:0
  for(let i=0;i<n;i++){
    const u=cx+run*(i+.5-n/2)
    if(i===oven){
      m.box(u,.127,.568,run-.011,.72,.055,black)
      m.box(u,.215,.602,run-.085,.446,.016,screen)
      m.box(u,.651,.638,run-.068,.039,.039,chrome)
      for(const t of [-1,1])m.cylinder(u+t*run*.351,.744,.609,.024,.058,6,chrome)
      m.box(u,.893,.325,run-.035,.02,.462,black)
      for(const p of [-1,1])for(const q of [-1,1])m.ring(u+p*run*.23,.911,.312+.106*q,.079,.006,.005,12,inset)
    }else{
      const parts=i===sink?1:3
      for(let j=0;j<parts;j++)m.box(u,.145+j*.686/parts,.572,run-.012,.684/parts-.012,.04,front)
    }
    if(top>1.764){
      m.box(u,1.516,.191,run-.015,top-1.518,.357,s.task===0?s.timber:s.field,0,true)
      if(i===oven)m.box(u,1.467,.242,run,.058,.429,graphite,0,true)
    }
  }
  const at=cx+run*(sink+.5-n/2)
  m.box(at,.892,.351,run-.028,.016,.392,chrome)
  m.box(at,.904,.358,run-.091,.009,.328,inset)
  m.box(at,.91,.358,run-.139,.006,.289,screen)
  tap(m,at,.894,.123)
  if(top>1.764)m.box(cx,1.499,.271,span-.042,.017,.055,cove,0,true)
  if(span>2.506)fig(m,-w/2+.183,.899,.311,.501,s.field)
  if(tall){
    const r=w/2-.378
    m.box(r,.032,.327,.736,top-.036,.657,s.timber)
    const height=Math.min(top-.112,1.986)
    for(const [y,t] of [[.098,.54],[.659,height-.578]]){
      m.box(r,y,.65,.692,t,.06,s.feature===0?chrome:graphite)
      m.box(r-.279,y+t*.371,.704,.029,t*.49,.042,s.edge)
    }
    m.box(r,1.395,.684,.193,.067,.011,screen)
    m.box(r,1.429,.694,.069,.011,.014,opal)
  }
  m.place(x,0,z,a,1,k)
}

/** Dining clearances include the chair pull-back on both long sides. */
export function dining(m:Fabric,x:number,z:number,w:number,d:number,h:number,a:number,s:Style,count=4){
  const k=m.data.length,n=Math.max(1,Math.min(count/2,Math.floor((w-.132)/.732)))
  const length=Math.min(n*.811+.183,w-.12),span=Math.min(1.077,d-1.232)
  table(m,0,.012,0,0,length,span,.754,s.pick(79,2)?s.top:s.timber)
  for(let j=0;j<n;j++)for(const sign of [-1,1]){
    const u=length*((j+.5)/n-.5)
    chair(m,u,.016,(span*.5+.254)*sign,sign===1?pi:0,j%2?flax:s.couch)
    m.cylinder(u,.776,sign*span*.298,.124,.014,10,glaze)
    m.ring(u,.789,sign*span*.298,.113,.014,.011,10,glaze)
    m.box(u+.168,.777,sign*span*.298,.014,.011,.17,s.edge)
  }
  if(span>.713)fig(m,0,.778,0,.463,s.field)
  for(let j=-1;j<=1;j++)globe(m,j*length*.299,h-.661-.147*(j===0?1:0),0,.098,h,s.edge)
  m.place(x,0,z,a,1,k)
}

export function island(m:Fabric,x:number,z:number,w:number,h:number,a:number,s:Style){
  const k=m.data.length
  m.box(0,.017,0,w-.157,.12,.699,graphite)
  m.box(0,.131,0,w-.084,.714,.751,s.timber)
  m.box(0,.846,.119,w,.061,1.058,s.top,0,true)
  for(const side of [-1,1])m.box(side*(w*.5-.028),.019,.119,.061,.878,1.058,s.top)
  const n=Math.floor(w/.811)
  for(let i=0;i<n;i++){
    const u=w*((i+.5)/n-.5)
    m.cylinder(u,.023,.781,.24,.029,10,black)
    m.cylinder(u,.044,.781,.051,.546,7,s.edge)
    m.ring(u,.294,.781,.183,.015,.021,10,s.edge)
    cushion(m,u,.593,.781,.433,.096,.401,s.couch)
    cushion(m,u,.652,.964,.441,.326,.091,s.couch)
  }
  m.box(0,h-.727,0,w*.773,.048,.067,black,0,true)
  m.box(0,h-.751,0,w*.751,.026,.038,opal,0,true)
  for(const side of [-1,1])m.box(side*w*.294,h-.702,0,.012,.727,.012,graphite)
  m.place(x,0,z,a,1,k)
}

/** Private tiled washroom with flush shower and floating vanity.
 * All services are against the back or side wall. */
export function washroom(m:Fabric,x:number,z:number,w:number,d:number,h:number,s:Style){
  const start=m.data.length,b=-d*.5+.109,l=-w*.5+.127,r=w*.5-.127
  m.box(0,.002,0,w-.073,.015,d-.066,tile(0xb6b2ad,.496))
  m.box(0,.014,b,w-.104,h-.021,.083,travertine)
  m.box(l-.016,.019,0,.082,h-.024,d-.174,s.top)
  m.box(r+.017,.019,0,.082,h-.024,d-.174,tile(0xd9d3c8,.419))
  const u=r-.415
  m.box(u,.286,b+.283,.79,.494,.428,s.timber,0,true)
  m.box(u,.781,b+.296,.811,.055,.477,s.top)
  m.cylinder(u,.835,b+.339,.183,.092,14,glaze,glaze,.155)
  m.cylinder(u,.922,b+.339,.146,.012,14,inset,inset,.111)
  tap(m,u,.829,b+.115)
  m.box(u,1.151,b+.064,.699,.843,.058,s.edge)
  m.box(u,1.184,b+.103,.633,.777,.021,metal(0x9aa6ad,.863))
  for(const t of [-1,1])m.box(u+.33*t,1.193,b+.117,.016,.767,.014,opal)
  const toilet=l+.367
  m.box(toilet,.063,b+.163,.454,.912,.186,chalk)
  m.cylinder(toilet,.082,b+.451,.194,.327,12,glaze,glaze,.281)
  m.cylinder(toilet,.405,b+.451,.202,.069,12,chalk,chalk,.298)
  m.box(toilet,.687,b+.264,.203,.113,.018,chrome)
  if(d>2.146){
    const v=b+d-.774
    m.box(l+.117,.026,v,.034,.009,.46,chrome)
    m.rod([l+.091,.827,v],[l+.091,h-.344,v],.035,chrome,6)
    m.rod([l+.091,h-.352,v],[l+.568,h-.352,v],.037,chrome,6)
    m.cylinder(l+.487,h-.421,v,.158,.041,10,chrome)
    m.box(l+.09,.874,v,.065,.047,.297,chrome)
    m.box(r-.148,1.216,v-.161,.031,.047,.658,s.edge)
    m.box(r-.169,.705,v-.161,.05,.56,.439,flax)
  }
  m.box(0,h-.092,0,.311,.074,.311,opal,0,true)
  m.place(x,0,z,0,1,start)
}
