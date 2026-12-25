import {skyVertex,screenTriangle} from './clouds.ts'
import * as T from 'three'
import atmosphere from './atmosphere.glsl?raw'
import groundFragment from './ground.glsl?raw'
import sky from './sky.glsl?raw'
import type {Climate} from './climate.ts'
import {Clipmap} from './clipmap.ts'

export function skyDome(climate:Climate){
  const mesh=screenTriangle(new T.ShaderMaterial({
    uniforms:climate.uniforms,depthTest:true,depthWrite:false,
    vertexShader:skyVertex,fragmentShader:atmosphere+sky,
  }))
  mesh.renderOrder=90
  return mesh
}

// Concentric clipmap. Positions are in grid cells. Only vertices at the
// outer borders need to interpolate to match the next coarser ring.
export function ground(climate:Climate){
  const geom=new Clipmap()
  const material=new T.ShaderMaterial({
    uniforms:climate.uniforms,
    vertexShader:`
      uniform sampler2D uRelief;
      varying vec3 vWorld,vNormal;
      float h(vec2 p){
        vec2 uv=p/32.+768.;
        uv=1536.-abs(mod(uv,3072.)-1536.);
        return texelFetch(uRelief,ivec2(uv+.5),0).r;
      }
      void main(){
        float scale=position.y;
        vec2 p=floor(cameraPosition.xz/32.+.5)*32.+position.xz*scale;
        float y=h(p);
        if(abs(position.x)==40. && mod(position.z,2.)==1.)y=.5*(h(p+vec2(0.,scale))+h(p-vec2(0.,scale)));
        if(abs(position.z)==40. && mod(position.x,2.)==1.)y=.5*(h(p+vec2(scale,0.))+h(p-vec2(scale,0.)));
        vNormal=normalize(vec3(h(p-vec2(32.,0.))-h(p+vec2(32.,0.)),64.,h(p-vec2(0.,32.))-h(p+vec2(0.,32.))));
        vWorld=vec3(p.x,y,p.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
      }`,
    fragmentShader:atmosphere+groundFragment
  })
  const distant=new T.ShaderMaterial({
    uniforms:climate.uniforms,vertexShader:material.vertexShader,
    fragmentShader:material.fragmentShader,defines:{DISTANT_GROUND:1},
  })
  const mesh=new T.Mesh(geom,[material,distant])
  mesh.name='Highlands'
  mesh.frustumCulled=false
  mesh.renderOrder=10
  return mesh
}

/** A basement intersects the regular relief lattice. Use the same local
 * opening for the near terrain and the fine river patch that replaces it.
 * Keep discard out of the landscape program used everywhere else. */
export function excavate(land:ReturnType<typeof ground>,rivers:T.Mesh<T.BufferGeometry,T.ShaderMaterial>){
  const field={value:new T.Vector4()},axis={value:new T.Vector2()}
  const cut=(source:T.ShaderMaterial)=>new T.ShaderMaterial({
    vertexShader:source.vertexShader,fragmentShader:source.fragmentShader,
    uniforms:{...source.uniforms,uPit:field,uPitAxes:axis},
    defines:{...source.defines,FOUNDATIONS:1},
  })
  const base=land.material[0],bank=rivers.material
  const inner=cut(base),water=cut(bank)
  const switcher=(site?:import('../world/venues.ts').Venue)=>{
    if(site?.excavation){
      const {frame:f,excavation:[w,d]}=site
      field.value.set(f.x,f.z,w,d)
      axis.value.set(f.c,f.s)
      land.material[0]=inner
      rivers.material=water
    }else{
      land.material[0]=base
      rivers.material=bank
    }
  }
  const preview=new T.Scene()
  preview.add(new T.Mesh(land.geometry,inner),new T.Mesh(rivers.geometry,water))
  return Object.assign(switcher,{preview})
}
