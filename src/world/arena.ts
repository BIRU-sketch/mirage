import type {XZ} from './mesh.ts'

// Fitted to the two semicircles and tangent stands of OSM way 8110602.
export const stadium={x:-392.07,z:-3686.12,y:141,a:-41.05*Math.PI/180}
export const track={straight:84.39,radius:36.5,width:1.22,lanes:8,deck:2.77}
const {x,z,a}=stadium,c=Math.cos(a),s=Math.sin(a)
export const arenaWorld=(u:number,v:number):XZ=>[x+c*u-s*v,z+s*u+c*v]
export function stadiumRadius(X:number,Z:number){
  const u=(X-x)*c+(Z-z)*s,v=-(X-x)*s+(Z-z)*c
  return Math.hypot(u,Math.max(0,Math.abs(v)-45))
}
export function arenaFloor(X:number,Z:number){
  if(Math.abs(X-x)>114||Math.abs(Z-z)>118)return -Infinity
  const r=stadiumRadius(X,Z)
  if(r<=50.4)return stadium.y+track.deck+.09
  if(r>69)return -Infinity
  return stadium.y+4.14+Math.max(0,Math.min(22,Math.floor((r-50.4)/.762)))*.448
}
export function reservedArena(X:number,Z:number){
  return Math.abs(X-x)<118&&Math.abs(Z-z)<121&&stadiumRadius(X,Z)<72.9
}

// Positive distance follows racing direction. The reference point is on
// the home straight at the tangent before the southern turn.
export function racingLine(distance:number,r=track.radius+.30):XZ {
  const l=track.straight,half=.5*l,turn=Math.PI*r,loop=2*turn+2*l
  let d=((distance%loop)+loop)%loop
  if(d<turn)return [-r*Math.cos(d/r),half+r*Math.sin(d/r)]
  d-=turn
  if(d<l)return [r,half-d]
  d-=l
  if(d<turn)return [r*Math.cos(d/r),-half-r*Math.sin(d/r)]
  return [-r,-half+d-turn]
}

// Training groups keep a lane-specific pace, maintaining their separation
// over repeated laps even when the player resets the time of day.
export const trainingGroups=[
  [0,3.37,8,23],[1,3.74,6,12.6],[2,4.43,5,8],[3,3.059,7,5.13],[5,3.27,4,0],[6,4.19,4,33.15],
]
export function runnerAt(lane:number,metres:number){
  const r=track.radius+track.width*(lane+.5)
  const [u,v]=racingLine(metres,r)
  const [x,z]=arenaWorld(u,v)
  const [a,b]=racingLine(metres+.02,r)
  const dx=(a-u)*50,dz=(b-v)*50
  return {x,z,dx:dx*c-dz*s,dz:dz*c+dx*s,y:stadium.y+track.deck+.042}
}
