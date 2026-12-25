import * as T from 'three'
import {lakeY,parkZ,upperDeck} from '../world/gardens.ts'
import {pools,onSite} from '../world/jubilee.ts'
import {random} from '../world/movement.ts'
import type {Climate} from './climate.ts'
import vertexShader from './fountains.vert.glsl?raw'
import impactVertex from './impact.vert.glsl?raw'
import impactFragment from './impact.glsl?raw'
import jetVertex from './jets.vert.glsl?raw'
import jetFragment from './jets.glsl?raw'
import fragmentShader from './fountains.glsl?raw'

/** Coherent jets with independent launch times and parabolic trajectories.
 * The only per-frame input beyond the clock is the active viewport scale.
 * Fixed seed makes a pause or a time of day change continuous. */
export function fountains(climate:Climate,palace=false){
  const points:number[]=[],velocities:number[]=[],spray:number[]=[]
  const strikes:number[]=[],falls:number[]=[],foam:number[]=[],faces:number[]=[]
  const origin:number[]=[],path:number[]=[],ribbon:number[]=[],indices:number[]=[]
  function ring(x:number,y:number,z:number,nozzles:number,r:number,end:number,height:number,group:number,spin=0){
    for(let i=0;i<nozzles;i++){
      const a=i*2*Math.PI/nozzles,dx=Math.cos(a),dz=Math.sin(a)
      const count=Math.ceil(47+height*3.04)
      const segments=24+Math.ceil(height*1.35)
      const offset=origin.length/3
      const vx=end*Math.cos(a+spin)-r*dx,vz=end*Math.sin(a+spin)-r*dz
      for(const crown of [0,1]){
        const base=strikes.length/3
        for(let side=0;side<4;side++){
          strikes.push(x+dx*r,y,z+dz*r)
          falls.push(vx,vz,height,a)
          foam.push(side===1||side===2?1:-1,side>=2?1:-1,group,crown)
        }
        faces.push(base,base+1,base+2,base,base+2,base+3)
      }
      for(let n=0;n<=segments;n++){
        for(const side of [-1,1]){
          origin.push(x+dx*r,y,z+dz*r)
          path.push(vx,vz,height,a)
          ribbon.push(n/segments,side,group,i*.347)
        }
        const j=offset+2*n
        if(n<segments)indices.push(j,j+1,j+2,j+2,j+1,j+3)
      }
      for(let k=0;k<count;k++){
        points.push(x+dx*r,y,z+dz*r)
        velocities.push(vx,vz,height,a)
        const seed=spray.length+851
        spray.push((k+random(seed)*.79)/count,random(seed+9)-.5,random(seed+19)-.5,group)
      }
    }
  }
  if(palace){
    for(const {u,v,y,heads} of pools)for(const h of heads){
      const [x,z]=onSite(u,v+h)
      ring(x,y+.477,z,7,.291,1.525,2.17,1,.27)
      ring(x,y+.51,z,3,.111,.38,4.197,2)
    }
  }else{
    ring(60,upperDeck+.47,parkZ,36,9,17.75,10,0,.25)
    ring(60,upperDeck+.47,parkZ,27,22,10,5,1,-.1)
    ring(60,upperDeck+.47,parkZ,12,17,18,19,2)
    for(const s of [-1,1]){
      ring(-183,lakeY,parkZ+s*43,24,10,4,8,1,.2)
      ring(-183,lakeY,parkZ+s*43,9,1,2,13.5,2)
    }
    ring(-188,lakeY,parkZ,27,17,5,15.3,0,-.36)
    ring(-188,lakeY,parkZ,18,6,12,10.2,1,.27)
    ring(-188,lakeY,parkZ,12,1,4,25,2)
  }
  const buffer=new T.BufferGeometry()
  buffer.setAttribute('position',new T.Float32BufferAttribute(points,3))
  buffer.setAttribute('jet',new T.Float32BufferAttribute(velocities,4))
  buffer.setAttribute('spray',new T.Float32BufferAttribute(spray,4))
  buffer.boundingSphere=palace?new T.Sphere(new T.Vector3(173,164,-4002),43):
    new T.Sphere(new T.Vector3(-65,191,parkZ),173)
  const uniforms={...climate.uniforms,uPixelFocal:{value:660},uJetScale:{value:palace?.4:1}}
  const mesh=new T.Points(buffer,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
    transparent:true,depthWrite:false,blending:T.NormalBlending}))
  const stream=new T.BufferGeometry()
  stream.setAttribute('position',new T.Float32BufferAttribute(origin,3))
  stream.setAttribute('jet',new T.Float32BufferAttribute(path,4))
  stream.setAttribute('filament',new T.Float32BufferAttribute(ribbon,4))
  stream.setIndex(indices)
  stream.boundingSphere=buffer.boundingSphere
  const jets=new T.Mesh(stream,new T.ShaderMaterial({uniforms,vertexShader:jetVertex,fragmentShader:jetFragment,
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}))
  jets.renderOrder=18
  jets.name=palace?'Jubilee · water jets':'Friendship · water jets'
  const drops=new T.BufferGeometry()
  drops.setAttribute('position',new T.Float32BufferAttribute(strikes,3))
  drops.setAttribute('jet',new T.Float32BufferAttribute(falls,4))
  drops.setAttribute('foam',new T.Float32BufferAttribute(foam,4))
  drops.setIndex(faces)
  drops.boundingSphere=buffer.boundingSphere
  const sprayHead=new T.Mesh(drops,new T.ShaderMaterial({uniforms,vertexShader:impactVertex,fragmentShader:impactFragment,
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}))
  sprayHead.name='Fountain · spray and impact rings'
  sprayHead.renderOrder=17
  mesh.add(jets,sprayHead)
  mesh.name=palace?'Jubilee · palace jets':'Friendship Square · dancing fountains'
  mesh.renderOrder=19
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    uniforms.uPixelFocal.value=(renderer.getRenderTarget()?.height??renderer.domElement.height)*.5*camera.projectionMatrix.elements[5]
  }
  jets.onBeforeRender=mesh.onBeforeRender
  return mesh
}

