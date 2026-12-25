import * as T from 'three'
import type {Climate} from './climate.ts'
import {binary} from '../world/binary.ts'
import vertexShader from './stars.vert.glsl?raw'
import fragmentShader from './stars.glsl?raw'

export async function nightSky(climate:Climate){
  const [light,moon]=await Promise.all([binary('/world/stars.bin.gz'),binary('/world/moon.bin.gz')])
  const lunar=new T.DataTexture(new Uint8Array(moon),360,180,T.RedFormat)
  lunar.minFilter=T.LinearMipMapLinearFilter
  lunar.magFilter=T.LinearFilter
  lunar.wrapS=T.RepeatWrapping
  lunar.generateMipmaps=true
  lunar.needsUpdate=true
  climate.uniforms.uLunar.value=lunar
  const catalog=new T.InterleavedBuffer(new Int16Array(light),5)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.InterleavedBufferAttribute(catalog,3,0,true))
  geometry.setAttribute('catalog',new T.InterleavedBufferAttribute(catalog,2,3,false))
  const uFilm={value:new T.Vector2()}
  const material=new T.ShaderMaterial({
    uniforms:{...climate.uniforms,uFilm},vertexShader,fragmentShader,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  })
  const stars=new T.Points(geometry,material)
  stars.onBeforeRender=renderer=>{
    const target=renderer.getRenderTarget()
    if(target)uFilm.value.set(target.width,target.height)
    else renderer.getDrawingBufferSize(uFilm.value)
  }
  stars.frustumCulled=false
  stars.renderOrder=91
  stars.name='Night sky'
  return stars
}

