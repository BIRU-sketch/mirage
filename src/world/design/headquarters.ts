import {headquartersWing} from './headOffice.ts'
import {Fabric,metal,timber,paint,brass,stone,iron,ivory,silver,screen,light,TAU,type Vec,type Surface} from './fabric.ts'
import {decor,walnut,parlourPlant,settee,picture} from './furnishings.ts'
import {table,softSeat} from './joinery.ts'
import {rosette} from './planting.ts'
import {office,floorFinish,soft,spot,levelNumber,counter,hangingSign,bronze,dark,rail} from './offices.ts'
import type {Venue} from '../venues.ts'

const honey=decor(6,2.376,0xf9d29b)
const amber=light(0xffcb78,1.67,.83)
const violet=light(0xa178e2,1.728,.44)
const ink=metal(0x1c2025,.376),grey=metal(0x5e625f,.59)
const granite=decor(14,1.438,0xa5a8af)
const marble=decor(13,1.875)
const plum=paint(0x593951)

/** The tower curtain wall is viewed from inside. Mullion positions follow
 * its segments. No second coat of exterior glass blocks the actual city. */
function mullions(m:Fabric,v:Venue,y:number,entry=false){
  const outline=v.perimeter
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[u,w]=outline[(i+1)%outline.length]
    const phi=Math.atan2(w-z,u-x),len=Math.hypot(w-z,u-x)
    const n=Math.max(1,Math.round(len/2.497))
    for(let j=0;j<n;j++){
      const a=x+(u-x)*j/n,b=z+(w-z)*j/n
      if(entry&&v.entries.some(g=>Math.hypot(g.x-a,g.z-b)<g.w*.5+.252))continue
      m.box(a,.013,b,.143,y,.171,ink,phi)
    }
    for(const k of [.145,1.013,y-.35]){
      const door=entry&&v.entries.find(g=>Math.hypot(g.x-(x+u)*.5,g.z-(z+w)*.5)<.8)
      if(door){
        const width=(len-door.w)*.5-.139
        for(const side of [-1,1]){
          const offset=side*(len-width)*.5
          m.box(offset*Math.cos(phi)+(x+u)*.5,k,offset*Math.sin(phi)+(z+w)*.5,width,.107,.179,ink,phi)
        }
      }else m.box((x+u)*.5,k,(z+w)*.5,len+.037,.105,.18,ink,phi)
    }
  }
}

/** Triangular folded baffles with a warm, concealed linear strip on
 * the leading edge. Their pitch changes across the canopy. */
function origami(m:Fabric,h:number){
  for(let i=-4;i<=4;i++)for(let j=-2;j<=2;j++){
    const x=i*5.864,z=j*6.167
    if(Math.abs(i)===4&&Math.abs(j)===2)continue
    const left:Vec=[x-2.921,h-.077,z-3.06],right:Vec=[x+2.921,h-.077,z-3.06]
    const back:Vec=[x-2.921,h-.077,z+3.06],far:Vec=[x+2.921,h-.077,z+3.06]
    const point:Vec=[x+1.527*Math.sin(i*1.47+j),h-.697,z-.654]
    const shell=[left,right,far,back]
    for(let k=0;k<4;k++){
      const tint=[0xb1a995,0xd6cab0,0xccc4b8,0xede3cd][(k+i+8)%4]
      m.triangle(shell[k],shell[(k+1)%4],point,stone(tint))
    }
    m.rod(point,[back[0],h-.116,back[2]],.072,soft,4,.09)
    spot(m,x-2.18,h-.19,z-2.617,.092)
  }
}
function bouquet(m:Fabric,x:number,y:number,z:number){
  m.lathe(x,z,[[.167,y],[.231,y+.107],[.187,y+.351],[.143,y+.412]],11,ivory)
  rosette(m,x,y+.309,z,.364,.414,12,.48)
  for(let j=0;j<9;j++){
    const a=j*2.39996,h=y+.724+.114*Math.cos(a*2.1)
    const u=x+.208*Math.sin(a),v=z+.197*Math.cos(a)
    m.rod([x,y+.39,z],[u,h,v],.014,paint(0x5c623c),4)
    m.dome(u,h,v,.068,.075,j%2?ivory:paint(0xf4dec6),6,3,true)
  }
}

