import {buildings} from './world/sample.mjs'
import {folds,sheets,foldedRoof} from '../src/world/design/fold.ts'
import {Geometry} from '../src/world/mesh.ts'
import {readdirSync} from 'node:fs'
const all=readdirSync('public/world/blocks').map(p=>parseInt(p)).filter(Number.isInteger)
const parts=process.argv.includes('--all')?all:undefined
const stats={total:0,plates:0,triangles:0,flat:0,area:0,multi:0,tiled:0,mismatch:0,nonPositive:0,stray:0,steep:0,over:0}
for(const b of buildings(parts)){
  stats.total++
  if(!b.ring.length||!b.roof)continue
  if(!(b.pitch>0))throw Error('Unexpected flat roof at '+[b.x,b.z])
  const g=new Geometry(),f=folds(b)
  const parts=sheets(f)
  stats.plates++
  stats.multi+=+(f.crossings.length>2)
  stats.tiled+=+(b.roof===2)
  foldedRoof(g,b,[b.kind,b.roof,b.seed,b.h])
  const p=g.data,index=g.indices
  let area=0,diff=false,out=false,over=false
  let projected=0
  for(const part of parts)if(part.some(x=>x.v>.00001)&&part.some(x=>x.v<-.00001))diff=true
  for(let i=0,j=b.ring.length-1;i<b.ring.length;j=i++){
    const a=b.ring[j],e=b.ring[i]
    area+=(a[0]-b.x)*(e[1]-b.z)-(a[1]-b.z)*(e[0]-b.x)
  }
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*12,u=index[i+1]*12,v=index[i+2]*12
    if(p[a+4]<.5)continue
    const dx=p[u]-p[a],dz=p[u+2]-p[a+2],ex=p[v]-p[a],ez=p[v+2]-p[a+2]
    const q=dz*ex-dx*ez
    if(q<-.000001)out=true
    projected+=q
    if(q>.001){
      const dy=p[u+1]-p[a+1],ey=p[v+1]-p[a+1]
      const slope=Math.hypot(dy*ez-dz*ey,dx*ey-dy*ex)/q
      if(slope>1)over=true
    }
  }
  if(out||diff||Math.abs(projected-area)>.0002||area<=0){
    if(stats.mismatch+stats.nonPositive+stats.stray+stats.over<6)console.log(b.x,b.z,b.d,area,projected,f.crossings.length,parts.length,out,diff)
    if(Math.abs(projected-area)>.0002)stats.mismatch++
    if(out)stats.nonPositive++
    if(area<=0)stats.over++
    if(diff)stats.stray++
  }
  if(over)stats.steep++
  stats.triangles+=index.length/3-(b.kind<4?2*b.ring.length:0)
  stats.flat+=b.ring.length-2
  stats.area+=area*.5
}
console.log(stats)
if(stats.mismatch+stats.nonPositive+stats.stray+stats.over+stats.steep)process.exitCode=1
