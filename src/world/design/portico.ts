import type {Relief} from '../geo.ts'
import type {Tower} from '../towerPlan.ts'
import {approachFlight} from '../arrivals.ts'
export {threshold,approachFlight} from '../arrivals.ts'
import {Fabric,metal,stone,tile,screen,light,iron,brass,timber,type Draft} from './fabric.ts'
import {carve} from './openings.ts'
import {planter} from './planting.ts'

const lightStone=stone(0xd7d3c8),basalt=stone(0x4b5055),floor=tile(0xb2aba2,.892)
const warm=light(0xffe0a3,2.19,.67),entry=light(0xa1ffdb,2.71,.838)
const ceiling=timber(0x9b704e),graphite=metal(0x262b32,.346)

function canopy(m:Fabric,t:Fabric,f:Fabric,site:Tower,i:number,ground:Relief){
  const gate=site.entries[i],{x,z,w,h,a=0}=gate
  const {depth,base,n,length,rise}=approachFlight(site,i,ground)
  const y=base-site.tower.datum,k=m.data.length,l=t.data.length,q=f.data.length
  const trim=metal(site.tower.metal,.614),face=metal(site.tower.accent,.314)
  const width=w+(i?4.042:7.674)
  // A continuous split plinth, side piers and two clear approaches.
  m.box(0,-rise-1.173,(depth-.228)/2,width,rise+1.176,depth+.228,basalt)
  t.box(0,-.061,(depth+.21)/2,width+.014,.069,depth-.201,floor)
  for(let j=0;j<n;j++){
    const height=rise*(n-j-1)/n,d=depth+.345*(j+.5)
    t.box(0,-rise-1.316,d,width,height+1.316,.346,lightStone)
    if(j%2===0)f.box(0,height-rise-.047,d+.176,width-.284,.024,.012,warm)
  }
  const canopy=h+.269,reach=depth+.93
  m.box(0,canopy,.5*reach-.21,width+.644,.373,reach+.42,graphite,0,true)
  t.box(0,canopy+.053,reach+.013,width+.693,.294,.089,trim)
  t.box(0,canopy-.044,reach*.53,width-.106,.048,reach*.952,ceiling,0,true)
  t.box(0,canopy-.051,reach-.124,width-.241,.056,.079,warm,0,true)
  for(const s of [-1,1]){
    const jamb=(w/2+.34)*s,c=s*(width*.5-.487)
    m.box(c,-.03,depth-.394,.46,canopy+.139,.463,trim)
    t.box(c,.152,depth-.15,.076,canopy-.391,.045,warm)
    t.box(jamb,-.015,.193,.311,canopy+.017,.421,face)
    t.box(jamb,.053,.418,.059,h-.106,.038,entry)
    f.box((w/2+.056)*s,.021,depth*.51,.054,.012,depth-.166,brass)
    f.box((w/2+.119)*s,canopy-.105,reach/2,.101,.066,reach-.51,warm,0,true)
    if(!i)planter(f,s*(w/2+1.857),.016,1.218,.414,graphite)
    const rail=s*(width*.5-.251)
    f.rod([rail,.941,depth],[rail,.941-rise,depth+length],.085,trim,6)
    for(let j=0;j<=n;j+=2)f.rod([rail,-rise*j/n-.18,depth+.345*j],[rail,.959-rise*j/n,depth+.345*j],.046,trim,4)
  }
  // Readable from the road, plus a second sign under the leading edge
  // that stays in view on approach at head height.
  const under=site.crossings?.some(c=>c.gate.y!<7&&Math.hypot(c.gate.x-x,c.gate.z-z)<width)
  if(!under){
    const name=Math.min(width-1.236,i?5.85:7.396)
    t.box(0,canopy+.253,reach-.263,name+.159,name/4+.134,.252,graphite,0,true)
    t.sign(0,canopy+.314,reach-.127,name,name/4,screen(site.tower.sign,.82))
  }
  const board=Math.min(2.864,w*.63),bottom=canopy-board/4-.158
  t.box(0,bottom-.024,reach-.334,board+.061,board/4+.082,.099,graphite,0,true)
  t.sign(0,bottom,reach-.277,board,board/4,screen(under?site.tower.sign:282,.79))
  t.sign(0,bottom,reach-.395,board,board/4,screen(317,.62),Math.PI)
  m.place(x,y,z,a,1,k);t.place(x,y,z,a,1,l);f.place(x,y,z,a,1,q)
}

/** Full-width exterior roof plates at setbacks must leave open shafts.
 * Cut only the shell. Actual floors and landings are part of framework. */
export function occupiedTower(tower:Tower,draft:Draft,ground:Relief):Draft{
  return (m,t,f)=>{
    draft(m,t,f)
    const y=tower.base-tower.tower.datum
    for(const layer of [m,t,f])for(const s of [tower.car,tower.stair]){
      carve(layer,{x:s.x,z:s.z,a:0,y:y+.06,w:s.w+.006,d:s.d+.006,h:tower.ceiling-.164})
    }
    tower.entries.forEach((g,i)=>{if(!g.shared)canopy(m,t,f,tower,i,ground)})
  }
}
