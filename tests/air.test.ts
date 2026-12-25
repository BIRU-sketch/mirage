import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {valleyAir,lampLevel} from '../src/world/day.ts'

test('Daytime rain, mist and early dusk switch on lamps without changing solar time',()=>{
  assert.equal(lampLevel(.36,0,0,.17),0)
  assert.equal(lampLevel(.8,0,0,.24),0)
  assert.ok(lampLevel(.15,1,.9,.69)>.4)
  assert.ok(lampLevel(.52,1,1,.69)>.15)
  assert.ok(lampLevel(.06,.21,0,1)>lampLevel(.06,0,0,.04))
  for(const [cover,rain,mist] of [[0,0,.17],[.4,0,1],[1,1,.69]]){
    let previous=1
    for(let i=-1000;i<=1000;i++){
      const f=lampLevel(i*.001,cover,rain,mist)
      assert.ok(f>=0&&f<=previous&&previous-f<.009)
      previous=f
    }
  }
})
test('Aerosol falloff is finite from valley bottom to flight ceiling through the seasons',()=>{
  const dry=valleyAir(1,.2,0,.04,0)
  assert.deepEqual(dry,valleyAir(365,.2,0,.04,0))
  assert.ok(dry.haze>valleyAir(210,.2,0,.04,0).haze)
  assert.ok(dry.haze>valleyAir(1,.2,.94,.04,0).haze)
  assert.ok(dry.scale<valleyAir(1,.83,0,.04,0).scale)
  for(let h=-1;h<=1;h+=.023)for(let d=1;d<=365;d+=17){
    for(const [w,m,c] of [[0,.17,0],[.26,1,.3],[1,.69,1]]){
      const {haze,molecular,scale,warmth}=valleyAir(d,h,w,m,c)
      assert.ok(scale>300&&scale<=1010&&warmth>=0&&warmth<=1)
      const extinction=(y:number)=>molecular+haze*Math.exp((150-y)/scale)
      assert.ok(extinction(-312)>extinction(200)&&extinction(200)>extinction(9500))
      assert.ok(extinction(-312)<.01&&extinction(9500)>0)
    }
  }
})

test('Cloud jitter covers the interval uniformly and suppresses slow spatial and temporal variation',()=>{
  const samples=readFileSync('public/art/offsets.bin')
  assert.equal(samples.length,32*32*16)
  const bins=new Uint16Array(256)
  for(const value of samples)bins[value]++
  assert.ok(bins.every(n=>n===64))
  // Real and imaginary components of each low or high harmonic along a ray.
  const band=(size:number,stride:number,k:number)=>{
    const c=Array.from({length:size},(_,i)=>Math.cos(i*2*Math.PI*k/size))
    const s=Array.from({length:size},(_,i)=>Math.sin(i*2*Math.PI*k/size))
    let power=0
    for(let block=0;block<samples.length;block+=stride*size){
      for(let j=0;j<stride;j++){
        let x=0,y=0
        for(let i=0;i<size;i++){
          const v=samples[block+j+i*stride]-127.5
          x+=c[i]*v;y+=s[i]*v
        }
        power+=x*x+y*y
      }
    }
    return power
  }
  const early=band(16,1024,1)+band(16,1024,2)
  assert.ok(early<.1*(band(16,1024,6)+band(16,1024,7)))
  // A line samples a mix of high and low transverse frequencies.
  for(const stride of [1,32]){
    const first=band(32,stride,1)+band(32,stride,2)
    const last=band(32,stride,14)+band(32,stride,15)
    assert.ok(first<.67*last)
  }
})