function lobby(m:Fabric,v:Venue){
  const h=floorFinish(m,v,0,granite,stone(0xf0e8df))
  mullions(m,v,h,true)
  origami(m,h)
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const x=s*19.765,z=j*8.415-12.741
      m.cylinder(x,0,z,.674,h,14,grey)
      m.cylinder(x,.018,z,.726,.213,14,ink)
      m.ring(x,h-.97,z,.763,.118,.117,14,amber)
    }
    for(let j=0;j<3;j++)m.box(s*(4.404+j*.083),.025,11.373,.026,.008,14.497,bronze)
    for(let j=0;j<2;j++){
      settee(m,15.733*s,.019,7.91+j*3.578,3.15,s*Math.PI/2,decor(3,.71))
      table(m,14.291*s,.021,7.91+j*3.578,Math.PI/2,1.611,.714,.464,marble)
    }
    parlourPlant(m,s*15.81,.027,14.46,.562)
    parlourPlant(m,s*17.652,.018,-14.673,.61)
  }
  // A honey coloured central volume, dark plaque and white island desk.
  m.box(0,.018,-2.47,9.72,h-.011,6.418,honey)
  for(const s of [-1,1]){
    m.box(s*4.929,0,-2.47,.152,h,6.618,ink)
    for(let j=0;j<7;j++){
      m.box(5.048*s,.014,.596-j*1.013,.117,h-.012,.039,violet)
      m.box(5.052*s,.047,.498-j*1.013,.141,h-.045,.066,bronze)
    }
    for(let j=0;j<2;j++)m.box(s*(2.974+j*.932),.051,.756,.018,h,.048,bronze)
    m.box(s*2.067,.021,.793,.036,h-.842,.079,violet)
  }
  m.box(0,0,.797,4.116,h-.878,.123,metal(0x191a1a,.449))
  m.sign(0,2.172,.874,3.937,.991,screen(140,.296))
  // An original geometric medallion using intersecting gold strands.
  for(let k=0;k<3;k++){
    const a=TAU*k/3
    for(let j=0;j<3;j++){
      const from=m.data.length
      m.ring(.173*Math.cos(a),0,.173*Math.sin(a),.549+j*.046,.027,.031,24,brass)
      const data=m.data
      for(let i=from;i<data.length;i+=12){
        const z=data[i+2],nz=data[i+5]
        data[i+2]=.901-data[i+1]
        data[i+1]=3.949+z
        data[i+5]=-data[i+4];data[i+4]=nz
      }
    }
  }
  counter(m,0,.02,2.821,8.085,0,marble,ivory)
  m.box(0,.089,3.262,7.93,.239,.049,ink)
  bouquet(m,2.935,1.058,2.945)
  for(let i=0;i<4;i++){
    const z=-7.143-i*2.41
    settee(m,-17.38,0,z,1.969,-Math.PI/2,plum)
  }
  const car=v.car!
  levelNumber(m,car.x,3.117,car.z+car.d*.5+.102,0,0,1.67)
  hangingSign(m,10.684,3.934,3.422,h,4.418,141)
  hangingSign(m,-11.593,3.715,6.134,h,3.119,143)
  for(let i=0;i<5;i++){
    const z=-12.651+i*3.579
    m.box(11.462,.022,z,3.966,.006,.062,bronze)
    m.box(11.462,.022,z+.108,2.41,.006,.022,brass)
  }
}

/** Eye-level gallery windows and rail are based on the inauguration
 * photographs. The Addis relief table and interpretation stations are
 * fictional visitor facilities installed for 2057. */
function observatory(m:Fabric,v:Venue,i:number){
  const h=floorFinish(m,v,i,decor(5,.457,0xd0cdc6),ivory)
  mullions(m,v,h)
  for(const [x,z] of v.perimeter){
    if(Math.abs(z)>17.92)continue
    m.box(.912*x,0,.91*z,.486,h,.441,grey)
  }
  for(const s of [-1,1]){
    for(let k=0;k<9;k++)m.box((k-4)*5.212,h-.081,s*12.117,4.82,.076,.096,soft,0,true)
    rail(m,25.91*s,-7.493,25.91*s,7.493,.023)
    if(s>0)rail(m,-16.24,17.067,16.24,17.067,.024)
    else rail(m,-16.24,-17.034,8.673,-17.034,.024)
    for(let j=-1;j<=1;j++){
      settee(m,s*17.403,.017,j*4.413,3.43,-s*Math.PI/2,decor(2,.748,0xfdebf1))
      parlourPlant(m,s*17.432,.025,j*4.416+2.256,.332)
    }
    m.box(s*4.749,0,-5.038,.197,h,5.182,walnut)
    picture(m,s*4.636,1.164,-5.038,3.18,1.958,s*Math.PI*.5)
  }
  m.box(0,0,-7.74,9.705,h,.229,ink)
  m.sign(0,1.397,-7.612,6.24,1.56,screen(142,.394))
  // Circular exhibition table with a small brass relief of the tower.
  m.cylinder(.3,.018,4.379,1.79,.843,24,walnut,brass)
  m.cylinder(.3,.861,4.379,2.392,.086,32,ink,granite)
  for(let k=0;k<3;k++)m.ring(.3,.949,4.379,.81+k*.313,.026,.013,36,bronze)
  m.box(.3,.952,4.379,.371,1.263,.212,brass)
  for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
    if(!j&&!k)continue
    const d=.113+.41*(1+Math.cos(j*84+k*65))*.5
    m.box(.3+j*.439,.954,4.379+.439*k,.284,d,.253,bronze,.28)
  }
  for(let k=-3;k<=3;k++){
    const x=k*6.48,s=k%2
    m.cylinder(x,.021,15.422,.209,.061,9,iron)
    m.cylinder(x,.082,15.422,.047,1.028,8,grey)
    m.box(x,1.089,15.422,.814,.341,.107,ink)
    m.sign(x,1.135,15.364,.728,.182,screen(142,.521),Math.PI)
    if(s)softSeat(m,x,.024,12.638,0,plum)
  }
  levelNumber(m,11.49,3.16,-15.381,48,0,2.026)
  hangingSign(m,7.843,3.361,-11.884,h,3.764,141)
}

export function headquarters(m:Fabric,v:Venue,i:number){
  if(i===0)lobby(m,v)
  else if(i===48)observatory(m,v,i)
  else if([1,11,24,37,46,47].includes(i))mullions(m,v,headquartersWing(m,v,i))
  else office(m,v,i)
}
