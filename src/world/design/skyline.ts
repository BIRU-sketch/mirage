import {petal,flower,twist,taper,spindle,shoebox,wings} from '../vertical.ts'
import {slab} from './circulation.ts'
/** Fictional construction, 2057. The same vocabulary of interlaced metal,
 * sheltered atria and planted edges appears in different district typologies. */
import {
  type Draft,type Surface,type XZ,type Vec, Fabric,rounded,circle,screen,at,TAU,
  slate,stone,pane,metal,light,grass,brass,tile,smoke,teal,silver,iron,amber,pearl,
  ivory,ice,diagrid,
} from './fabric.ts'

const copper=metal(0xca8049,.71), oyster=metal(0xeee6d4,.63),sage=pane(0x325656,4.15,3)
const steel=metal(0x566366,.56), travertine=stone(0xe1d2ad,.64),blue=pane(0x173844,4.1,3)
const terrace=tile(0xafa797,1.8)
const ruby=light(0xff2105,9,.15)

/** A projecting ledge has a solid outside edge. The service cores and
 * the occupied space behind it remain open. */
function rimPlate(m:Fabric,outer:XZ[],inner:XZ[],y:number,h:number,finish:Surface,cover:Surface){
  m.walls(outer,y,h,finish)
  slab(m,outer,[inner],y,finish,true)
  slab(m,outer,[inner],y+h,cover)
}
function garden(t:Fabric,f:Fabric,ring:XZ[],y:number,step=2){
  const n=ring.length
  for(let i=0;i<n;i+=step){
    const j=(i+1)%n
    const [x,z]=ring[i],[u,v]=ring[j]
    const phi=Math.atan2(v-z,u-x)
    const xx=(u+x)*.46,zz=(v+z)*.46
    const width=Math.hypot(u-x,v-z)
    t.box(xx,y,zz,width*.89,1.65,1.28,grass(i%3===1?0x647837:0x3d5f38),phi)
    const h=3+i%3*.59
    if(i%5!==1){
      f.cylinder(xx,y,zz,.14,h,5,slate)
      f.dome(xx,y+h,zz,1.7+i%3*.18,1.94,grass(i%7?0x447435:0x759644),6,2,true)
    }
  }
}
function podium(m:Fabric,t:Fabric,f:Fabric,r:number,h:number,material=teal){
  const base=rounded(0,0,r*2,r*1.46,r*.33,4)
  m.prism(base,-6,h+6,material,terrace)
  const edge=rounded(0,0,r*2+1,r*1.46+1,r*.33,4)
  t.prism(edge,h-.8,1.2,travertine,terrace,true)
  t.edging(edge,h+.33,.41,.34,pearl)
  for(const x of [-1,-.66,-.33,0,.33,.66,1]){
    t.box(r*x*.73,-1,r*.747,.69,h+1,.7,brass)
    f.box(r*x*.73,-1,-r*.747,.56,h+1,.7,travertine)
  }
  garden(t,f,edge,h+.3,3)
}
function rib(p:Vec,q:Vec,t:Fabric,w:number,s:Surface){
  t.rod(p,q,w,s,5)
}

