import test from 'node:test'
import assert from 'node:assert/strict'
import {FrameBudget} from '../src/render/performance.ts'
import {defaults} from '../src/flight/settings.ts'
import type {WebGLRenderer} from 'three'

function desktop(adapter='Mesa Intel(R) UHD Graphics 620 (KBL GT2)'){
  Object.assign(globalThis,{innerWidth:1366,innerHeight:768,devicePixelRatio:1,document:{addEventListener(){}}})
  const frame={width:0,height:0}
  const gl={getExtension(){return {UNMASKED_RENDERER_WEBGL:1}},getParameter(){return adapter}}
  const renderer={
    getContext(){return gl},
    setDrawingBufferSize(w:number,h:number,r:number){frame.width=Math.floor(w*r);frame.height=Math.floor(h*r)},
  }
  const settings={...defaults}
  const budget=new FrameBudget(renderer as unknown as WebGLRenderer,settings)
  let now=0
  function run(fps:number,seconds:number){
    for(let j=0;j<fps*seconds;j++)budget.begin(now+=1000/fps)
  }
  return {budget,settings,run,frame}
}

test('Only sustained pressure narrows automatic presentation on a compact GPU',()=>{
  const {budget,settings,run,frame}=desktop()
  const full=frame.width
  run(26,1)
  assert.equal(frame.width,full)
  run(28,12)
  assert.ok(budget.reconstruct)
  const sample=budget.sampleWidth
  assert.ok(sample>=709)
  assert.ok(Math.abs(frame.width/sample-1.5)<.003)
  run(60,4)
  assert.ok(Math.abs(frame.width/sample-1.5)<.003)
  run(60,50)
  assert.ok(frame.width>sample*1.645)
  settings.target=30
  run(30,1)
  assert.ok(frame.width>1280)
  run(25,16)
  assert.ok(frame.width/budget.sampleWidth>1.8)
})

test('Manual and high-end outputs keep their requested scale',()=>{
  const {budget,settings,run,frame}=desktop()
  settings.adaptive=false;settings.upscale=0
  run(17,13)
  assert.equal(frame.width,1366)
  assert.equal(budget.sampleWidth,1366)
  settings.adaptive=true;settings.upscale=2
  run(23,14)
  assert.equal(frame.width,1366)
  assert.ok(budget.reconstruct)
  const other=desktop('Discrete test adapter')
  other.run(22,20)
  assert.ok(other.frame.width/other.budget.sampleWidth>1.8)
})
