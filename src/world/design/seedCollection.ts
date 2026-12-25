import {Fabric,TAU,paint,metal,stone,screen,light,type Vec} from './fabric.ts'
import {crystal} from './exhibition.ts'
import {plinth,plaster,steel,graphite,honey} from './exhibitBay.ts'
import {random} from '../movement.ts'

const linen=stone(0xf2dcb2),umber=paint(0x543529)
const amber=light(0xffdc93,1.875,.734),lid=metal(0xb19a66,.415)
const labels=[233,234,235,236]
const seeds=[0xd3a358,0xb57033,0xeec57a,0x473d2d]
const colors=[0xe6be78,0x864022,0xd9a858,0x281e19,0xecbe8d,0xc9d176,0x492c22,0x9f4226,0xf1e3b6]
/** A public interpretation of Ethiopia's crop conservation work. A row
 * of enlarged specimens, accession envelopes and sealed sample jars. */
export function geneBank(m:Fabric){
  plinth(m,0,0,12.172,4.371,.403,graphite,honey)
  for(const s of [-1,1]){
    const u=4.049*s
    m.box(u,.411,-1.282,3.418,2.845,.714,honey,0,true)
    m.box(u,.465,-.911,3.113,2.699,.116,umber)
    for(let i=0;i<5;i++){
      const y=.486+i*.519
      m.box(u,y,-.783,3.112,.041,.431,steel)
      m.box(u,y+.444,-.711,3.013,.034,.217,amber)
      for(let j=-5;j<=5;j++){
        const id=i*31+j*391+188*s
        const x=u+j*.271
        const paper=random(id)>.51?linen:stone(0xd2ab78)
        m.box(x,y+.043,-.756,.219,.354,.105,paper,0,true)
        m.box(x,y+.295,-.698,.177,.088,.017,plaster)
        m.box(x-.039,y+.316,-.687,.069,.016,.004,umber)
        m.box(x,y+.091,-.697,.147,.109,.029,paint(colors[Math.floor(random(id+17)*colors.length)]))
      }
    }
    m.box(u,3.14,-1.158,3.442,.192,.984,graphite)
    m.box(u,3.188,-.647,3.281,.029,.069,amber)
  }
  m.box(0,2.78,-1.643,4.883,1.122,.086,graphite)
  m.sign(0,2.811,-1.593,4.797,1.061,screen(232,.87))
  for(const s of [-1,1])m.rod([s*2.353,.383,-1.637],[s*2.353,3.573,-1.637],.089,steel,7)
  // A small family of long, short and ribbed grain cross-sections.
  for(let i=0;i<4;i++){
    const x=(i-1.5)*2.763
    const mat=paint(seeds[i])
    const height=[.512,.638,.706,.513][i]
    m.box(x,.39,.617,2.581,.481,1.968,honey)
    m.box(x,.797,.617,2.595,.084,1.991,graphite)
    m.sign(x,.427,1.609,1.693,.402,screen(labels[i],.639))
    const z=.362
    m.cylinder(x,.861,z,.663,.102,24,steel)
    m.cylinder(x,.955,z,.667,.049,24,amber)
    m.ring(x,1,z,.639,.019,1.494,24,crystal)
    m.cylinder(x,2.478,z,.656,.081,24,lid)
    m.cylinder(x,2.547,z,.622,.077,24,graphite)
    m.rod([x,.984,z],[x,1.457,z],.057,steel)
    const r=[.383,.238,.321,.391][i],y=1.77
    const k=m.data.length
    m.dome(0,0,0,r,height,mat,19,7,true,.826)
    for(let t=0;t<(i===3?7:1);t++){
      const a=t*TAU/7
      const point=(j:number):Vec=>{
        const q=j*.218-.928,b=r*Math.cos(q)*1.014
        return [Math.sin(a)*b+Math.sin(q)*.018,height*Math.sin(q),Math.cos(a)*b*.826]
      }
      for(let j=0;j<9;j++)m.rod(point(j),point(j+1),.029,i===3?graphite:umber)
    }
    m.place(x,y,z,.178*i,1,k)
    for(let j=-3;j<=3;j++){
      const u=x+j*.329
      const h=.129+.263*random(j*43+i*83)
      m.cylinder(u,.874,1.283,.124,h,9,paint(colors[(i*31+j+3)%colors.length]))
      m.ring(u,.891,1.283,.131,.009,.403,9,crystal)
      m.cylinder(u,1.282,1.283,.135,.052,9,lid)
      m.box(u,1.018,1.413,.143,.076,.01,linen)
    }
  }
}
