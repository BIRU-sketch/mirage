// Test the real sky and volume shaders without loading city geometry.
// Separate the cost of a cold integration from the four-phase steady state.
import {inspect} from './view.mjs'
import {views} from './survey.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {LABEL='sky',ORDER='01',DETAIL=.9,FRAMES=24,MS,REST,TURN=0,RISE=0,SHIFT=0,SHOTS='1',TIME=12,DAY=315}=process.env
const poses={...views,
  morning:[-187,-3610,315,-72,22,7.81], noonSky:[-187,-3610,315,-72,25,12.28],
  summit:[-390,-11930,790,176,21,10], lowSun:[-269,-3709,212,-103,15,17.27],
  afternoon:[3105,-6215,226,32,26,15.21],
  shower:[-2300,-3000,199,257,21,15,'shower'], over:[0,-3800,2860,310,-24,14.5],
  vapor:[-680,-4400,1914,-25,-7,17,'broken'],high:[3090,2160,4910,35,-54,11.56],
  star:[-287,-3610,317,-28,17,19.64], twilightSky:[0,-4110,280,-84,12,18.01],
}
let keys=process.argv.slice(2)
if(!keys.length)keys=['morning','noonSky','summit','lowSun','over','vapor','shower']
for(const key of keys)assert.ok(poses[key],key)
const shaders={},rows=[]
for(const mode of ORDER)if(!'01'.includes(mode))shaders[mode]=await readFile('.cache/cloud'+mode+'.glsl','utf8')
await inspect(async(page,shot)=>{
  await page.evaluate(async ([codes,detail,count,time,day,turn,rise,shift,rest])=>{
    const root='/src/'
    const [T,{texture,binary},{Almanac},{Clouds},{Climate},{Daylight},{skyDome},{default:base}]=await Promise.all([
      import('/scripts/lab-entry.ts'),
      import(root+'world/assets.ts'),import(root+'world/ephemeris.ts'),import(root+'render/clouds.ts'),
      import(root+'render/climate.ts'),import(root+'render/daylight.ts'),import(root+'render/land.ts'),
      import(root+'render/atmosphere.glsl?raw'),
    ])
    const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,reversedDepthBuffer:true,antialias:false})
    renderer.setSize(innerWidth,innerHeight)
    document.body.appendChild(renderer.domElement)
    const camera=new T.PerspectiveCamera(59,innerWidth/innerHeight,.35,80000)
    const climate=new Climate({
      fields:await texture('/art/fields.png'),
      calendar:new Almanac(await binary('/world/addis-2057.bin.gz')),
    })
    climate.day=day
    const [daylight,clouds]=await Promise.all([Daylight.create(climate),Clouds.create(climate)])
    const sky=new T.Scene()
    sky.add(skyDome(climate),clouds.overlay)
    const material=clouds.scene.children[0].material
    const sources={0:material.fragmentShader,1:material.fragmentShader}
    for(const [id,s] of Object.entries(codes))sources[id]=base+s
    const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
    window.testCloud=async([pose,mode,measure])=>{
      const [x,z,y,heading,pitch,hour,preset='broken']=pose
      camera.position.set(x,y,z)
      camera.rotation.set(pitch*Math.PI/180,-heading*Math.PI/180,0,'YXZ')
      camera.updateMatrixWorld()
      climate.hour=hour
      climate.elapsed=time
      climate.preset=preset
      if(rest){
        const steps=count-1
        camera.rotation.y+=steps*turn*Math.PI/180
        camera.position.y+=steps*rise
        camera.position.x+=steps*shift
        camera.updateMatrixWorld()
        climate.elapsed+=steps/40
      }
      climate.update(0,true)
      daylight.update(renderer,camera)
      clouds.sparse=mode==='1'
      material.fragmentShader=sources[mode]
      material.needsUpdate=true
      clouds.convergence=0
      clouds.frame.value=0
      clouds.cover=-10
      const update=()=>{
        clouds.update(renderer,camera,detail,true)
      }
      update()
      const queries=[]
      for(let j=1;j<count;j++){
        if(!rest&&(turn||rise||shift)){
          camera.rotation.y+=turn*Math.PI/180
          camera.position.y+=rise
          camera.position.x+=shift
          camera.updateMatrixWorld()
          climate.update(1/40)
          daylight.update(renderer,camera)
        }
        if(measure&&j%3===0)await new Promise(requestAnimationFrame)
        const q=ext&&measure&&gl.createQuery()
        if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
        update()
        if(q){
          gl.endQuery(ext.TIME_ELAPSED_EXT)
          queries.push(q)
        }
      }
      renderer.setRenderTarget(null)
      renderer.render(sky,camera)
      const values=[]
      if(queries.length){
        gl.flush()
        for(let n=0;n<500&&!gl.getQueryParameter(queries.at(-1),gl.QUERY_RESULT_AVAILABLE);n++)
          await new Promise(requestAnimationFrame)
        const disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT)
        for(const q of queries){
          if(!disjoint&&gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))
            values.push(+(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6).toFixed(3))
          gl.deleteQuery(q)
        }
      }
      const {width:w,height:h}=clouds.target
      const img=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(clouds.target,0,0,w,h,img)
      let cover=0,edge=0
      for(let j=3;j<img.length;j+=4){
        cover+=img[j]/255
        if(img[j]>22&&img[j]<233)edge++
      }
      const size=w*h
      const stable=values.slice(3).sort((a,b)=>a-b)
      return {w,h,cover:+(cover/size).toFixed(3),edge:+(edge/size).toFixed(3),gpu:values,median:stable[stable.length>>1],error:gl.getError()}
    }
  },[shaders,+DETAIL,+FRAMES,+TIME,+DAY,+TURN,+RISE,+SHIFT,!!REST])
  for(const name of keys)for(const mode of ORDER){
    const q=await page.evaluate(args=>window.testCloud(args),[poses[name],mode,!!MS])
    assert.equal(q.error,0)
    if(+SHOTS)await shot(LABEL+'-'+name+mode,71)
    console.log(name,mode,q.w,q.h,q.cover,q.edge,q.median||'-')
    rows.push({name,mode,...q})
    await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows))
  }
},{},page=>page.route(process.env.URL??'http://127.0.0.1:5173/',route=>route.fulfill({
  contentType:'text/html',body:'<!doctype html><style>body{margin:0;background:#121924;overflow:hidden}</style><body><div id="boot" class="done"></div></body>'
})))
