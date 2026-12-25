import * as T from 'three'
import {loadParts,loadPlates} from '../../src/vale/asset.ts'
import {Performance} from '../../src/vale/pose.ts'
import {course} from './contacts.mjs'
import {regions,Crop} from '../../src/vale/crop.ts'
import {KeyLight} from '../../src/vale/keylight.ts'
import {rest} from '../../src/vale/stride.ts'
import {look,valeUniforms,dress} from '../../src/vale/surface.ts'

const scene=new T.Scene()
const renderer=new T.WebGLRenderer({antialias:true,alpha:false,reversedDepthBuffer:true,preserveDrawingBuffer:true})
renderer.setClearColor(0x333f49)
renderer.setSize(innerWidth,innerHeight)
document.body.appendChild(renderer.domElement)
const camera=new T.PerspectiveCamera(24,innerWidth/innerHeight,.005,50)
const params=new URLSearchParams(location.search)
const [parts,plates]=await Promise.all([loadParts(params.get('model')||'study1'),loadPlates(['vale','valeSide','back','iris','rest','crown','hands','tailoring','rearSuit'])])
const u=valeUniforms(plates)
const trimming=params.get('crop')==='1'
const man=look(trimming?regions(parts):parts,u)
const crop=trimming?new Crop(man):undefined
scene.add(man)
const shadow=params.get('shade')!=='0'?new KeyLight(man,u):undefined
const aim=new T.Vector3()
let active=false
const support=new T.Group()
scene.add(support)
const perf=new Performance()
const actor=rest()
const identity=valeUniforms(plates)
let current={locked:false,sceneAngle:false,course:'',run:.29,rise:.176,yaw:0,pitch:0,y:1.790,x:0,z:.045,size:.332,lens:15,blink:0,clay:0,key:[-.72,.6,.86],strength:1,edge:1,fill:1,gaze:[0,0],at:-1,speed:0,strafe:0,crouch:0,focus:0,airtime:-1}
function frame(opts={}){
  current={...current,...opts}
  const {yaw,pitch,y,x,z,size,lens,blink,clay,key,strength,edge,fill,gaze}=current
  camera.fov=lens
  camera.updateProjectionMatrix()
  aim.set(x,y,z)
  camera.position.setFromSphericalCoords(size/(2*Math.tan(lens*Math.PI/360)),(90-pitch)*Math.PI/180,yaw*Math.PI/180).add(aim)
  camera.lookAt(aim)
  u.uBlink.value=blink
  u.uClay.value=clay
  u.uGaze.value.fromArray(gaze)
  u.uKey.value.fromArray(key).normalize()
  u.uFill.value.set(.37,.435,.505).multiplyScalar(fill)
  u.uKeyRGB.value.set(1.02,.91,.83).multiplyScalar(strength)
  u.uEdgeRGB.value.set(.72,.86,1.01).multiplyScalar(edge)
  for(const mesh of support.children){
    (mesh as T.Mesh).geometry.dispose()
    const m=(mesh as T.Mesh).material
    if(!Array.isArray(m))m.dispose()
  }
  support.clear()
  if(current.course&&!active){
    const {walker,cmd,blocks}=course(current.course,current.run,current.rise)
    const sim=new Performance()
    const n=Math.round(current.at*120)
    for(let i=0;i<=n;i++){
      const input=cmd(i/120)
      if(current.course==='stairs'||current.course==='down')input.forward=Number(i/120>.11)
      walker.update(1/120,input)
      sim.update(walker.motion,1/120)
    }
    dress(u,sim)
    const m=walker.motion
    if(current.sceneAngle){
      camera.position.sub(aim).applyAxisAngle(new T.Vector3(0,1,0),Math.PI-m.yaw).add(aim)
      camera.lookAt(aim)
    }
    if(current.locked)camera.position.y-=m.y
    for(const [z,h,d] of [[0,0,118],...blocks]){
      const mesh=new T.Mesh(new T.BoxGeometry(3,h+.01,d),new T.MeshBasicMaterial({color:0x5a636a}))
      mesh.position.set(0,.5*h-.005,z)
      support.add(mesh)
      if(!h)continue
      const edge=new T.Mesh(new T.BoxGeometry(3.015,.013,d+.001),new T.MeshBasicMaterial({color:0xbec1bd}))
      edge.position.set(0,h-.006,z)
      support.add(edge)
    }
    support.rotation.y=-m.yaw
    support.position.set(-m.x,-m.y,-m.z).applyAxisAngle(new T.Vector3(0,1,0),-m.yaw)
  }else if(current.at>=0&&!active){
    const sim=new Performance(),f=rest()
    f.vz=current.speed
    f.vx=current.strafe
    f.crouch=current.crouch
    f.focus=current.focus
    const steps=Math.round(current.at*120)
    for(let i=0;i<=steps;i++){
      f.x+=f.vx/120
      f.z+=f.vz/120
      const tj=current.airtime+(i-steps)/120
      f.grounded=tj<0||tj>.9
      f.vy=4.41-9.8*tj
      sim.update(f,1/120)
    }
    dress(u,sim)
  }else if(active)dress(u,perf)
  else u.uBind.value=identity.uBind.value
  camera.updateMatrixWorld()
  crop?.set(camera,u)
  shadow?.render(renderer,aim,size,1024)
  renderer.render(scene,camera)
}
window.addEventListener('pointermove',e=>{if(e.buttons)frame({yaw:current.yaw+e.movementX*.42,pitch:current.pitch+e.movementY*.28})})
window.addEventListener('wheel',e=>{
  const size=T.MathUtils.clamp(current.size*Math.exp(.001*e.deltaY),.05,3)
  frame({size,y:1.790-T.MathUtils.smoothstep(size,.38,1.98)*.807})
})
let last=0
function play(now:number){
  if(!active)return
  const dt=Math.min(.06,(now-last)*.001)
  last=now
  actor.z+=dt*actor.vz
  perf.update(actor,dt)
  frame()
  requestAnimationFrame(play)
}
window.addEventListener('keydown',e=>{
  if(e.key>='0'&&e.key<='4')actor.vz=[0,1.34,2.77,4.37,7.22][+e.key]
  else if(e.key==='v')actor.crouch=1-actor.crouch
  else if(e.key===' '){active=false;current.at=-1;frame();return}
  else return
  if(!active){active=true;last=performance.now();play(last)}
})
window.addEventListener('keydown',e=>{if(e.key==='b')frame({blink:+!current.blink});if(e.key==='c')frame({clay:+!current.clay})})
frame()
Object.assign(window,{study:{frame,renderer,scene,man,u,camera}})
