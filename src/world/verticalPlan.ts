import sites from '../../scripts/world/sites.json' with {type:'json'}
import {countUp,gate,shaft,stairway,halfPi,towerPlan,type Tower,type Use} from './towerPlan.ts'
import {flower,section,taper,spindle,shoebox,twist,wings} from './vertical.ts'
import {rounded,type XZ} from './design/fabric.ts'
import {span} from './spans.ts'

// Terrain datum (metres above the project origin) and entry plinth were
// surveyed against the same relief grid that places the street mesh.
// Variant -1 is Abeba, -2 is the pair of linked residential towers.
const survey:[string,string,number,number,number,number,Use,number,number][]=[
  ['abeba','Abeba',-1,-36,163.962,1.859,'hotel',0x914629,0xf1bd73],
  ['weavers','Weavers',-2,0,155.634,1.493,'apartment',0x255055,0xb88551],
  ['weavers-east','Weavers East',-2,0,155.428,0.985,'apartment',0x415f82,0xd2d7ca],
  ['abay','Abay',0,-34,168.28,1.725,'business',0x284a66,0xd1ac70],
  ['tibeb','Tibeb',1,-36,176.553,2.251,'studio',0x70432f,0xf2e4bf],
  ['saba','Saba',2,7,152.103,1.173,'hotel',0x6c354c,0xc19164],
  ['adwa-heights','Adwa Heights',1,5,156.894,1.087,'business',0x364933,0xd9bb85],
  ['sol','Sol',3,-34,158.188,1.435,'apartment',0x9b5234,0xeeae64],
  ['horizon','Horizon',2,7,162.195,1.197,'studio',0x234954,0xb9d8d4],
  ['atlas','Atlas',1,7,164.228,1.236,'business',0x294477,0xc4cdca],
  ['birhan','Birhan',0,-22,142.013,2.343,'hotel',0x714123,0xdbb56d],
  ['yeka','Yeka',3,32,185.775,3.264,'apartment',0x3e543a,0xceb679],
  ['megenagna','Megenagna',1,25,175.795,1.794,'business',0x703a21,0xe1cb84],
  ['habesha','Habesha',2,-44,130.462,1.325,'hotel',0x793532,0xdea87e],
  ['kality','Kality',1,20,-30.834,0.645,'studio',0x49453e,0xdf8541],
  ['bole-helix','Bole Helix',3,-18,143.633,1.063,'hotel',0x46415c,0xd9c98d],
  ['ayat','Ayat',0,-16,298.391,4.374,'apartment',0x65684f,0xe1c195],
]
export type Project={index:number,mode:number,r:number,roof:number,shoulder:number,east:boolean}
export const projects=new Map<string,Project>()

