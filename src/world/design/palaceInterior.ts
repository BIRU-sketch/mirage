import {Fabric,ivory,paint,stone,brass} from './fabric.ts'
import {floorPlate,type Venue} from '../venues.ts'
import {north,south} from '../centenary.ts'
import {floorFinish} from './offices.ts'
import {carve} from './openings.ts'
import {panelWall,stateWindow,sconce,teak,marble,cream,stars,oak,ceiling} from './regency.ts'
import {audienceRooms,banquet} from './pronaos.ts'
import {lowerExhibits,traditions} from './palaceCollection.ts'
import {southWing} from './stateLibrary.ts'
import {royalApartments} from './apartments.ts'

const pi=Math.PI

function lining(m:Fabric,v:Venue,i:number,h:number){
  const start=m.indices.length,ring=floorPlate(v,i)
  for(let j=0;j<ring.length;j++){
    const [x,z]=ring[j],[u,w]=ring[(j+1)%ring.length]
    const low=Math.min(x,u)<-70.18||Math.max(x,u)>70.183
    panelWall(m,(x+u)*.5,(z+w)*.5,Math.hypot(x-u,z-w),low?5.162:h,cream,Math.atan2(w-z,u-x))
  }
  if(i===1){
    // Cap the single-storey wings at the inset of each terrace.
    m.box(75.792,5.107,4.351,11.46,.096,10.466,ceiling,0,true)
    for(const e of v.entries){
      if(e.y!==v.levels[i])continue
      carve(m,{x:e.x,z:e.z,y:.023,a:0,w:e.w,d:e.d+.528,h:e.h-.023},start)
      for(const s of [-1,1])m.box(e.x+s*(e.w/2+.062),.02,13.516,.144,e.h,.644,teak)
      m.box(e.x,e.h-.017,13.542,e.w+.362,.209,.66,ivory,0,true)
      m.box(e.x,e.h+.18,13.56,e.w+.523,.042,.696,brass,0,true)
    }
  }
}

function windows(m:Fabric,h:number,upper:boolean){
  for(let j=-19;j<=19;j++){
    const x=j*3.562
    if(!upper){
      if(Math.abs(Math.abs(x)-north)<5.051||x> -54&&x< -35.131)continue
    }
    const privateRoom=upper&&x>-59.41&&x< -46.81
    stateWindow(m,x,13.297,1.781,h,pi,privateRoom)
  }
  const row=(x:number,z:number,width:number,n:number,a=0)=>{
    for(let j=0;j<n;j++){
      const k=(j+.5-n*.5)*width/n
      const u=x+k*Math.cos(a),v=z+k*Math.sin(a)
      if(u>63.846&&v< -28.7||upper&&v< -28.8&&u>48.941)continue
      stateWindow(m,u,v,1.728,h,a)
    }
  }
  row(-48.814,-6.768,27.51,7)
  row(-22.531,-11.82,23.012,6)
  row(.006,-3.862,20.392,5)
  row(25.896,-19.103,30.642,8)
  row(55.9,-30.612,28.48,7)
  row(69.995,-15.848,28.86,8,pi*.5)
  if(upper)row(69.995,6.111,14.314,4,pi*.5)
}
export function palaceInterior(m:Fabric,v:Venue,i:number){
  const h=floorFinish(m,v,i,[marble,oak,stars][i],ceiling)
  if(i===0){
    lowerExhibits(m,h)
    return
  }
  lining(m,v,i,h)
  windows(m,h,i===2)
  if(i===1){
    southWing(m,h)
    audienceRooms(m,h)
    banquet(m,h)
    traditions(m,h)
  }else royalApartments(m,h)
}
