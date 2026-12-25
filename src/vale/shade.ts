import * as T from 'three'
import type {Walker} from './motor.ts'
import type {Performance} from './pose.ts'

/** Short-range contact darkening, including under artificial light.
 * Long-range directional shadows are handled by the city's motion pass. */
export class Contact {
  readonly uniforms={
    footA:{value:new T.Vector3()},footB:{value:new T.Vector3()},opacity:{value:1},
  }
  readonly mesh=new T.Mesh(new T.PlaneGeometry(2.27,2.27).rotateX(-Math.PI/2),
    new T.ShaderMaterial({
      uniforms:this.uniforms,
      transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
      vertexShader:`varying vec2 at;
        void main(){
          at=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`uniform vec3 footA,footB;
        uniform float opacity;
        varying vec2 at;
        float sole(vec3 foot){
          vec2 p=(at-foot.xy-vec2(0.,.043))*vec2(13.6,6.2);
          return exp(-dot(p,p)-abs(foot.z)*13.);
        }
        void main(){
          vec2 q=at*vec2(2.87,2.53);
          float occlusion=.39*sole(footA)+.39*sole(footB)+.19*exp(-dot(q,q));
          gl_FragColor=vec4(.007,.012,.022,opacity*occlusion);
        }`
    }))
  constructor(){
    this.mesh.name='Vale / contact'
    this.mesh.renderOrder=8
    this.mesh.frustumCulled=false
  }
  update(actor:Walker,pose:Performance){
    const {position:p,motion:m}=actor
    const {left,right}=pose.stride
    const {footA,footB,opacity}=this.uniforms
    for(const foot of [left,right]){
      const target=foot.sign>0?footA:footB
      target.value.set(foot.ankle.x,foot.ankle.z,foot.ankle.y-.086)
    }
    opacity.value=1-pose.stride.air
    const h=actor.ground.sole
    const r=.18,s=Math.sin(m.yaw)*r,c=Math.cos(m.yaw)*r
    const a=h(p.x+s,p.z+c,p.y)-p.y
    const b=h(p.x+c,p.z-s,p.y)-p.y
    this.mesh.rotation.set(Math.abs(a)<.125?-Math.atan(a/r):0,m.yaw,Math.abs(b)<.125?Math.atan(b/r):0,'YXZ')
    this.mesh.position.copy(p);this.mesh.position.y+=.015
    this.mesh.updateMatrixWorld(true)
  }
}
