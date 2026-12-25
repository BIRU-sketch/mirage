import test from 'node:test'
import assert from 'node:assert/strict'
import {frameTime,validPlace,recall} from '../src/flight/frames.ts'
import {keyOf,type Location,type Frame} from '../src/world/gazetteer.ts'
import type {Drone} from '../src/flight/drone.ts'
import type {Climate} from '../src/render/climate.ts'

const frame:Frame={id:'camera-44',lens:53,day:315,hour:7.81,preset:'after',preview:'data:image/jpeg;base64,dGhpcyBpcyBhdCBkYXdu'}
const position:Location={type:'pin',name:'ቦሌ',x:3012,z:-1459}
const view:Location={...position,frame,view:[3012,-1459,147,190,-27]}

test('Legacy bookmarks still work. Two flight frames at one location remain distinct after renaming.',()=>{
  assert.ok(validPlace(position))
  assert.ok(validPlace(view))
  assert.equal(keyOf(view),keyOf({...view,name:'At first light'}))
  assert.notEqual(keyOf(view),keyOf({...view,frame:{...frame,id:'camera-45'}}))
  assert.notEqual(keyOf(view),keyOf(position))
  assert.equal(frameTime(frame),'07:48')
  assert.equal(frameTime({...frame,hour:9/60}),'00:09')
})

test('Invalid stored views cannot supply foreign resources or nonfinite camera settings',()=>{
  const badFrames=[
    {...frame,hour:-.03},{...frame,lens:Infinity},{...frame,day:0},
    {...frame,preview:'https://example.org/test.jpg'},{...frame,preview:'data:image/jpeg;base64,a" data-act="edit'},
    {...frame,preview:'data:image/svg+xml;base64,abcd'},{...frame,id:null},
    {...frame,preset:'constructor'},
  ]
  for(const f of badFrames)assert.equal(validPlace({...view,frame:f as Frame}),false)
  for(const p of [null,undefined,'hi',{x:NaN},{...view,x:20481},{...view,am:5},{...view,view:"hi"},
    {...view,view:[3012,-1459,12,0,100]},{...view,x:-2234},{...view,z:undefined}]){
    assert.equal(validPlace(p as Location),false)
  }
})

test('Recall freezes the solar clock and synchronizes the preset in a single step',()=>{
  let changed=false,lens=0
  const d={setFov(fov:number){lens=fov}} as Drone
  const c={hour:20,day:5,rate:360,preset:'clear',update(dt:number,snap=false){
    assert.ok(snap&&dt===0);changed=true
  }} as Climate
  recall(frame,c,d)
  assert.ok(changed)
  assert.equal(lens,53)
  assert.deepEqual([c.day,c.hour,c.rate,c.preset],[315,7.81,0,'after'])
})


import {subpixels,printSize} from '../src/flight/photo.ts'
import {defaults,normalize} from '../src/flight/settings.ts'

test('Shutter offsets preserve the centre and rotate across four quadrants',()=>{
  assert.equal(new Set(subpixels.map(([x,y])=>Math.sign(x)*2+Math.sign(y))).size,4)
  for(let i=0;i<2;i++){
    assert.ok(subpixels.every(s=>Math.abs(s[i])<.5))
    assert.equal(subpixels.reduce((n,s)=>n+s[i],0),0)
    assert.equal(new Set(subpixels.map(s=>s[i])).size,4)
  }
})
test('Still photos retain the pilot’s viewfinder, limits and preferred output size',()=>{
  assert.deepEqual(printSize(1920,16/9),{width:1920,height:1080})
  assert.deepEqual(printSize(2560,9/16),{width:1440,height:2560})
  assert.deepEqual(printSize(3840,21/9),{width:3840,height:1646})
  assert.deepEqual(printSize(3840,1.6,2048),{width:2048,height:1280})
  assert.equal(normalize({photo:20480}).photo,defaults.photo)
  assert.equal(normalize({photo:3840}).photo,3840)
  assert.equal(normalize({photo:NaN}).photo,defaults.photo)
  assert.throws(()=>printSize(1920,0))
})
