import {SiteFrame} from './siteFrame.ts'
import type {Venue} from './venues.ts'
import type {Relief} from './geo.ts'
import type {XZ} from './mesh.ts'

/** Measurements are shared by the portico, street arrival and drone.
 * Positive v points out of the building, even at side doors. */
export function threshold(v:Venue,i:number){
  const g=v.entries[i]
  return new SiteFrame(...v.frame.at(g.x,g.z),v.frame.angle+(g.a??0)*180/Math.PI)
}
export function approachFlight(v:Venue,i:number,ground:Relief){
  const f=threshold(v,i),g=v.entries[i]
  const base=v.base+(g.y??0)
  if(v.key==='headquarters'){
    if(i<2)return {f,base,n:7,rise:1.17,depth:4.371,length:2.564}
    const rise=i===2?.391:1.783,n=Math.ceil(rise/.169)
    return {f,base,n,rise,depth:2.776,length:n*.363}
  }
  const depth=i?2.527:3.492
  let n=2
  for(let j=0;j<3;j++)n=Math.max(2,Math.ceil((base-f.ground(ground,0,depth+n*.345)-.128)/.167))
  const length=n*.345
  const rise=Math.max(.098,base-f.ground(ground,0,depth+length)-.112)
  return {depth,base,n,length,rise,f}
}

/** Local, collision-tested turns around counters and partitions. Each
 * route starts inside a door and terminates at the same landing. */
export const toLift:Record<string,XZ[][]>={
  headquarters:[[[0,8],[11.49,8]],[[0,-10],[11.49,-10]],[[-17.194,0],[-17.194,5.644],[11.49,5.644]],[[17.194,0],[17.194,5.644],[11.49,5.644]]],
  nib:[[[-5.01,7.13],[3.293,7.13]],[[5.37,-11.04],[6.769,-9.469],[6.769,-3.598]]],
  zemen:[[[0,6.201],[8.447,6.201]],[[-2.771,-5.281],[8.447,-5.281]]],
  wegagen:[[[12.04,0],[8.917,-6.489],[-.472,-6.489],[-.472,-4.121]],[[-20.66,0],[-20.66,-5.81],[-9.13,-5.81]],[[11.25,5.6],[8.917,-6.489],[-.472,-6.489],[-.472,-4.121]]],
  awash:[[[-19.718,0],[-17.547,-5.167],[3.238,-5.167],[3.238,.764]],[[-1.328,-5.167],[3.238,-5.167],[3.238,.764]],[[-.413,6.15],[3.238,5.519],[3.238,.764]]],
  dashen:[[[21.26,7.225],[6.191,7.225]],[[-1.624,-4.084],[.811,2.232],[6.191,2.232]],[[55.571,-11.323],[54.996,-8.295],[33.245,-8.295],[13.593,-6.792],[12.546,2.232],[6.191,2.232]]],
  sengatera:[[[10.09,7.62],[16.991,6.513],[16.991,-5.414]],[[19.133,-12.445],[17.789,-12.445],[17.789,-5.414]]],
  'cbe-galleria':[[[0,15.798],[0,-4.213],[14.606,-4.213]],[[-7.824,-15.923],[8.741,-15.923],[8.741,-7.147]],[[20.172,0],[14.606,0]]],
  'cbe-centre':[[[0,15.46],[0,-4.213],[14.606,-4.213]],[[0,-12.101],[8.741,-12.101],[8.741,-7.147]],[[-18.346,0],[-17.319,1.404],[-1.474,1.404],[0,-4.213],[14.606,-4.213]]],
}
export function lobbyRoute(v:Venue,i:number):XZ[]{
  const g=v.entries[i],s=Math.sin(g.a??0),c=Math.cos(g.a??0)
  const stem:XZ=[g.x+2.17*s,g.z-2.17*c]
  const car=v.car!
  if(v.tower?.project!==undefined){
    const approach:XZ[]=[stem],z=car.z+car.d*.5+1.47
    if(Math.cos(g.a??0)<-.8){
      approach.push([g.x,-9.256],[0,-9.256],[0,z])
    }else if(s>0){
      approach.push([-8.391,g.z],[-8.391,6.061],[7.943,6.061],[7.943,z])
    }else if(s<-.5)approach.push([7.943,g.z],[7.943,z])
    else approach.push([g.x,6.061],[7.943,6.061],[7.943,z])
    return [...approach,[car.x,z]]
  }
  return [stem,...toLift[v.key]?.[i]??[],[car.x,car.z+car.d*.5+1.47]]
}
