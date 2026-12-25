import * as T from 'three'
import type {ExposureField} from '../world/interiorLight.ts'

export function interiorMaterial(source:T.ShaderMaterial,field:ExposureField,publicRoom=false){
  const {access,origin,shape,spacing,lights}=field
  const volume=new T.Data3DTexture(access,...shape)
  volume.name='Room accessibility'
  const lit=field.emitters!==undefined
  volume.format=lit?T.RGBAFormat:T.RedFormat
  volume.minFilter=volume.magFilter=T.LinearFilter
  volume.unpackAlignment=1
  volume.needsUpdate=true
  const material=new T.ShaderMaterial({
    vertexShader:source.vertexShader,fragmentShader:source.fragmentShader,
    uniforms:{...source.uniforms,uAccessField:{value:volume},
      uHall:{value:publicRoom?1:0},uMirrorImage:{value:null},uSilver:{value:null},uGlassId:{value:0},
      uMirrorView:{value:new T.Matrix4()},uMirrorPlane:{value:new T.Vector4()},
      uRoomGrid:{value:new T.Vector4(...origin,spacing)},uRoomSource:{value:lights}},
    defines:{...source.defines,...lit?{ROOM_FLUX:1}:{INTERIOR_FIELD:1}},
  })
  material.addEventListener('dispose',()=>volume.dispose())
  return material
}