/** Six climbing floral lobes form three great loops at the crown. */
export const abeba:Draft=(m,t,f)=>{
  const curve=petal,section=flower
  podium(m,t,f,45.5,18.5)
  const paneBlue=pane(0x12343e,4.15,1)
  const yAt=(v:number)=>18+v*337
  for(let j=0;j<18;j++){
    const a=j/18,b=(j+1)/18
    const low=section(a),high=section(b)
    const y=yAt(a),h=yAt(b)
    m.link(low,y,high,h,paneBlue,y-18)
    if(j===4||j===8||j===13||j===16){
      const rim=section(b,3.25)
      rimPlate(m,rim,high,h-1.6,2,steel,terrace)
      t.edging(rim,h-1.5,.39,.32,amber)
      garden(t,f,rim,h+.34,3)
    }
    for(let i=0;i<30;i++){
      const major=i%5===0
      const p=at(curve(a,TAU*i/30,major?1.17:.18),y)
      const q=at(curve(b,TAU*i/30,major?1.17:.18),h)
      if(major){
        rib(p,q,m,2.74,i%10===0?oyster:copper)
        rib(at(curve(a,TAU*i/30,2.64),y),at(curve(b,TAU*i/30,2.64),h),t,.59,i%10===0?pearl:amber)
      }else rib(p,q,t,.46,i%2?steel:silver)
    }
    // Interlocking arcs based on the edges of the textile pattern.
    for(let k=0;k<3;k++){
      for(const dir of [-1,1]){
        const phase=(u:number)=>TAU*k/3+dir*(.47+.47*Math.cos(u*4*Math.PI))
        rib(at(curve(a,phase(a),2.24),y),at(curve(b,phase(b),2.24),h),t,1.13,brass)
      }
    }
  }
  m.cap(section(1),355,slate)
  m.cylinder(7.2,355,0,12,8.6,16,teal,slate)
  for(let j=0;j<3;j++){
    for(const dir of [-1,1]){
      const pos=(u:number):Vec=>{
        const a=TAU*j/3+dir*(1-u)*.995+.69
        const r=16.1+6.1*Math.sin(u*2.65)
        return [Math.cos(a)*r+7.2,354.4+u*37.5,Math.sin(a)*r]
      }
      for(let i=1;i<=7;i++){
        const a=pos((i-1)/7),b=pos(i/7)
        rib(a,b,m,dir<0?3.1:2.7,dir<0?oyster:copper)
        const dx=Math.cos(.69+TAU*j/3),dz=Math.sin(.69+TAU*j/3)
        rib([a[0]+dx*1.55,a[1],a[2]+dz*1.55],[b[0]+dx*1.55,b[1],b[2]+dz*1.55],t,.6,pearl)
      }
      const [x,,z]=pos(1)
      if(dir>0)t.cylinder(x,392,z,.34,2,6,ruby)
    }
  }
  t.cylinder(7.2,363.6,0,9,.5,24,steel)
  t.ring(7.2,364.11,0,7,.29,.03,24,ivory)
  t.box(7.2,364.13,0,6,.05,.35,ivory)
  for(const x of [4.4,10])t.box(x,364.13,0,.35,.05,6,ivory)
}

/** Paired residential galleries with public conservatories over the street. */
export const weaver=(east:boolean):Draft=>(m,t,f)=>{
  const h=east?218:264,dir=east?-1:1
  const shape=(u:number,extra=0)=>twist(east,u,extra)
  podium(m,t,f,east?34:38,17,smoke)
  let old=shape(0)
  for(let j=0;j<24;j++){
    const a=j/24,b=(j+1)/24,y=16+(h-16)*a,top=16+(h-16)*b
    const p=shape(b)
    m.link(old,y,p,top,east?blue:sage,y)
    for(const i of [0,3,4,7,8,11,12,15]){
      const pa=at(shape(a,1)[i],y),pb=at(shape(b,1)[i],top)
      rib(pa,pb,m,i%4===0?2.16:.94,i%4===0?oyster:brass)
    }
    const plate=shape(b,j%6===4?3.6:1.43)
    if(j%2===0 || j===23){
      rimPlate(m,plate,p,top-.68,.85,travertine,slate)
      if(j%6===4)garden(t,f,plate,top+.2)
    }
    rimPlate(t,shape(b,1.22),p,top-.34,.38,j%3?ivory:pearl,slate)
    for(let i=1;i<16;i+=4)rib(at(old[i],y),at(p[i],top),t,.5,copper)
    old=p
  }
  m.cap(old,h+.3,grass())
  m.cylinder(dir*-1.5,h,0,8.25,3,12,teal,iron)
}

