/** Reproject local road centre lines and terrain heights
 * into an authored parcel frame. Never edits or fetches source data.
 * node scripts/world/site-survey.mjs 451.06 -3838.38 99.54 142 158 16 */
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Network} from '../../src/world/network.ts'
import {SiteFrame} from '../../src/world/siteFrame.ts'
import {relief} from './sample.mjs'
const [x,z,a,w=220,d=220,step=25]=process.argv.slice(2).map(Number)
if(![x,z,a,w,d,step].every(Number.isFinite)||step<=0)throw Error('Specify centre x z, angle in degrees and optional width depth step')
const frame=new SiteFrame(x,z,a)
console.log('Ground elevations at',+frame.ground(relief,0,0).toFixed(2),'m above datum')
function rows(limit){
  const n=Math.floor(limit/step*.5)
  return Array.from({length:n*2+1},(_,i)=>(i-n)*step)
}
console.log('v \\ u',...rows(w))
for(const v of rows(d)){
  console.log(v,...rows(w).map(u=>frame.ground(relief,u,v).toFixed(1)))
}
const source=gunzipSync(readFileSync('public/world/streets.bin.gz'))
const network=new Network(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength))
const unique=new Set()
console.log('Route, category, width and centre line (u,v)')
network.nearby(x,z,Math.hypot(w,d)*.5,(r,index)=>{
  if(unique.has(index))return
  unique.add(index)
  const points=[]
  for(let j=0;j<r.points.length;j+=3){
    const x=r.points[j],z=r.points[j+1]
    const u=frame.u(x,z),v=frame.v(x,z)
    points.push({u,v,near:Math.abs(u)<w/2&&Math.abs(v)<d/2})
  }
  const kept=points.filter((p,j)=>p.near||points[j-1]?.near||points[j+1]?.near)
  if(kept.length)console.log(index,r.kind,r.width,kept.map(({u,v})=>(+u.toFixed(1))+','+(+v.toFixed(1))).join(' '))
})
