import * as T from 'three'
import type {StreetSight} from '../world/visibility.ts'
import type {Geometry} from '../world/mesh.ts'
import {surfaceGeometry} from './geometry.ts'
import atmosphere from './atmosphere.glsl?raw'
import coating from './motor.glsl?raw'
import actors from './moving.glsl?raw'

import transform from './motion.glsl?raw'
import skinning from './moving.vert.glsl?raw'
import {stride} from '../world/stride.ts'
import {MotionField,invalidMotion} from './motionField.ts'

export function movingMaterial(common:T.ShaderMaterial,walk=false,aircraft=false){
  const vertexShader=transform+skinning
  return new T.ShaderMaterial({uniforms:common.uniforms,defines:walk?{WALK_CYCLE:1}:aircraft?{LIFT_CRUISE:1}:{},vertexShader,fragmentShader:atmosphere+coating+actors})
}

/** Persistent, packed streaming buffers. Counts and the used prefix change,
 * never the mesh topology or number of draws. */
export class MovingBatch{
  readonly mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  private layout:number
  private buffer:T.InstancedInterleavedBuffer
  private array:Float32Array
  count=0
  constructor(name:string,prototype:Geometry,material:T.ShaderMaterial,readonly maximum:number){
    const model=surfaceGeometry(prototype.packet())
    const geo=new T.InstancedBufferGeometry()
    geo.setIndex(model.index)
    for(const [key,attr] of Object.entries(model.attributes))geo.setAttribute(key,attr)
    const attributes=['placement','tangent','inks']
    if(material.defines.WALK_CYCLE)attributes.push('leftLeg','rightLeg')
    this.layout=4*attributes.length+(material.defines.WALK_CYCLE?2:1)
    this.array=new Float32Array(maximum*this.layout)
    this.buffer=new T.InstancedInterleavedBuffer(this.array,this.layout).setUsage(T.DynamicDrawUsage)
    for(const [i,name] of attributes.entries())geo.setAttribute(name,new T.InterleavedBufferAttribute(this.buffer,4,i*4))
    if(this.layout>13)geo.setAttribute('bank',new T.InterleavedBufferAttribute(this.buffer,1,20))
    geo.setAttribute('flowByte',new T.InterleavedBufferAttribute(this.buffer,1,this.layout-1))
    this.mesh=new T.Mesh(geo,material)
    this.mesh.frustumCulled=false
    this.mesh.visible=false
    this.mesh.name=name
    this.mesh.renderOrder=-3
  }
  put(x:number,y:number,z:number,dx:number,dz:number,grade:number,scale:number,body:number,second=0,third=0,phase=0,weight=1,bank=0,motion=invalidMotion){
    if(this.count===this.maximum)return
    const v=this.array,i=this.count++*this.layout
    v[i]=x;v[i+1]=y;v[i+2]=z;v[i+3]=scale
    v[i+4]=dx;v[i+5]=dz;v[i+6]=grade;v[i+7]=phase
    v[i+8]=body;v[i+9]=second;v[i+10]=third;v[i+11]=weight
    if(this.layout>13){stride(v,i+12,phase,weight);v[i+20]=bank}
    v[i+this.layout-1]=motion
  }
  commit(){
    this.mesh.visible=this.count>0
    this.mesh.geometry.instanceCount=this.count
    if(this.count>0){
      this.buffer.clearUpdateRanges()
      this.buffer.addUpdateRange(0,this.count*this.layout)
      this.buffer.needsUpdate=true
    }
    this.count=0
  }
}

/** Blended contact ellipses and warm headlamp pools on the road. Moving
 * objects stay out of the expensive cached building shadow maps. */
export function contacts(shared:T.ShaderMaterial){
  const vertexShader=transform+/* glsl */`
    varying vec3 vBlob;
    void main(){
      float x=position.x*inks.x;
      float z=position.z*inks.y;
      vBlob=vec3(position.xz,inks.z);
      if(position.y>0.){
        x=inks.x*.58+inks.z*(position.x+.78);
        z*=1.67+position.x;
        vBlob.z=-1.;
      }
      vWorld=placement.xyz+basis()*vec3(x,z*tangent.w,z);
      gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
    }`
  const fragmentShader=/* glsl */`
    varying vec3 vBlob,vWorld;
    uniform float uLighting,uWet;
    void main(){
      vec2 c=vBlob.xy;
      float a=max(0.,1.-dot(c,c));
      float fade=1.-smoothstep(240.,480.,distance(cameraPosition,vWorld));
      if(vBlob.z<0.){
        float f=max(0.,1.-abs(abs(c.y)-.24)*1.63);
        gl_FragColor=vec4(1.,.801,.495,fade*uLighting*a*f*(.19+uWet*.18));
      }else gl_FragColor=vec4(.024,.03,.041,min(1.,a*a*2.56)*.63*fade*(vBlob.z>5.99?vBlob.z-6.:1.));
    }`
  return new T.ShaderMaterial({uniforms:shared.uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
}

export class MovingView{
  motion=new MotionField()
  sight?:StreetSight
  private frustum=new T.Frustum()
  private matrix=new T.Matrix4()
  update(camera:T.Camera){
    this.motion.update(camera)
    this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.matrix,camera.coordinateSystem,camera.reversedDepth)
  }
  visible(x:number,y:number,z:number,margin:number){
    for(const p of this.frustum.planes){
      const n=p.normal
      if(x*n.x+y*n.y+z*n.z+p.constant < -margin)return false
    }
    return true
  }
}