function rise(low:number,high:number){
  return countUp(low,high,Math.max(1,Math.round((high-low)/3.996)))
}
function plan([key,site,mode,angle,datum,start,use,accent,metal]:typeof survey[number],i:number){
  const [,x,z,size,height]=sites.find(row=>row[0]===site)! as [string,number,number,number,number]
  const index=i-3,east=i===2
  const r=i===0?45.5:i===1?38:east?34:Math.min(33,size*.8)
  const shoulder=i===0?18.5:mode===-2?17:12+index%7
  const roof=i===0?355:mode===1?height-.12:height-3
  projects.set(key,{index,mode,r,roof,shoulder,east})
  const podium=rounded(0,0,2*r,1.46*r,r*.33,4)
  const main=shoulder+.431,first=start+Math.min(5.354,(main-start)*.526)
  const base=[start,...rise(first,main)]
  const h=height-3-shoulder
  const wall=(u:number)=>mode===-1?flower(u):mode===-2?twist(east,u):mode===0?taper(r,u):spindle(r,u)
  const cuts=[main]
  if(mode===1)cuts.push(height-.36*h+.651,height-.23*h+.651)
  if(mode===2)for(let j=1;j<6+index%4;j++)cuts.push(shoulder+h*j/(6+index%4)+.538)
  if(mode===-2)for(const y of [104.699,187.693])cuts.push(y+155.634-datum,y+155.634-datum+(y<150?5.837:4.399))
  if(mode===-1)for(const j of [5,9,14,17])cuts.push(18+337*j/18+.421)
  cuts.push(roof)
  const decks=[...base],outlines:XZ[][]=base.map(()=>podium)
  for(let k=0;k<cuts.length-1;k++){
    const flat=mode===1?wings(r,k):mode===2?shoebox(r,k).outline:undefined
    const foot=mode===-1?18:mode===-2?16:shoulder
    const segments=mode===-1?18:mode===-2?24:mode===0?6:9
    for(const y of rise(cuts[k],cuts[k+1])){
      decks.push(y)
      outlines.push(flat??section((y-foot)/(roof-foot),segments,wall))
    }
  }
  decks.push(roof)
  // Centres are in metres along each frontage. There is no external
  // door against an adjoining parcel, even on the rounded podiums.
  const front=key==='abay'?10.36:key==='sol'?-11.326:0
  const entries=[gate(front,r*.73+.184,0,r<26?4.93:6.261,3.656)]
  if(key!=='ayat')entries.push(gate(key==='birhan'?-5.24:0,-r*.73-.184,Math.PI,4.531,3.471))
  if(key!=='adwa-heights'&&key!=='birhan'){
    entries.push(gate(r+.098,key==='saba'?-4.573:key==='sol'?-3.682:4.23,-halfPi,4.331,3.432))
  }
  if(!['ayat','saba','atlas','birhan'].includes(key)){
    entries.push(gate(-r-.098,key==='habesha'?-3.851:key==='bole-helix'?1.17:4.23,halfPi,4.331,3.432))
  }
  const tower=towerPlan({
    key,site,title:i===0?'Abeba Tower':i===1?'Weavers West':i===2?'Weavers East':site,
    frame:[x,datum,z,angle],decks,outline:k=>outlines[k],entries,
    stair:stairway(-4.316,-2.607,7.268,2.151),car:shaft(4.374,-5.428,3.068,3.109),
    identity:{use,seed:i+7,sign:i===0?8:i<3?299+i:300+i,accent,metal,podium:base.length,project:i},
  })
  if(![1,2].includes(mode))tower.tower.end=wall(1)
  return tower
}
export const towers=survey.map(plan)

/** Locate a gallery across the full width of the opening, even where
 * the tangent of the twisting glass is oblique to the bridge. */
function portal(v:Tower,i:number,s:number,w:number){
  const xs:number[]=[]
  for(const k of [i,i+1]){
    const ring=v.footprint![k]
    let last=ring.at(-1)!
    for(const p of ring){
      for(const z of [-w/2,0,w/2]){
        if((last[1]>z)===(p[1]>z))continue
        const u=(z-last[1])/(p[1]-last[1])
        const x=(last[0]+(p[0]-last[0])*u)*s
        if(x>0)xs.push(x)
      }
      if(Math.abs(p[1])<w/2&&p[0]*s>0)xs.push(p[0]*s)
      last=p
    }
  }
  return {edge:Math.min(...xs)-.246,depth:Math.max(...xs)-Math.min(...xs)+6.25}
}
const [,west,east]=towers
for(const [y,w,h] of [[104.699,8.94,4.969],[187.693,6.848,3.763]]){
  const landing=(v:Tower)=>v.levels.findIndex(n=>Math.abs(v.base+n-west.tower.datum-y)<.016)
  const i=landing(west),j=landing(east)
  const a=portal(west,i,1,w),b=portal(east,j,-1,w)
  span(west,east,a.edge,0,-halfPi,east.frame.x-west.frame.x-a.edge-b.edge,i,j,w,h)
  // Cut through all external fins, even as the gallery meets the flank
  // at an angle. Keep the inner end of each cut narrowly bounded.
  for(const [tower,p] of [[west,a],[east,b]] as const){
    const gate=tower.entries.at(-1)!
    const s=tower===west?1:-1
    gate.x+=s*(p.depth*.5-.856)
    gate.d=p.depth
  }
}
