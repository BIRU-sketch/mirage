import * as T from 'three'
import type {Drone} from '../flight/drone.ts'
import type {Climate} from './climate.ts'
import {random} from '../world/movement.ts'

const count=5600
export class Rain {
  readonly mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  private drift={value:new T.Vector3()}
  constructor(private climate:Climate){
    const geometry=new T.InstancedBufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
    geometry.setIndex([0,1,2,0,2,3])
    const data=Float32Array.from({length:count*4},(_,i)=>random(i+19206))
    geometry.setAttribute('drop',new T.InstancedBufferAttribute(data,4))
    const material=new T.ShaderMaterial({
      uniforms:{...climate.uniforms,uDrift:this.drift},transparent:true,depthWrite:false,
      vertexShader:`
        attribute vec4 drop;
        uniform float uRain,uTime;
        uniform vec3 uDrift;
        varying vec2 vRain;
        varying float vFade;
        void main(){
          vec3 cell=vec3(29.,20.,29.)*(.55+drop.w);
          float speed=8.6+drop.w*5.4;
          vec3 dir=vec3(-2.94,-speed,.89);
          // Wrap a world-anchored volume. The motion is independent of
          // camera direction, including during a vertical ascent.
          vec3 p=mod(drop.xyz*cell+uTime*dir-cameraPosition+cell*.5,cell)-cell*.5;
          float range=length(p);
          vec3 streak=mat3(viewMatrix)*(dir-uDrift);
          vec2 forward=normalize(streak.xy+vec2(.00001));
          float extent=min(.31,length(streak.xy)*.012);
          float width=.0036+range*.00072;
          vec3 v=mat3(viewMatrix)*p;
          v.xy+=forward*extent*position.y+vec2(forward.y,-forward.x)*position.x*width;
          vRain=position.xy;
          vFade=(1.-smoothstep(.28,.5,length(p/cell)))*smoothstep(.48,2.,range)
            *uRain*(1.-smoothstep(1440.,2150.,cameraPosition.y))*(.21+.22*drop.w);
          gl_Position=projectionMatrix*vec4(v,1.);
        }`,
      fragmentShader:`
        uniform float uDay,uDusk;
        varying vec2 vRain;
        varying float vFade;
        void main(){
          float fade=vFade*(1.-abs(vRain.x))*(1.-vRain.y*vRain.y);
          vec3 tint=mix(vec3(.43,.54,.64),vec3(.863,.923,.994),uDay);
          gl_FragColor=vec4(tint,fade);
        }`,
    })
    this.mesh=new T.Mesh(geometry,material)
    this.mesh.name='Highland shower'
    this.mesh.frustumCulled=false
    this.mesh.visible=false
    this.mesh.renderOrder=121
  }
  update(drone:Drone,scale:number){
    const rain=this.climate.uniforms.uRain.value
    this.mesh.visible=rain>.014&&drone.position.y<2150&&!drone.interior
    if(!this.mesh.visible)return
    this.drift.value.copy(drone.velocity).clampLength(0,44)
    this.mesh.geometry.instanceCount=Math.floor(count*Math.min(scale,1)*Math.sqrt(rain))
  }
}
