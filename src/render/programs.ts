import * as T from 'three'
import skyFilm from './orbits.glsl?raw'
import planet from './orbits.vert.glsl?raw'
import atmosphere from './atmosphere.glsl?raw'
import rooms from './rooms.glsl?raw'
import pools from './pools.glsl?raw'
import gravity from './gravity.glsl?raw'
import water from './waves.glsl?raw'
import wet from './wet.glsl?raw'
import buildings from './buildings.glsl?raw'
import pavement from './roads.glsl?raw'
import surface from './surfaces.glsl?raw'
import vitrine from './vitrine.glsl?raw'
import vertexShader from './blocks.vert.glsl?raw'
import ground from './ground.glsl?raw'
import river from './river.glsl?raw'
import channel from './river.vert.glsl?raw'

/** These programs account for most of the cold linker time. Issue the
 * real materials as soon as the WebGL context exists. Decoding and geometry
 * generation can then proceed while the driver runs. Uniform dictionaries
 * are filled in place by the respective owners before the first draw. */
export function preparePrograms(renderer:T.WebGLRenderer,effects:number){
  const walls=atmosphere+rooms+buildings
  const materials={
    sites:new T.ShaderMaterial({defines:{CITY_CLOTH:1},fragmentShader:atmosphere+gravity+water+wet+rooms+pools+surface,vertexShader}),
    outline:new T.ShaderMaterial({vertexShader,fragmentShader:walls}),
    simple:new T.ShaderMaterial({vertexShader,fragmentShader:walls,defines:{BLOCK_INSTANCES:1}}),
    streets:new T.ShaderMaterial({vertexShader,fragmentShader:atmosphere+wet+pavement,side:T.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),
    rivers:new T.ShaderMaterial({vertexShader:channel,fragmentShader:atmosphere+gravity+water+river+ground,
      defines:renderer.capabilities.maxTextures>17?{RIVER:1,GRAVEL:1}:{RIVER:1}}),
  }
  const previous=renderer.getRenderTarget()
  const target=effects?new T.WebGLRenderTarget(2,2):null
  const templates=new T.Scene()
  const geometry=new T.BufferGeometry()
  // Three includes the presence of normal attributes and the render
  // target's color space in its key even for custom GLSL.
  const positions=new T.BufferGeometry()
  const empty=new T.Float32BufferAttribute([],3)
  positions.setAttribute('position',empty)
  geometry.setAttribute('position',empty)
  geometry.setAttribute('normal',empty)
  for(const m of Object.values(materials)){
    templates.add(new T.Mesh(m===materials.rivers?positions:geometry,m))
  }
  // Keep first entry into a hall from blocking a flight on the driver.
  // The angled roof, glass, people and baggage share the real colour
  // programs. Both instance and non-instance keys need to be compiled.
  const room={vertexShader,fragmentShader:materials.sites.fragmentShader}
  const flux=new T.ShaderMaterial({...room,defines:{CITY_CLOTH:1,ROOM_FLUX:1}})
  const home=new T.ShaderMaterial({...room,defines:{CITY_CLOTH:1,INTERIOR_FIELD:1}})
  const glass=new T.ShaderMaterial({vertexShader,fragmentShader:vitrine,side:T.DoubleSide,
    depthWrite:false,forceSinglePass:true,transparent:true})
  templates.add(new T.Mesh(geometry,flux),new T.InstancedMesh(geometry,flux,0),
    new T.Mesh(geometry,home),new T.Mesh(geometry,glass))
  for(const side of [T.FrontSide,T.BackSide]){
    templates.add(new T.Mesh(geometry,new T.ShaderMaterial({vertexShader:planet,fragmentShader:skyFilm,side})))
  }
  renderer.setRenderTarget(target)
  let ready
  try{ready=renderer.compileAsync(templates,new T.PerspectiveCamera())}
  finally{
    renderer.setRenderTarget(previous)
    target?.dispose()
  }
  return {materials,ready}
}
export type Programs=ReturnType<typeof preparePrograms>['materials']
