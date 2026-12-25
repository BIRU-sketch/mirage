import {Fabric,stone,screen,paint} from './fabric.ts'
import {stairs} from './stairs.ts'
import {terraceDoor} from '../centenary.ts'
import {decor} from './furnishings.ts'
const cream=paint(0xf0e9d9),teak=decor(6,1.36,0xc8b5ac),marble=decor(13,2.09)

export function terraceEntry(m:Fabric){
  const from=161.287-161.919
  const x=terraceDoor
  m.box(x,from-.769,-31.611,5.347,.768-from,1.513,stone(0xae987e))
  m.box(x,-.069,-31.632,5.401,.082,1.431,marble)
  stairs(m,{from:[x,-33.852],to:[x,-32.318],base:from,rise:-from+.019,width:4.982,steps:4})
  for(const s of [-1,1]){
    const u=x+s*2.683
    m.box(u,from-.263,-32.527,.543,1.31,3.379,cream)
    m.box(u,.401,-32.533,.566,.082,3.401,teak)
    m.box(u,.471,-32.579,.617,.073,3.472,marble)
  }
  m.box(x,2.42,-31.366,3.242,.951,.252,teak)
  m.sign(x,2.461,-31.519,3.081,.799,screen(202,.62),Math.PI)
}
