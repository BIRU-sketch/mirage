import {Vector3} from 'three'
import {Geometry} from '../../src/world/mesh.ts'
import {address,directory} from './addresses.mjs'
import {relief} from './sample.mjs'
import {Airspace} from '../../src/flight/airspace.ts'
import {extrude,extrudeTiers} from '../../src/world/design/blocks.ts'
import {tiers} from '../../src/world/massing.ts'
import {openParcel} from '../../src/world/design/openings.ts'
import {dwelling} from '../../src/world/design/dwelling.ts'
import {hull} from '../../src/flight/hull.ts'
import {followSteps} from '../../src/flight/entrances.ts'

const args=process.argv.slice(2)
const errors={},start=performance.now()
let doors=0,cars=0,steps=0,biggest=0,time=0,tris=0,visits=0,maxId
const fail=(id,test,data)=>{
  const list=errors[test]??=[]
  if(!list.includes(id))console.log('FAIL',test,id,JSON.stringify(data))
  list.push(id)
}
function test(id){
  const {plan:p,pose,g,heights,core}=address(id)
  const t=performance.now(),{frame:f,base,floors,b,door}=p
  const world=new Airspace()
  const shell=new Geometry(),stacks=tiers(b)
  if(stacks)extrudeTiers(shell,stacks,[],relief)
  else extrude(shell,b,[],relief)
  const detailed=shell.packet(),patch=openParcel(detailed,p.entry,0,detailed.indices.length)
  if(!patch){fail(id,'shell',null);return}
  world.add(hull(detailed));world.add(hull(patch.packet))
  const room=dwelling(p,id),mesh=room.m.packet()
  if(!mesh.data.every(Number.isFinite))fail(id,'finite',null)
  world.add(hull(mesh))
  time+=performance.now()-t
  const count=mesh.indices.length/3
  tris+=count
  if(count>biggest){biggest=count;maxId=id}
  const pt=(u,v,y)=>{
    const [x,z]=f.at(u,v)
    return new Vector3(x,base+y,z)
  }
  const row=a=>[f.u(a.x,a.z),f.v(a.x,a.z),a.y-base].map(n=>+n.toFixed(3))
  const move=(a,b,test)=>{
    const target=b.clone()
    world.move(a,target,b.clone().sub(a))
    if(target.distanceTo(b)>.025){
      fail(id,test,[row(a),row(b),row(target)])
      return false
    }
    return true
  }
  const goal=-Math.min(1.34,p.depth-.488)
  const start=f.v(pose.x,pose.z)
  for(const x of [0,-Math.min(.647,door*.212),Math.min(.647,door*.212)]){
    const a=pt(x,start,pose.y-base)
    const n=Math.ceil((start-goal)/.127)
    for(let i=1;i<=n;i++){
      const end=pt(x,start+(goal-start)*i/n,a.y-base)
      followSteps(g,a,end)
      end.y=Math.max(end.y,relief.at(end.x,end.z)+1.35)
      if(!move(a,end,x?'sides':'door'))break
      a.copy(end)
    }
    if(x===0)move(pt(0,goal,1.38),pt(0,1.16,1.38),'exit')
  }
  doors++
  const c=core.car,s=core.stair
  if(c){
    move(pt(c.x,c.z,1.329),pt(c.x,c.z,heights[floors-1]+1.329),'lift')
    for(let j=0;j<floors;j++){
      move(pt(c.x,c.z,heights[j]+1.329),pt(c.x,c.z+c.d*.5+.916,heights[j]+1.329),'landing')
      cars++
    }
  }
  if(s)for(let j=0;j<floors-1;j++){
    move(pt(s.x,s.z+s.d*.5,heights[j]+1.263),pt(s.x,s.z-s.d*.5,heights[j+1]+1.263),'stair')
    steps++
  }
}
for(const id of args.length?args:directory.keys()){
  test(id)
  if(++visits%100===0)console.log('Checked',visits)
}
console.log('Measured',JSON.stringify({visits,doors,cars,steps,seconds:(performance.now()-start)*.001,averageMs:time/visits,meanTris:tris/visits,biggest,maxId}))
console.log('Issues',JSON.stringify(Object.fromEntries(Object.entries(errors).map(([k,list])=>[k,new Set(list).size]))))
if(Object.keys(errors).length)process.exitCode=1
