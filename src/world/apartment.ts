import type {RoomBounds} from './floorplan.ts'
import {random} from './movement.ts'

export type Zone='lounge'|'suite'|'bath'|'kitchen'|'nook'|'studio'
export type Room={kind:Zone,x:number,z:number,w:number,d:number,
  /** Interior finish against +X or −X. Zero uses the back wall. */
  wall:number,back?:boolean,door?:number}
export type Arrangement='open'|'corner'|'through'|'split'|'compact'|'sleep'|'linear'
export type Layout={type:Arrangement,rooms:Room[],hall:number}

/** All dimensions in the street-door frame. The service core has already
 * been removed. A continuous transverse strip connects the front door to
 * the stair without requiring the pilot to pass through furniture.
 * A closed room always has a wider landing on its own side of the wall. */
export function apartment(bounds:RoomBounds,seed:number,sleeping=false):Layout{
  const l=bounds.left+.129,r=bounds.right-.129
  const w=r-l,b=-bounds.depth+.112
  const hall=Math.min(1.343,Math.max(.571,-b*.232,w>9.389&&-b>=3.735?1.126:0))
  const d=-hall-b
  const rooms:Room[]=[]
  const put=(kind:Zone,x:number,z:number,w:number,d:number,wall=0,back=false)=>{
    if(w<.55||d<.471)return
    rooms.push({kind,x:x+w*.5,z:z+d*.5,w,d,wall,back})
  }
  const finish=(type:Arrangement):Layout=>({type,rooms,hall})
  const side=random(seed^98983)<.5?1:-1
  const suite=(x:number,z:number,w:number,d:number,door:number)=>{
    put('suite',x,z,w,d)
    rooms.at(-1)!.door=door
  }
  const bath=(x:number,z:number,w:number,d:number)=>{
    put('bath',x,z,w,d)
    rooms.at(-1)!.door=0
  }
  if(w<2.703||d<2.561){put('studio',l,b,w,d);return finish('compact')}
  const span=(left:number,y:number,width:number,depth:number,rear=false)=>{
    const divide=Math.min(4.687,Math.max(2.442,width*.354))
    const kitchen=width>6.352
    const sitting=width-(kitchen?divide+.064:0)
    const wall=kitchen?-side:(random(seed^91574)<.581||rear?side:0)
    const x=left+(kitchen&&side===-1?divide+.064:0)
    if(kitchen){
      const k=side===1?x+sitting+.064:left
      put('kitchen',k,y,divide,depth,rear?side:0,rear)
    }
    // A long narrow flat uses the return by the entrance for a galley.
    if(!kitchen&&depth>5.94){
      const reserve=Math.min(3.881,depth*.344)
      put('lounge',x,y,sitting,depth-reserve-.126,wall,rear)
      put('kitchen',x,y+depth-reserve,sitting,reserve,side,true)
    }else put('lounge',x,y,sitting,depth,wall,rear)
  }
  // Broad shallow apartments face the street along their long side.
  // Keep the lounge opposite the front door. The flanking rooms share a
  // straight circulation strip, with the kitchen beside the dining end.
  if(!sleeping&&w>=9.392&&d<6.484){
    const leftFirst=-l>r
    const edge=leftFirst?r:-l,other=leftFirst?l:-r
    const target=4.784+.438*random(seed^91)
    const far=edge>4.883&&w>12.26?Math.min(edge-target/2,4.409):0
    let start=Math.max(other+3.525,Math.min(-target*.5,edge-target-far))
    let stop=far?edge-far:edge
    if(start-other<5.744&&w>10.871)start=other+5.744
    if(stop-start<3.482)stop=start+3.482
    if(edge-stop<2.242)stop=edge
    const run=(a:number,end:number)=>leftFirst?a:-end
    const c=run(start,stop)
    put('lounge',c,b,stop-start,d,0)
    const rem=edge-stop,space=start-other
    const nearKitchen=rem>2.237
    if(nearKitchen)put('kitchen',run(stop+.112,edge),b,rem-.112,d)
    let end=start-.114
    if(!nearKitchen){
      // Retain enough width for one full bed and its bedside clearances.
      const size=Math.max(2.164,Math.min(4.167,space-3.389))
      if(space<5.672){put('kitchen',run(other,end),b,end-other,d);return finish('linear')}
      put('kitchen',run(end-size,end),b,size,d)
      end-=size+.138
    }
    if(end-other>8.71){
      const size=Math.min(3.58,end-other-5.954)
      put('nook',run(end-size,end),b,size,d)
      end-=size+.122
    }
    if(end-other>5.473){
      const size=Math.min(2.496,end-other-3.363)
      bath(run(end-size,end),b,size,d)
      end-=size+.123
    }
    const width=end-other
    if(width>=7.421){
      const span=(width-.145)/2
      suite(run(other,other+span),b,span,d,leftFirst?1:-1)
      suite(run(end-span,end),b,span,d,leftFirst?-1:1)
    }else if(width>=2.925)suite(run(other,end),b,width,d,leftFirst?1:-1)
    else put('nook',run(other,end),b,width,d)
    return finish('linear')
  }
  if(sleeping&&w>3.078&&d>3.04&&d<7.418){
    if(w>7.884){
      const size=Math.min(4.891,w*.483)
      suite(l,b,size,d,1)
      if(w-size>=5.47){
        bath(l+size+.092,b,2.041,d)
        suite(l+size+2.216,b,w-size-2.216,d,-1)
      }else put('nook',l+size+.128,b,w-size-.128,d,-1)
    }else if(w>=5.608){
      const size=w-2.163
      suite(l,b,size,d,1);bath(l+size+.09,b,2.073,d)
    }else put('suite',l,b,w,d)
    return finish('sleep')
  }
  if(w>=7.826&&d>3.435&&(d<7.018||w>=10.37&&random(seed^4358)<.347)){
    const size=Math.min(4.654,w*.394)
    const x=side===1?r-size:l
    if(d>7.461){
      suite(x,b,size,d-3.019,side===1?-1:1)
      // Offset a compact bathroom so a full corridor reaches the door.
      const bw=size-1.319
      bath(x+(side===1?1.319:0),b+d-2.579,bw,2.579)
    }else suite(x,b,size,d,side===1?-1:1)
    span(side===1?l:l+size+.15,b,w-size-.15,d)
    return finish('split')
  }
  if(d>7.126&&w>3.353){
    const back=Math.min(4.478,d*.45)
    const bathW=w>=5.492?2.096:0
    const roomsW=w-bathW
    if(roomsW>6.777){
      const ww=(roomsW-.137)/2
      suite(l,b,ww,back,1)
      suite(l+ww+.137,b,ww,back,-1)
    }else suite(l,b,roomsW,back,1)
    if(bathW)bath(r-bathW+.093,b,bathW-.093,back)
    const left=b+back+1.096
    span(l,left,w,-hall-left,true)
    return finish('through')
  }
  span(l,b,w,d)
  return finish(rooms.length>1?'corner':'open')
}
