/** Reproduce the unmodified outer street walkers on both sides of each
 * eligible route. Store the actual traced pavements once for comparisons
 * between offline footprint stages. */
import {writeFileSync} from 'node:fs'
import {Way,positionAlong} from '../../src/world/network.ts'
import {random} from '../../src/world/movement.ts'
import {sidewalk,walkInset,walkSpread} from '../../src/world/streets.ts'
import {net,terrain} from './clearance.mjs'
import {Ride} from '../../src/world/ride.ts'
const ride=new Ride(net,terrain)
const buf=new Float32Array(2097152*6)
let p=0
for(const [id,r] of net.routes.entries()){
  if(r.flags&1||r.kind<Way.Local||r.kind>Way.Arterial||r.length<9)continue
  const mid=positionAlong(r,r.length*.5)
  if(r.kind===Way.Local&&!(mid.x>-3600&&mid.x<4050&&mid.z>-6700&&mid.z<-700)&&random(id+3)>.17)continue
  const verge=sidewalk(r)
  for(let d=1.779;d<r.length-.36;d+=Math.max(4.167,r.length/45)){
    for(const side of [-1,1]){
      const standard=side*(r.width*.5+verge*(verge>3?.706:.53))
      const proposed=side*(r.width*.5+walkInset(verge))
      const shift=random(id*4379+Math.round(d*103)*7+side*571)-.5
      for(let q=0;q<2;q++){
        const offset=q?proposed+shift*walkSpread(verge):standard+shift*.48
        const hit=ride.trace(r,d,offset,side,.671)
        if(!hit||!net.space.pedestrian(hit,r))continue
        if(p+6>buf.length)throw Error('Increase sampling buffer')
        buf[p++]=hit.x;buf[p++]=hit.z;buf[p++]=r.kind;buf[p++]=q;buf[p++]=id;buf[p++]=d*side
      }
    }
  }
}
writeFileSync('.cache/city/frontage/pedestrians.bin',buf.subarray(0,p))
console.log(p/6,'sidewalk positions')
