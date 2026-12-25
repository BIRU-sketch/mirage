import {Fabric,circle,metal,timber,stone,paint,light,brass,ivory,iron,TAU,type XZ,type Surface} from './fabric.ts'
import {arc,radial,pol} from './radial.ts'
import {seatingRails} from './audience.ts'
import {tierSpecs,tierHeight,tierRadius,ringLandings} from '../summit.ts'
import {openings} from './access.ts'
import {coreStairs,slab} from './circulation.ts'
import {chair,notebooks} from './joinery.ts'
import {soft,dark,levelNumber,spot,rail} from './offices.ts'
import {decor} from './furnishings.ts'
import {stairs} from './stairs.ts'
import {carve} from './openings.ts'
import {sun,portrait} from './unionArt.ts'
import type {Venue} from '../venues.ts'

const ochre=timber(0xbd8752,true),sand=timber(0xd2a672),chestnut=timber(0x804727)
const ecru=stone(0xe4d2b4),gilt=metal(0xb78f5f,.49),bronze=metal(0x785232,.38)
const gallery=decor(5,.376,0x4b5774),wool=paint(0x192d45)
const east=light(0xffdc94,1.56,.693),lit=light(0xfff8dc,1.71,.96)
const ceilingY=21.149,wall=30.153,deckR=22.817
const circleOf=(r:number)=>circle(0,0,r,r,96)
function ribbon(m:Fabric,r:number,from:number,to:number,y:number,h:number,mat:Surface,n=84){
  const p:XZ[]=[]
  for(let j=0;j<=n;j++)p.push(radial(r,from+(to-from)*j/n))
  m.link(p,y,p,y+h,mat,0,true,false)
}

function drum(m:Fabric,v:Venue){
  const enclosure=circleOf(wall)
  m.cap(enclosure,.014,gallery)
  ribbon(m,wall,0,TAU,0,ceilingY+.223,ochre,96)
  for(let k=0;k<72;k++){
    const a=TAU*k/72,[x,z]=radial(wall-.049,a)
    m.box(x,0,z,.141,ceilingY,.16,chestnut,-a)
    if(k%6===0){
      const h=5.223
      const [u,w]=radial(wall-.083,a)
      m.box(u,h,w,.077,ceilingY-h,.191,east,-a)
    }
  }
  m.ring(0,.027,0,wall,.143,.179,96,bronze)
  for(const y of ringLandings.slice(1))m.ring(0,y-.047,0,wall,.196,.313,96,chestnut)
  for(const g of v.entries){
    const start=m.data.length
    for(const s of [-1,1]){
      m.box(s*2.772,.015,0,1.953,4.113,.491,chestnut)
      m.box(s*1.938,0,.322,.227,3.483,.173,bronze)
      m.box(s*1.919,.988,.417,.058,.785,.073,brass)
    }
    m.box(0,3.087,0,7.394,1.037,.527,chestnut)
    m.box(0,3.588,.285,.68,.247,.041,paint(0x0a6743))
    m.box(0,3.685,.321,.47,.026,.026,lit)
    m.place(g.x-Math.sin(-g.a!)*.267,0,g.z-Math.cos(g.a!)*.267,Math.PI+g.a!,1,start)
    carve(m,{...g,y:.01,a:g.a!})
  }
}

/** Each row sits on a circular tread. The soffit, half steps, lights
 * and back circulation decks use exactly the same pitch as the seats. */
