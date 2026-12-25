import {Fabric,TAU,ivory,stone,metal,paint,light,timber,brass,type Surface,type Vec} from './fabric.ts'
import {decor} from './furnishings.ts'
import {caption} from './exhibition.ts'

/** Dedicated 4 × 4 interior sheet. Single frames and tiled swatches
 * share one sampler, selected using the same packet as coloured plaster. */
export const sample=(index:number,repeat=0,tint=0xffffff):Surface=>[5,tint,-32-index,repeat]
export const stars=sample(0,2.651,0xd8d6ce),oak=sample(1,2.607,0xf4eee6),birch=sample(3,2.25,0xddc8af)
export const cream=paint(0xf0e9d9),ceiling=stone(0xfff9f3),gold=metal(0xd6a653,.607)
export const green=sample(7,.463),blue=paint(0x37565c),cherry=timber(0x8c5030,true)
export const cognac=timber(0x8d542e),teak=decor(6,1.36,0xc8b5ac),black=decor(14,1.511)
export const silk=sample(5,.873),garnet=paint(0x8d1d34),rice=paint(0xfffcf4),marble=decor(13,2.09)
export const bulb=light(0xffe7ab,3.14,1.481),opal=light(0xfff3d4,1.742,.976)
const amber=metal(0xad7438,.544),bronze=metal(0x66513e,.383),mirror=metal(0xacc7cb,.71)
const pi=Math.PI

/** Local +Z is the furnished side. A door is drawn with a real open
 * reveal. Its gilded leaves are folded into the adjacent rooms. */
export function panelWall(m:Fabric,x:number,z:number,w:number,h:number,mat:Surface=cream,a=0){
  if(w<.08)return
  const k=m.data.length
  m.box(0,.013,0,w,h,.166,mat)
  m.box(0,.019,0,w,.204,.237,ivory)
  m.box(0,.215,0,w,.026,.262,gold)
  m.box(0,h-.241,0,w,.153,.291,ivory)
  m.box(0,h-.273,0,w,.032,.313,gold)
  m.box(0,h-.088,0,w,.109,.428,ceiling)
  if(w>2){
    m.box(0,1.023,0,w,.074,.211,ivory)
    m.box(0,1.087,0,w,.021,.227,brass)
  }
  m.place(x,0,z,a,1,k)
}
export function partition(m:Fabric,x:number,z:number,w:number,h:number,a=0,door=2.361,offset=0,mat=cream,opening=3.633){
  const k=m.data.length
  const y=Math.min(opening,h-.303)
  for(const s of [-1,1]){
    const length=.5*(w-door)-offset*s
    if(length>0)panelWall(m,offset+s*(door+length)/2,0,length,h,mat)
    const u=offset+s*(door*.5+.084)
    m.box(u,0,0,.167,y+.341,.311,ivory)
    m.box(u,0,0,.063,y+.264,.352,gold)
    m.box(u,.012,0,.237,.211,.371,ivory)
    m.box(u,y-.067,0,.279,.148,.374,ivory,0,true)
  }
  m.box(offset,y,0,door+.057,h-y,.164,mat,0,true)
  m.box(offset,y,0,door+.491,.181,.302,ivory,0,true)
  m.box(offset,y+.162,0,door+.561,.048,.341,brass,0,true)
  m.box(offset,y+.221,0,door+.742,.108,.397,ivory,0,true)
  m.place(x,0,z,a,1,k)
}

/** High glazed windows behind sheer fabric. Curtain rods and the deep
 * heads project their shadows onto the pelmet. */
export function stateWindow(m:Fabric,x:number,z:number,w:number,h:number,a=0,pink=false){
  const k=m.data.length
  const base=.222,top=h-.59
  m.box(0,base-.098,.093,w+.174,top-base+.267,.121,ivory)
  m.sign(0,base,.159,w,top-base,sample(2,-1))
  m.box(0,.111,.192,w+.331,.113,.296,marble)
  m.box(0,top,.193,w+.393,.218,.418,pink?gold:ivory,0,true)
  m.box(0,top-.033,.261,w+.427,.062,.301,gold,0,true)
  m.sign(0,top+.017,.412,w+.266,.18,sample(11))
  for(const s of [-1,1]){
    const u=(w*.5+.046)*s
    m.box(u,base,.209,.119,top-base,.19,ivory)
    m.box(u,base,.307,.034,top-base,.02,gold)
    if(pink){
      drape(m,u-s*.241,top,.579,s)
    }
  }
  m.place(x,0,z,a,1,k)
}
export function drape(m:Fabric,u:number,h:number,z:number,side:number){
  const point=(j:number,t:number):Vec=>{
    const spread=.912-.67*Math.sin(t*pi)
    return [u+(j/10-.5)*spread+side*.282*Math.sin(t*pi),h*(1-t)+.107*t,z+.082*Math.cos(j*pi)]
  }
  for(let i=0;i<8;i++)for(let j=0;j<10;j++){
    const a=i/8,b=(i+1)/8
    m.quad(point(j+1,b),point(j+1,a),point(j,a),point(j,b),silk,-.09,-h/8,(j+1)*.09,h*b)
  }
  m.cylinder(u+side*.269,h*.452,z,.193,.076,8,gold,gold,.141)
}

