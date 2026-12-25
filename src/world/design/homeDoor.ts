import {Fabric} from './fabric.ts'
import type {Style} from './homeStyle.ts'
import {graphite,cove} from './contemporary.ts'

/** Powder-coated return and flush veneer leaf, parked against the jamb.
 * Keep the pull bar behind the stop so a narrow doorway stays passable. */
export function surround(m:Fabric,w:number,h:number,s:Style,space=Infinity){
  for(const sign of [-1,1]){
    m.box(sign*(w/2+.06),0,0,.124,h+.121,.268,graphite,0,true)
    m.box(sign*(w/2+.019),.021,.144,.031,h-.036,.022,s.edge)
    m.box(sign*(w/2+.033),.019,-.14,.031,h-.033,.028,s.timber)
  }
  m.box(0,h,0,w+.251,.129,.27,graphite,0,true)
  m.box(0,-.047,0,w+.024,.064,.295,s.top,0,true)
  m.box(0,h+.03,.147,w*.876,.042,.063,cove,0,true)
  // Slide the leaf into a parallel pocket. A swinging panel across the
  // transverse hall made the right half of a narrow flat unreachable.
  const edge=w/2+.082
  const panel=Math.min(w,space-edge-.048)
  if(panel<.27)return
  const from=m.data.length
  m.box(-panel*.5,.018,0,panel-.028,h-.024,.056,s.timber,0,true)
  for(const side of [-1,1]){
    const u=-.143
    m.box(u,.057,.037*side,.075,h-.107,.011,graphite)
    m.box(u,.712,.058*side,.033,.656,.025,s.edge)
    for(const y of [.761,1.316])m.box(u,y,.048*side,.028,.029,.041,s.edge)
    if(panel>.378)for(let i=1;i<4;i++)m.box(-panel*.5-.064,h*i/4,.029*side,panel-.253,.009,.008,graphite)
  }
  m.place(edge,0,-.142,Math.PI,1,from)
}
