// Re-link only the largest programs captured by launch-study with SERIAL=1.
// This isolates GLSL cost from JS traffic, worker startup and disk I/O.
// Shader bodies in the diagnostic variants are never used by the game.
import {chromium} from 'playwright-core'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {LABEL='link',MIRAGE_CHROME='/usr/bin/chromium',ORDER='01',IDS='0,1,2,3,4'}=process.env
const path=process.argv[2]
const src=JSON.parse(await readFile(path,'utf8'))
function remove(text,name,body){
  const a=text.indexOf(name+'(')
  if(a===-1)return text
  const b=text.indexOf('{',a)
  let c=b+1,level=1
  while(level&&c<text.length){
    if(text[c]==='{')level++
    if(text[c]==='}')level--
    c++
  }
  return text.slice(0,b+1)+body+text.slice(c-1)
}
function change(s,mode){
  if('16'.includes(mode))s=s.replace('vec3 districtLobe(', 'uniform int uRaySteps;\nvec3 districtLobe(').replace('i<10;i++','i<uRaySteps;i++')
  if(mode==='2')s=remove(s,'districtLobe','return fallback;')
  if('36'.includes(mode))s=remove(s,'groundBounce','return vec4(0.);')
  if('47'.includes(mode))s=remove(s,'lampsAt','return vec3(0.);')
  if('57'.includes(mode))s=remove(s,'castLight','return 1.;')
  if(mode==='8')s=s.replace('vec3 districtLobe(', 'uniform ivec2 uRaySteps;\nvec3 districtLobe(')
    .replace('i<10;i++','i<uRaySteps.x;i++').replace('i<2;i++','i<uRaySteps.y;i++')
  return s
}

const engine=await chromium.launch({executablePath:MIRAGE_CHROME,headless:true,args:['--enable-gpu','--use-angle=gl','--ozone-platform=x11']})
const rows=[]
try{
  const page=await engine.newPage()
  await page.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2')
    for(const key of ['EXT_clip_control','OES_standard_derivatives','EXT_color_buffer_float','WEBGL_clip_cull_distance'])gl.getExtension(key)
    window.link=(vs,fs)=>{
      const start=performance.now()
      const program=gl.createProgram()
      for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
        const shader=gl.createShader(type)
        gl.shaderSource(shader,source)
        gl.compileShader(shader)
        gl.attachShader(program,shader)
      }
      gl.linkProgram(program)
      const linked=gl.getProgramParameter(program,gl.LINK_STATUS)
      if(!linked)throw Error(gl.getProgramInfoLog(program)+' '+gl.getAttachedShaders(program).map(s=>gl.getShaderInfoLog(s)))
      const ms=performance.now()-start
      for(const s of gl.getAttachedShaders(program))gl.deleteShader(s)
      gl.deleteProgram(program)
      return Math.round(ms)
    }
  })
  for(const mode of ORDER)for(const id of IDS.split(',').map(Number)){
    const {vs,fs}=src[id]
    const body=change(fs,mode)
    if(mode!=='0'&&body===fs)continue
    const ms=await page.evaluate(([v,f])=>window.link(v,f),[vs,body])
    assert.ok(Number.isFinite(ms))
    console.log(mode,id,ms)
    rows.push({mode,id,ms})
    await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows))
  }
}finally{await engine.close()}