export function statePainting(m:Fabric,x:number,y:number,z:number,w:number,h:number,index:number,a=0,trim:Surface=gold,label=false){
  const k=m.data.length
  m.box(0,0,.058,w,h,.102,trim,0,true)
  m.box(0,.043,.11,w-.089,h-.086,.041,bronze)
  m.box(0,.073,.154,w-.144,h-.145,.021,gold)
  m.sign(0,.092,.177,w-.184,h-.184,sample(index))
  for(const s of [-1,1]){
    m.box((w/2-.046)*s,.048,.132,.049,h-.096,.066,trim)
    m.box(0,s===1?h-.069:.026,.132,w-.094,.047,.068,trim)
  }
  if(label)caption(m,w*.5-.137,-.299,.078,.347)
  m.place(x,y,z,a,1,k)
}

export function carpet(m:Fabric,x:number,z:number,w:number,d:number,index=8,y=.031){
  const a=x-w*.5,b=x+w*.5,p=z-d*.5,q=z+d*.5
  m.quad([a,y,p],[a,y,q],[b,y,q],[b,y,p],sample(index),1,1)
  for(const s of [-1,1])m.box(x,y-.011,z+s*d*.5,w,.01,.066,ivory)
}
export function column(m:Fabric,x:number,z:number,h:number,r=.371){
  m.box(x,0,z,r*2.93,.247,r*2.93,ivory)
  m.lathe(x,z,[[r*1.396,.243],[r*1.39,.306],[r*1.213,.392],[r*1.127,.417],[r*1.117,.539],
    [r*1.026,.654],[r*.9,h-.732],[r*1.124,h-.588],[r*1.182,h-.377],[r*1.432,h-.274]],18,cream)
  m.ring(x,.437,z,r*1.212,r*.16,.063,16,gold)
  m.ring(x,h-.797,z,r*.992,.061,.069,16,gold)
  m.ring(x,h-.429,z,r*1.238,r*.203,.097,18,gold)
  for(let j=0;j<16;j++){
    const a=j*TAU/16
    const p=(q:number,y:number):Vec=>[x+r*q*Math.cos(a),y,z+r*q*Math.sin(a)]
    m.rod(p(.949,h-.704),p(1.224,h-.426),.069,gold,4,.139)
  }
  m.box(x,h-.296,z,r*2.77,.152,r*2.77,ivory,0,true)
  m.box(x,h-.161,z,r*3.119,.178,r*3.119,cream,0,true)
}

type LightSize={r:number,n:number,drop:number}
const classic={r:.656,n:10,drop:2.057}
export function chandelier(m:Fabric,x:number,top:number,z:number,{r,n,drop}:LightSize=classic){
  const centre=top-drop,y=centre+r*.492
  m.cylinder(x,top-.074,z,r*.651,.084,16,ivory)
  m.ring(x,top-.135,z,r*.406,.047,.092,14,gold)
  m.rod([x,top-.074,z],[x,centre,z],.048,gold,6)
  m.lathe(x,z,[[.02,centre-.241],[r*.19,centre-.08],[r*.392,centre],[r*.42,centre+r*.126],
    [r*.224,centre+r*.22],[r*.169,y],[r*.29,y+r*.224],[r*.177,y+r*.337],[.019,y+r*.427]],11,gold)
  m.ring(x,centre+r*.027,z,r*.93,.027,.065,22,gold)
  const b=Math.min(.129,.161*r)
  for(let j=0;j<n;j++){
    const a=j*TAU/n
    const p=(q:number,t:number):Vec=>[x+r*q*Math.cos(a),t,z+r*q*Math.sin(a)]
    const [u,,v]=p(1,0)
    m.rod(p(.31,centre+.063),p(.799,centre-.069),.051,amber)
    m.rod(p(.799,centre-.069),p(1,y),.051,gold)
    m.cylinder(u,y-.027,v,b*.932,.046,7,gold)
    m.lathe(u,v,[[b*.269,y+.016],[b*.757,y+.093],[b*.58,y+.199],[.013,y+.281]],7,bulb)
    if(j%2===0){
      m.rod(p(.827,centre+.063),p(.111,y+.394),.024,gold)
      m.rod(p(.853,centre+.058),p(.853,centre-.314),.028,opal)
      m.rod(p(.853,centre-.327),p(.853,centre-.218),.017,opal,4,.082)
    }
  }
  m.rod([x,centre-.282,z],[x,centre-.117,z],.108,opal,6,.169,true)
  m.ring(x,centre+.081,z,r*.692,r*.301,.047,16,bulb)
}

/** Matched wall lights with a pair of upward curling brass stems. */
export function sconce(m:Fabric,x:number,y:number,z:number,a=0){
  const k=m.data.length
  m.box(0,0,.054,.123,.431,.083,bronze)
  for(const s of [-1,1]){
    m.rod([0,.071,.059],[s*.166,.183,.221],.042,gold)
    m.rod([s*.166,.183,.221],[s*.164,.379,.213],.043,gold)
    m.cylinder(s*.163,.34,.214,.071,.052,7,amber)
    m.lathe(s*.164,.216,[[.027,.384],[.074,.479],[.069,.54],[.019,.627]],7,bulb)
  }
  m.place(x,y,z,a,1,k)
}
export function standingGlass(m:Fabric,x:number,y:number,z:number,w:number,h:number,a=0){
  const k=m.data.length
  m.box(0,0,.063,w,h,.126,gold)
  m.box(0,.049,.136,w-.111,h-.107,.039,mirror)
  m.sign(0,.056,.158,w-.127,h-.122,[5,0xb9c8c8,-24,m.data.length/12+1])
  for(const s of [-1,1])m.box(s*(w/2-.044),.044,.131,.057,h-.088,.061,amber)
  m.place(x,y,z,a,1,k)
}
