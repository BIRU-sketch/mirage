import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Venue} from '../world/venues.ts'
import {domeSeam,domeRadius,suspended} from '../world/observatory.ts'
import {position,worldModel,bays,globeBay} from '../world/labPlan.ts'
import {rotundaZ} from '../world/sciencePark.ts'
import fragmentShader from './orbits.glsl?raw'
import vertexShader from './orbits.vert.glsl?raw'

/** The theatre plays on its physical dome. Direction is measured from
 * the projection centre, independently of the viewer's camera position.
 * The same Earth imagery feeds the museum's suspended solar system. */
export function orbits(mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,site:Venue,floor:number,atlas?:T.Texture|null){
  const screen=site.key==='planetarium',globe=site.key==='science'&&floor===0
  if(!atlas||!screen&&(site.key!=='science'||floor>1))return
  const sphere=(x:number,y:number,z:number,r:number,id:number)=>{
    const [a,b]=site.frame.at(x,z)
    const geometry=screen?new T.SphereGeometry(r,80,32,0,2*Math.PI,0,Math.PI/2):
      new T.SphereGeometry(r,globe?48:id===0?36:24,globe?32:id===0?23:14)
    const axis=geometry.getAttribute('normal').clone()
    geometry.rotateY(-site.frame.a+(globe?bays[globeBay]:0))
    geometry.translate(a,site.base+site.levels[floor]+y,b)
    geometry.setAttribute('axis',axis)
    geometry.setAttribute('body',new T.BufferAttribute(new Float32Array(axis.count).fill(id),1))
    return geometry
  }
  const [gx,gz]=position(globeBay,true)
  const geometry=screen?sphere(0,domeSeam,0,domeRadius,-1):
    globe?sphere(gx,worldModel.y,gz,worldModel.r,9):
    mergeGeometries(suspended.map(([x,y,z,r],i)=>sphere(x,y,z+rotundaZ,r,i)))
  const [x,z]=site.frame.at(0,rotundaZ)
  const opening=new T.Vector4(x,site.base+(site.levels[1]??0)-.136,z,screen||globe?0:10.454)
  const visual=new T.Mesh(geometry,new T.ShaderMaterial({
    vertexShader,fragmentShader,
    side:screen?T.BackSide:T.FrontSide,
    uniforms:{uTime:mesh.material.uniforms.uTime,uAtlas:{value:atlas},uOpening:{value:opening}},
  }))
  visual.name=screen?'Orbit · Hemisphere':globe?'Climate · Earth':'Orbit · Lantern'
  visual.renderOrder=-4
  mesh.add(visual)
  const reflection=screen?undefined:visual.clone(false)
  return {reflection,dispose(){mesh.remove(visual);visual.material.dispose();geometry.dispose()}}
}
