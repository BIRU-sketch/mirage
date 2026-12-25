import {skywalk} from './span.ts'
import {terraceEntry} from './palaceSteps.ts'
import {bridge,ecaApproach} from './ecaBridge.ts'
import {publicSites,floorPlate,liftAt,type Venue,type Entry} from '../venues.ts'
import {SiteFrame} from '../siteFrame.ts'
import {Fabric,brass,silver,ivory,stone,metal,light,tile,screen,rectangle,type XZ,type Surface} from './fabric.ts'
import {slab,liftWell,type Lift} from './circulation.ts'
import {carve} from './openings.ts'
import {stairs} from './stairs.ts'
import {degrees} from '../geo.ts'

const jamb=metal(0x403e38,.46),bronze=metal(0x976d42,.48)
const pearl=light(0xfff3cb,1.41,.71)
const paving=stone(0x9a9486,.59)
export function arrival(m:Fabric,entry:Entry,trim:Surface=jamb,sill=.4955){
  const {x,z,w,h,a=0,y=0}=entry
  const start=m.data.length
  for(const s of [-1,1]){
    const u=s*(w/2+.058)
    m.box(u,0,0,.171,h+.246,.391,trim,0,true)
    m.box(u,0,.209,.101,h+.165,.062,silver)
    m.box(u,0,-.218,.056,h+.092,.052,brass)
    m.box(u,.093,.245,.059,h-.21,.037,pearl)
    if(w>4.38){
      m.box(w*.398*s,.014,0,.077,h,.099,trim)
      m.box(w*.397*s,.999,.074,.093,.913,.093,bronze,0,true)
    }
  }
  m.box(0,h,.008,w+.373,.206,.418,trim,0,true)
  m.box(0,h-.016,.005,w-.087,.036,.083,pearl,0,true)
  // Tower glazing is carved through the full wall thickness, including
  // the exposed end of the portico slab. Bridge it with the stone sill.
  m.box(0,-.073,(sill-.4635)*.5,w+.374,.104,sill+.4635,paving,0,true)
  m.place(x,y,z,a,1,start)
}
export function courtyard(v:Venue,level:number){
  return v.court&&level<v.court.floors?[v.court.ring]:[]
}
export function openings(v:Venue,level=1,plate=level){
  const holes:XZ[][]=courtyard(v,plate)
  if(level===0)return holes
  for(const item of [v.stair,v.car]){
    if(item)holes.push(rectangle(item.x,item.z,item.w-.024,item.d-.022,item.a??0))
  }
  if(v.atrium&&level>=v.atrium.first)holes.push(v.atrium.ring)
  return holes
}

/** Permanent plates remain physical at every height, even before the room
 * worker arrives. The sparse shape is shared by the mapped and 2057 sites. */