function galleryTier(m:Fabric,v:Venue,i:number){
  const {rows,pitch,angle,rise}=tierSpecs[i]
  const y=ringLandings[i],first=tierRadius(i,0)-pitch*.5,last=tierRadius(i,rows-1)+pitch*.5
  const h=tierHeight(i,0)
  const n=90
  for(let j=0;j<rows;j++){
    const x=tierRadius(i,j),level=tierHeight(i,j)
    const underside=i?level-.435:0
    arc(m,underside,level-underside,x,pitch+.006,-angle,angle,i?ecru:gallery,n,gallery)
    if(j&&i){
      for(let k=1;k<6;k++){
        const a=angle*(k/3-1),[u,w]=radial(x-pitch/2-.173,a)
        m.box(u,level-rise,w,.914,rise/2,.348,gallery,-a)
        m.box(u,level-rise/2-.035,w,.843,.027,.353,gilt,-a)
      }
    }
  }
  if(!i){
    arc(m,.016,tierHeight(0,6)-.016,tierRadius(0,6)+pitch*.5+.466,.944,-angle,angle,gallery,n)
    for(let k=-2;k<=2;k++){
      const a=angle*k/3
      stairs(m,{from:radial(last+1.833,a),to:radial(last-.007,a),base:.022,rise:tierHeight(0,rows-1)-.022,width:1.336,steps:6,handrails:0})
    }
    return
  }
  const under=y-.456
  // A continuous deck below the rake with holes for the shared core.
  const open=openings(v,i),holes=[circleOf(deckR),...open],out=circleOf(wall)
  slab(m,out,holes,y,gallery)
  slab(m,out,holes,under,ecru,true)
  for(const h of holes)m.walls(h.slice().reverse(),under,.456,ecru)
  coreStairs(m,v.stair!,ringLandings[i-1]+.014,y-ringLandings[i-1],i===2)
  levelNumber(m,25.954,y+1.632,-1.167,i,Math.PI/2,1.21)
  arc(m,under,.455,(last+deckR)*.5,deckR-last+.055,-angle,angle,ecru,90,gallery,true)
  const path=(r:number)=>Array.from({length:n+1},(_,j)=>radial(r,angle*(1-2*j/n)))
  m.link(path(first),h-.652,path(last),under-.117,ecru,0,true,false)
  arc(m,h-.681,1.471,first-.064,.271,-angle,angle,sand,n,bronze,true)
  arc(m,h-.668,.066,first-.182,.066,-angle,angle,east,n)
  for(let j=0;j<64;j++){
    const a=angle*(1-j/32)
    m.rod(pol(first,a,h+.758),pol(first,a,h+1.066),.062,dark)
    if(j%3===0){
      const [x,z]=radial(first+2.917,a)
      spot(m,x,h-.653+(under-.117-h+.652)*2.917/(last-first),z,.107)
    }
  }
  arc(m,h+1.034,.069,first,.092,-angle,angle,dark,n,dark,true)
  for(const s of [-1,1]){
    const a=s*angle
    m.rod(pol(first,a,h+1.016),pol(last,a,y+1.021),.094,bronze,6)
    for(let j=0;j<rows;j++){
      const r=tierRadius(i,j),t=tierHeight(i,j)
      m.rod(pol(r,a,t),pol(r,a,t+1.031),.054,iron)
      const q=(r:number,y:number)=>pol(r,a,y)
      const p=q(r-pitch*.5,t),b=q(r+pitch*.5,t)
      const t0=q(r-pitch*.5,t-.867),t1=q(r+pitch*.5,t-.867)
      if(s===-1)m.quad(t0,p,b,t1,sand);else m.quad(t1,b,p,t0,sand)
    }
    arc(m,y-.039,1.066,deckR+.066,.152,s*angle,s*2.447,sand,7,dark)
  }
}

/** Suspended luminous dish, folded reflector blades and the shallow
 * diamond ribs under the translucent roof. */
function reflector(m:Fabric){
  m.ring(0,ceilingY,0,wall+.131,wall-14.66,.267,96,stone(0xb3a58e))
  m.ring(0,ceilingY-.198,0,15.193,.474,.461,96,sand)
  m.ring(0,ceilingY-.202,0,14.955,.081,.049,96,lit)
  const roof=light(0xd0e7fe,1.063,1.215)
  const zinc=metal(0xa69d88,.377)
  const top=(r:number)=>24.318-.0147*r*r
  const band=(r:number,d:number)=>Array.from({length:72},(_,j)=>radial(r,TAU*(j+d)/72))
  for(let k=0;k<7;k++){
    const r=14.773*k/7,s=14.773*(k+1)/7
    const invert=k%2===0
    if(k===0)m.cap(circle(0,0,s,s,72,0,TAU/144),top(s),roof,true)
    else m.link(band(s,invert?.5:0),top(s),band(r,invert?0:.5),top(r),roof)
    for(let j=0;j<72;j++){
      const a=(j+(invert?0:.5))*TAU/72
      if(k<2&&j%3)continue
      for(const sign of [-1,1])m.rod(pol(s,a+sign*TAU/144,top(s)-.082),pol(r,a,top(r)-.082),.044,zinc)
    }
  }
  for(let i=0;i<72;i++){
    const a=i*TAU/72
    for(const r of [17.335,24.976,28.461]){
      if(i%2===1&&r<27)continue
      const [x,z]=radial(r,a)
      spot(m,x,ceilingY,z,.147)
    }
    const [x,z]=radial(14.672,a)
    m.box(x,ceilingY-.178,z,.057,.457,.063,gilt,-a)
  }
}

