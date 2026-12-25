import {readFile,readdir} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'

const dir='src/render/'
const get=file=>readFile(dir+file,'utf8')
const shared=await get('atmosphere.glsl')
const glass=await get('rooms.glsl')
const gravity=await get('gravity.glsl')
const waves=gravity+await get('waves.glsl')
const river=waves+await get('river.glsl')
const contacts=await get('contacts.glsl')
const cloud=await get('cloudRay.glsl')
const includes=new Set(['sky','ground','mirror','shoreStone','lakes','fowl','meadow','buildings','surfaces','roads','moving','clouds','capture','canopy','groves'])
const header=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
uniform vec3 cameraPosition;
uniform mat4 viewMatrix,projectionMatrix,modelMatrix,modelViewMatrix;
#define texture2D texture
#define USE_REVERSED_DEPTH_BUFFER
float luminance(const in vec3 rgb){return dot(rgb,vec3(.2126,.7152,.0722));}
`
const vert=`#define attribute in
#define varying out
in vec3 position,normal;
in vec2 uv;
`
const frag=`#define varying in
out highp vec4 outColor;
#define gl_FragColor outColor
`
const variants={
  'blocks.vert.glsl':['BLOCK_INSTANCES','CITY_CLOTH'],
  'buildings.glsl':['BLOCK_INSTANCES'],
  'surfaces.glsl':['INTERIOR_FIELD','ROOM_FLUX'],
  'canopy.glsl':['TREE_DEPTH'],
  'fowl.vert.glsl':['WADING'],
  'mirror.glsl':['BANK_TREE'],
  'groves.glsl':['TREE_DEPTH','BRANCH_DEPTH'],
  'capture.glsl':['REFLECT_SITE','REFLECT_ROADS','RESERVOIR'],
  'ground.glsl':['RIVER','RIVER_GRAVEL','DISTANT_GROUND','FOUNDATIONS','RIVER_FOUNDATIONS'],
  'moving.vert.glsl':['WALK_CYCLE','MERKATO','LIFT_CRUISE','MOTOR'],
  'moving.glsl':['WALK_CYCLE','MERKATO','LIFT_CRUISE','MOTOR'],
  'resolve.glsl':['FORWARD_DEPTH'],
  'exposure.glsl':['FORWARD_DEPTH'],
  'reconstruct.glsl':['FORWARD_DEPTH','ON_FOOT'],
  'natural.glsl':['FORWARD_DEPTH'],
  'occlusion.glsl':['QUICK_CONTACTS','FORWARD_DEPTH'],
}
files: for(const filename of await readdir(dir)){
  if(!filename.endsWith('.glsl')||['atmosphere.glsl','rooms.glsl','contacts.glsl','pools.glsl','waves.glsl','gravity.glsl','river.glsl','motor.glsl','wet.glsl','motion.glsl'].includes(filename))continue
  if(filename==='cloudRay.glsl')continue
  const vertex=filename.includes('.vert.')
  const room=['surfaces.glsl','buildings.glsl'].includes(filename)?glass:''
  const ao=['natural.glsl','resolve.glsl','reconstruct.glsl','exposure.glsl'].includes(filename)?contacts:''
  const coat=filename==='moving.glsl'?await get('motor.glsl'):['roads.glsl','surfaces.glsl'].includes(filename)?await get('wet.glsl'):''
  const motion=filename==='moving.vert.glsl'?await get('motion.glsl'):''
  const sky=['cloudHistory.glsl','clouds.glsl'].includes(filename)?cloud:''
  const pools=filename==='surfaces.glsl'?await get('pools.glsl'):''
  const ripples=filename==='lakes.vert.glsl'?gravity:['surfaces.glsl','lakes.glsl'].includes(filename)?waves:''
  const program=(vertex?vert:frag)+motion+(!vertex&&includes.has(filename.split('.')[0])?shared:'')+ripples+coat+room+pools+ao+sky+await get(filename)
  for(const variant of ['',...variants[filename]??[]]){
    const flags=variant==='FORWARD_DEPTH'?'#undef USE_REVERSED_DEPTH_BUFFER\n':variant?'#define '+variant+' 1\n':''
    const water=variant.startsWith('RIVER')?program.replace(shared,()=>
      (variant==='RIVER_FOUNDATIONS'?'#define RIVER 1\n#define FOUNDATIONS 1\n':variant==='RIVER_GRAVEL'?'#define RIVER 1\n#define GRAVEL 1\n':'')+shared+river):program
    const input=header+flags+water
    const result=spawnSync('glslangValidator',['--stdin','-S',vertex?'vert':'frag'],{input,encoding:'utf8'})
    if(result.error?.code==='ENOENT'){
      console.warn('glslangValidator not found. Run the browser smoke test to compile the shaders.')
      break files
    }
    const label=[filename,variant].filter(Boolean).join(' ')
    assert.equal(result.status,0,label+'\n'+result.stdout+result.stderr)
    console.log('OK',label)
  }
}

// Use the same shared form and six material variants as Vale's loader.
const source=key=>readFile('src/vale/'+key+'.glsl','utf8')
const body=await source('avatar.vert'),cloth=await source('cloth')
const skin=(await source('portrait')).replace('// VALE_CLOTH',()=>cloth)
for(const part of ['SKIN','EYES','LASHES','HAIR','LOCKS','SUIT']){
  for(const vertex of [true,false])for(const stage of ['street','flow','studio']){
    const feature=stage==='flow'?'#define VALE_FLOW 1\n':stage==='studio'?'#define STUDIO_LIGHT 1\n':''
    const input=header+'#define '+part+' 1\n'+feature+(vertex?vert+body:frag+skin)
    const result=spawnSync('glslangValidator',['--stdin','-S',vertex?'vert':'frag'],{input,encoding:'utf8'})
    if(result.error?.code==='ENOENT')break
    assert.equal(result.status,0,part+'\n'+result.stdout+result.stderr)
    if(!vertex)console.log('OK','Adrian Vale',part,stage)
  }
}