export function framework(m:Fabric,v:Venue){
  const levels=v.levels
  const deck=tile(0xb9b5ae,1.127)
  const first=m.data.length
  const bank=v.key==='headquarters'
  const under=bank?stone(0xaca9a2):ivory
  if(!v.hall){
    for(let j=0;j<levels.length;j++){
      const y=levels[j],holes=openings(v,j)
      slab(m,floorPlate(v,j),holes,y,deck)
      if(j){
        slab(m,floorPlate(v,j),holes,y-.286,under,true)
        for(const ring of holes)m.walls(ring.slice().reverse(),y-.286,.286,under)
      }
    }
    m.cap(v.tower?.end??floorPlate(v,levels.length-1),v.ceiling,under,true)
  }
  const shaft=liftAt(v,true)
  if(shaft)liftWell(m,shaft,bank?metal(0x978058,.33):v.key==='mazegaja'?metal(0x24212b,.197):v.key==='municipal'?metal(0x474246,.269):v.key==='planetarium'?metal(0x1a1f2a,.19):v.key==='science'?metal(0x3c4248,.42):undefined,v.tower?.project!==undefined)
  m.shelter(first)
  for(const gate of v.entries)if(!gate.shared)arrival(m,gate,jamb,v.tower?Math.max(.4955,gate.d*.5+.077):.4955)
  if(v.crossings)for(const c of v.crossings)if(c.build)skywalk(m,c)
  if(v.key==='assembly')bridge(m)
  if(v.key==='palace')terraceEntry(m)
  if(v.key==='secretariat')ecaApproach(m)
  if(bank)for(const [i,g] of v.entries.entries()){
    const k=m.data.length
    if(i>1){
      const rise=i===2?.391:1.783
      m.box(0,-rise-1,1.239,11.84,rise+1.01,3.162,paving)
      m.box(0,-.096,1.374,11.857,.11,2.829,tile(0xd0caba,.91))
      const run=Math.ceil(rise/.169)*.363
      stairs(m,{from:[0,2.776+run],to:[0,2.776],base:.018-rise,rise,width:9.923,steps:Math.round(run/.363)})
      m.box(0,4.797,1.868,12.074,.353,4.174,metal(0x5b4c66),0,true)
      m.box(0,4.819,3.96,12.081,.194,.092,brass)
      for(const s of [-1,1]){
        m.cylinder(5.353*s,0,2.29,.229,4.842,10,silver)
        m.box(3.243*s,4.749,2.071,.088,.059,3.515,pearl,0,true)
      }
    }else{
    const y=-1.52
    m.box(0,y,21.24,23.16,-y+.008,4.96,paving)
    m.box(0,y,21.24,23.09,-y+.019,4.87,tile(0xb6b6b2,1.16))
    stairs(m,{from:[0,26.175],to:[0,23.611],base:-1.152,rise:1.17,width:11.07,steps:7})
    for(const s of [-1,1]){
      m.box(8.63*s,y,24.765,5.92,1.783,2.571,paving)
      m.box(8.63*s,.265,24.765,6.014,.119,2.656,stone(0x545043))
      for(let j=0;j<4;j++)m.tree((6.717+j*1.25)*s,.335,24.83,1.316+j*.143,1)
    }
    m.place(0,0,-g.z*Math.cos(g.a??0),0,1,k)
    }
    // Project both nameplates beyond the canopy fascia. The lettered
    // surface was partially buried in the metal at the street entrance.
    const z=i<2?11.001:4.116,y=i<2?5.817:4.977,w=i<2?10.102:6.488
    if(i<2){
      for(const s of [-1,1]){
        for(let j=0;j<4;j++)m.box((4.347+2.547*j)*s,5.512,5.527,.126,.08,9.802,pearl,0,true)
        m.box(9.918*s,5.659,z-.216,9.207,.073,.094,brass,0,true)
        m.box(9.918*s,5.582,z-.214,9.207,.054,.081,pearl,0,true)
        for(const x of [7,13]){
          m.cylinder(x*s,-1.187,7.76,.527,1.27,16,bronze)
          m.cylinder(x*s,.086,7.76,.519,.059,16,pearl)
        }
      }
    }
    m.box(0,y-.063,z-.137,w+.141,w*.25+.122,.219,bronze,0,true)
    m.sign(0,y,z-.022,w,w*.25,screen(0,.828))
    m.box(0,y-1.034,z-.281,3.169,.887,.125,jamb,0,true)
    m.sign(0,y-.997,z-.213,3.081,.77,screen(282,.755))
    m.sign(0,y-.997,z-.348,3.081,.77,screen(317,.683),Math.PI)
    m.place(g.x,0,g.z,g.a??0,1,k)
  }
}

/** The cuts use World coordinates. A landmark may be drafted with its
 * own local origin or in survey coordinates, and can have several skins. */
export function cutEntrances(name:string,m:Fabric){
  for(const site of publicSites){
    if(site.site!==name)continue
    for(const gate of [...(site.voids??[]),...site.entries]){
      const [x,z]=site.frame.at(gate.x,gate.z)
      carve(m,{x,z,y:site.base+(gate.y??0)-.078,a:site.frame.a+(gate.a??0),w:gate.w,h:gate.h+.078,d:gate.d})
    }
  }
}
export function localLift(car:Lift,frame:SiteFrame,y:number){
  return {...car,frame:new SiteFrame(frame.u(car.frame.x,car.frame.z),frame.v(car.frame.x,car.frame.z),(car.frame.a-frame.a)*degrees),
    levels:car.levels.map(h=>h-y)}
}
