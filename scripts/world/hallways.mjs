/** Sweep measured routes between a reception, the elevator, and the
 * nearest doors in a serviced apartment building or hotel. */
import {Vector3} from 'three'
import {Airspace} from '../../src/flight/airspace.ts'
import {hull} from '../../src/flight/hull.ts'
import {dwelling} from '../../src/world/design/dwelling.ts'
import {homeSection} from '../../src/world/sectionMap.ts'
import {atrium,retailFlight,suites} from '../../src/world/buildingLayout.ts'
import {address,directory} from './addresses.mjs'
const args=process.argv.slice(2)
let routes=0,sites=0,levels=0,doors=0,stairs=0,errors=0
const t0=performance.now()
for(const id of args.length?args:directory.keys()){
  const {plan:p,core,heights,room}=address(id)
  const {base,frame:f,use,floors}=p
  const a=atrium(p,room,heights),c=core.car
  const wing=use==='hotel'||use==='residence'?suites(room,use==='hotel'):undefined
  if(!a&&use!=='mall'&&(!wing||floors<=1||!c))continue
  const ids=new Set()
  if(a)ids.add(0)
  if(wing&&c&&floors>(a?2:1))ids.add(a?2:1)
  if(use==='mall')for(let j=0;j<Math.min(floors,8);j++)if(j!==1||!a)ids.add(j)
  if(process.env.EXTENDED&&wing&&c)for(let j=a?2:1;j<floors;j++)ids.add(j)
  for(const index of ids){
    const packet=dwelling(p,id,index).m.packet(),slice=homeSection(p,index,packet)
    const world=new Airspace()
    world.add(hull(packet))
    const y=base+heights[index]+1.343
    const pt=([x,z,h=0])=>{
      const [u,v]=f.at(x,z)
      return new Vector3(u,y+h,v)
    }
    function check(name,path){
      const points=path.map(pt)
      routes++
      for(let j=1;j<points.length;j++){
        const at=points[j-1],b=points[j],target=b.clone()
        world.move(at,target,b.clone().sub(at))
        if(target.distanceTo(b)>.032){
          const debug=([x,z,h=0])=>[x,z,h].map(k=>+k.toFixed(3))
          console.log('BLOCKED',id,index,name,JSON.stringify([debug(path[j-1]),debug(path[j]),debug([f.u(target.x,target.z),f.v(target.x,target.z),target.y-y])]))
          errors++
          return false
        }
      }
      return true
    }
    if(slice.route){
      check('forward',slice.route)
      check('return',slice.route.slice().reverse())
    }
    if(index===0&&a){
      const stairspec=retailFlight(a)
      if(stairspec){
        const {x,low,high,rise}=stairspec
        const path=[[x,low+.878],[x,low],[x,high,rise],[x,high-.836,rise]]
        check('gallery stair',path)
        check('return stair',path.slice().reverse())
        stairs++
      }
    }
    if(c&&use==='mall')check('aisle',[[c.x,c.z],[c.x,room.front-.855],[(room.left+room.right)/2,room.front-.855]])
    if(slice.rooms?.length){
      const [[u,v],[q,t]]=wing.hall
      for(const [i,{x,z,a}] of slice.rooms.entries()){
        const dx=Math.sin(a),dz=-Math.cos(a)
        const mid=u===q?[u,z]:[x,v]
        const path=[mid,[x+dx*1.135,z+dz*1.135]]
        check('door '+i,path)
        check('exit '+i,path.slice().reverse())
        doors++
      }
    }
    levels++
  }
  if(++sites%50===0)console.log('Visited',sites)
}
console.log({sites,levels,routes,doors,stairs,errors,seconds:(performance.now()-t0)/1000})
if(errors)process.exitCode=1