function tableArc(m:Fabric,r:number,y:number,count:number){
  const q=.547
  arc(m,y,.676,r,.599,Math.PI-q,Math.PI+q,ochre,52)
  arc(m,y+.657,.101,r,.859,Math.PI-q-.004,Math.PI+q+.004,chestnut,52,sand,true)
  arc(m,y+.555,.033,r-.327,.047,Math.PI-q,Math.PI+q,east,52)
  for(let j=0;j<count;j++){
    const a=(j/(count-1)-.5)*(q*2-.063)
    const [x,z]=radial(r+.759,Math.PI-a)
    chair(m,x,y,z,a,wool)
    const k=m.data.length
    m.box(0,.761,0,.307,.113,.083,dark)
    m.box(0,.785,.044,.257,.038,.008,ivory)
    m.rod([.224,.76,0],[.191,1.036,-.065],.021,dark,5)
    m.rod([.191,1.036,-.065],[.128,1.131,-.193],.034,iron,6)
    m.box(-.104,.763,-.207,.307,.013,.184,ivory)
    if(j%3===1)notebooks(m,-.379,.76,-.028,j*217)
    const p=pol(r-.061,Math.PI-a,y)
    m.place(...p,a,1,k)
  }
}

function dais(m:Fabric){
  // The upper balconies stop short of this sound-reflecting wall.
  const range=.861
  const from=Math.PI-range,to=Math.PI+range
  ribbon(m,deckR-.079,from,to,0,ceilingY+.08,ochre,56)
  for(const h of [5.097,12.316,19.36]){
    arc(m,h,1.091,deckR-.139,.381,from,to,sand,50,ecru,true)
    arc(m,h-.027,.031,deckR-.347,.045,from,to,east,50)
  }
  for(let j=-43;j<=43;j++){
    const a=Math.PI+j*range/43,[x,z]=radial(deckR-.134,a)
    if(Math.abs(x)>5.061)m.box(x,0,z,.041,ceilingY,.123,chestnut,-a)
  }
  for(const s of [-1,1]){
    const a=.501*s,r=21.704
    const [x,z]=radial(r,Math.PI-a)
    portrait(m,x,3.157,z,4.869,3.384,s===1?1:3,a,1.12)
    const b=Math.PI+range*s
    rail(m,...radial(15.617,b),...radial(deckR-.188,b),15.548)
  }
  m.box(0,.011,-21.901,9.954,ceilingY,.514,chestnut)
  for(let i=-6;i<=6;i++){
    m.box(.758*i,.021,-21.561,.742,ceilingY,.194,timber(0x92613f,false,i+.01))
  }
  m.box(0,7.531,-21.445,6.141,4.912,.152,iron,0,true)
  portrait(m,0,7.66,-21.294,5.882,4.623,0,0,1.171)
  sun(m,0,5.081,-21.392,1.127)
  for(let j=-2;j<=2;j++)m.box(j*.177,13.992,-21.449,.057,4.016,.089,gilt)
  // Rising fan of desks, a press position and the speaker's rostrum.
  for(let j=0;j<8;j++){
    const r=10.259+j*.309
    arc(m,0,(j+1)*.143,(r+21.548)*.5,21.548-r,Math.PI-.711,Math.PI+.711,ochre,51,j===7?gallery:sand)
  }
  arc(m,1.133,.332,18.512,6.046,Math.PI-.703,Math.PI+.703,ochre,51,gallery)
  for(const s of [-1,1]){
    const a=Math.PI+.619*s
    stairs(m,{from:radial(14.784,a),to:radial(15.515,a),base:1.143,rise:.324,width:1.529,steps:2,handrails:0})
  }
  tableArc(m,13.832,1.148,12)
  tableArc(m,17.464,1.461,16)
  m.box(0,.019,-6.342,5.927,.124,2.792,ochre)
  m.box(0,.131,-6.31,5.69,.021,2.687,gallery)
  for(const x of [-1.536,1.536]){
    table(m,x,.153,-6.229)
  }
  m.box(4.011,1.146,-12.609,.782,1.102,.703,chestnut)
  m.box(4.011,2.238,-12.628,.949,.091,.736,sand,0,true)
  sun(m,4.011,1.817,-12.251,.234)
  for(const sign of [-1,1])m.rod([4.011+sign*.317,2.326,-12.51],[4.011+sign*.079,2.571,-12.792],.025,iron,6)
}
function table(m:Fabric,x:number,y:number,z:number){
  m.box(x,y,z,1.823,.734,.792,chestnut)
  m.box(x,y+.733,z,1.911,.064,.853,sand)
  m.box(x,y+.813,z+.163,.623,.321,.097,dark,0,true)
  m.box(x,y+.789,z-.085,.395,.016,.199,ivory)
  chair(m,x,y,z-.751,0,wool)
}

export function mandelaInterior(m:Fabric,v:Venue){
  drum(m,v)
  for(let i=0;i<3;i++)galleryTier(m,v,i)
  seatingRails(m,v.seating!)
  reflector(m)
  dais(m)
}
