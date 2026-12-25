import * as T from 'three'
import vertexShader from './avatar.vert.glsl?raw'
import portrait from './portrait.glsl?raw'
import cloth from './cloth.glsl?raw'
const fragmentShader=portrait.replace('// VALE_CLOTH',cloth)
import type {Performance} from './pose.ts'
import type {Part} from './asset.ts'

export function valeUniforms(plates:Record<string,T.Texture>){
  return {
    uFolds:{value:new T.Vector4()},uHem:{value:new T.Vector4()},uBind:{value:Array.from({length:49},()=>new T.Matrix4())},
    uValeShadow:{value:new T.Matrix4()},uValeStep:{value:new T.Vector2()},uValeDepth:{value:null as T.DepthTexture|null},
    uLastBind:{value:Array.from({length:49},()=>new T.Matrix4())},uIntoLast:{value:new T.Matrix4()},uFlowAspect:{value:0},
    uFade:{value:1},uReactive:{value:0},
    uWatchHour:{value:10.142},uBlink:{value:0},uGaze:{value:new T.Vector2()},uHeadBasis:{value:new T.Matrix3()},
    uExpression:{value:new T.Vector4()},uClay:{value:0},uWetness:{value:0},uTimeVale:{value:0},
    uKey:{value:new T.Vector3(-.72,.6,.86).normalize()},
    uKeyRGB:{value:new T.Vector3(1.02,.91,.83)},
    uFill:{value:new T.Vector3(.37,.435,.505)},
    uEdge:{value:new T.Vector3(.87,.59,-.74).normalize()},
    uEdgeRGB:{value:new T.Vector3(.72,.86,1.01)},
    uHands:{value:plates.hands},uTailoring:{value:plates.tailoring},uRearSuit:{value:plates.rearSuit},
    uFront:{value:plates.vale},uProfile:{value:plates.valeSide},uBack:{value:plates.back},uIris:{value:plates.iris},uRest:{value:plates.rest},uCrown:{value:plates.crown},uSway:{value:new T.Vector3()},
  }
}
export type ValeUniforms=ReturnType<typeof valeUniforms>

export function dress(u:ValeUniforms,p:Performance){
  u.uBind.value=p.bones
  u.uGaze.value=p.gaze
  u.uExpression.value=p.expression
  u.uHeadBasis.value=p.head
  u.uBlink.value=p.blink
  u.uSway.value=p.sway
  u.uTimeVale.value=p.time
  u.uFolds.value=p.folds
  u.uHem.value=p.hem
}

export function look(parts:Part[],uniforms:ValeUniforms){
  const group=new T.Group()
  group.name='Adrian Vale'
  for(const {geometry,name} of parts){
    const material=new T.ShaderMaterial({
      uniforms,vertexShader,fragmentShader,defines:{[name.toUpperCase()]:1},
      side:name==='suit'||name==='lashes'||name==='locks'?T.DoubleSide:T.FrontSide,
    })
    material.name='Vale / '+name
    const mesh=new T.Mesh(geometry,material)
    mesh.userData.movingShadow=name==='suit'||name==='skin'||name==='hair'
    mesh.name=material.name
    mesh.frustumCulled=false
    group.add(mesh)
  }
  return group
}