export const horizon=(height:number,r:number,mode:number,seed:number):Draft=>(m,t,f)=>{
  const radius=Math.min(33,r*.80)
  const material=[blue,pane(0x483d32,3.9,1),teal,sage,pane(0x27334a,3.85,0)][seed%5]
  const trim=[brass,oyster,silver,copper][seed%4],led=[ice,amber,pearl][seed%3]
  const h0=12+seed%7
  const h=height-h0-3
  podium(m,t,f,radius,h0,material)
  if(mode===0){
    // Triangular plan and inclined crown with a double-height public terrace.
    const outline=(t:number)=>taper(radius,t)
    const y=(s:number)=>h0+h*s
    for(let i=0;i<6;i++){
      const a=i/6,b=(i+1)/6
      const pa=outline(a),pb=outline(b)
      m.link(pa,y(a)-.02,pb,y(b),diagrid(0x203645,seed%2?4:5,seed%2?1:2))
      for(let k=0;k<18;k+=3)rib(at(pa[k],y(a)),at(pb[k],y(b)),t,.95,trim)
      if(i%2===1){
        const rim=pb.map(([x,z]):XZ=>[1.106*x,1.106*z])
        rimPlate(m,rim,pb,y(b)-.88,1.04,trim,iron)
        t.edging(rim,y(b)+.28,.32,.18,led)
        if(i!==5)garden(t,f,rim,y(b)+.1,4)
      }
    }
    m.cap(outline(1),height-2.6,slate)
    t.cylinder(0,height-3,0,radius*.32,3,14,iron)
  }else if(mode===1){
    // Three linked wings. Set back the envelope only when a wing ends.
    const heights=[h0-.12,height-.36*h+.642,height-.23*h+.642,height-.12]
    for(let j=0;j<3;j++){
      const low=heights[j],top=heights[j+1],body=wings(radius,j)
      m.walls(body,low,top-low,material)
      const rim=wings(radius,j,.498)
      rimPlate(m,rim,body,top-1.032,1.032,trim,terrace)
      if(j<2)slab(m,body,[wings(radius,j+1).map(([x,z]):XZ=>[x*.995,z*.995])],top,terrace)
      else m.cap(body,top,slate)
      for(let k=0;k<body.length;k+=3){
        const [x,z]=body[k]
        t.box(x,low,z,.288,top-low,.346,trim)
        if(k%2===0)t.box(x,low,z*1.012,.092,top-low,.122,led)
      }
    }
    for(let k=0;k<2;k++){
      const dir=k?1:-1,y=heights[k+1]
      const path=rounded(dir*radius*.521,dir*2.8,radius*.463,radius*.83,3.45,2)
      for(let b=0;b<path.length;b+=3){
        const [x,z]=path[b]
        t.box(x,y,z,.837,1.042,2.563,grass())
      }
    }
    for(let j=1;j<7;j++){
      const y=h0+h*j/7
      for(const s of [-1,1])t.box(0,y,s*radius*.656,radius*.56,1.19,radius*.08,oyster,0,true)
    }
  }else if(mode===2){
    const n=6+seed%4
    for(let i=0;i<n;i++){
      const {x,z,w,d,outline:path}=shoebox(radius,i)
      const y=h0+h*i/n,hb=h/n
      m.walls(path,y-.05,hb+.053,material)
      const plate=shoebox(radius,i,1.5).outline
      rimPlate(m,plate,path,y+hb-1.5,2,trim,terrace)
      m.cap(path,y+hb+.471,terrace)
      t.edging(plate,y+hb-1,.35,.33,led)
      garden(t,f,plate,y+hb+.61,4)
      for(const v of [-1,1])for(const s of [-1,1])t.box(x+w*.28*v,y,z+s*d*.5,1.24,hb,1.038,oyster)
    }
    m.box(0,height-2.6,0,radius*.51,2.7,radius*.4,slate)
  }else{
    const count=9
    const ring=(t:number,s=0)=>spindle(radius,t,s)
    let prev=ring(0)
    for(let j=0;j<count;j++){
      const u=(j+1)/count
      const end=ring(u),y=h0+h*j/count,top=h0+h*u
      m.link(prev,y,end,top,material)
      if(j%3===2){
        const ledge=ring(u,1.9)
        rimPlate(m,ledge,end,top-.81,1,trim,terrace)
        t.edging(ledge,top-.83,.41,.18,led)
        garden(t,f,ledge,top+.18,3)
      }
      for(let i=0;i<20;i+=2){
        rib(at(prev[i],y),at(end[i],top),i%4===0?m:t,i%4===0?1.14:.39,trim)
      }
      prev=end
    }
    m.cylinder(4,height-3,0,radius*.4,3,16,material,slate)
  }
  f.cylinder(0,height,0,.2,.78,6,ruby)
}
