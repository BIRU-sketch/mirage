import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Basins} from '../src/world/basins.ts'
import {SoundField,places,type Listener} from '../src/world/listening.ts'
import {Network} from '../src/world/network.ts'
import {pitches} from '../src/world/trades.ts'
import {listen} from '../scripts/local-server.mjs'

const data=(n:string)=>gunzipSync(readFileSync('public/world/'+n+'.bin.gz'))
const exact=(n:string)=>Uint8Array.from(data(n)).buffer
const field=new SoundField(data('cover'),data('mass'),new Network(exact('streets')),pitches(exact('merkato')),new Basins(exact('basins')))
const listener:Listener={x:-2517,z:-5322,height:1.86,heading:0,hour:8.2,rain:0,night:0,traffic:.8}
const sample=(overrides:Partial<Listener>)=>field.sample({...listener,...overrides})

test('open pitches and low roofs independently select crowd and rainfall',()=>{
  assert.ok(sample({}).merkato.gain>.55)
  assert.equal(sample({}).tin.gain,0)
  assert.equal(sample({hour:19.5}).merkato.gain,0)
  assert.ok(sample({rain:.94}).tin.gain>.4)
  assert.equal(sample({x:4200,z:210,rain:1}).tin.gain,0)
  assert.ok(sample({x:-372,z:-11965}).gums.gain>.31)
  for(const record of Object.values(sample({height:1600,rain:1})))assert.equal(record.gain,0)
})
test('river panning follows the right vector of the drone and falls off at altitude',()=>{
  const quay={x:-141.6,z:-3714.4,height:2}
  const {pan,gain}=sample({...quay,heading:-39}).akaki
  assert.ok(gain>.5&&pan<-.35)
  assert.ok(Math.abs(sample({...quay,heading:141}).akaki.pan+pan)<1e-5)
  assert.equal(sample({...quay,height:111}).akaki.gain,0)
})
test('Aerial audio sampling stays finite across all edges of the city',()=>{
  for(const x of [-20480,0,20480])for(const z of [-20480,0,20480]){
    for(const {gain,pan,cutoff} of Object.values(sample({x,z,rain:1}))){
      assert.ok(gain>=0&&gain<=1.1&&Math.abs(pan)<=1&&cutoff>0)
    }
  }
})
test('The local server serves each loop with an Ogg MIME type and Opus header',async t=>{
  const {server,url}=await listen('public',0)
  t.after(()=>server.close())
  for(const name of places){
    const r=await fetch(url+'audio/'+name+'.ogg')
    assert.equal(r.status,200)
    assert.equal(r.headers.get('content-type'),'audio/ogg')
    const bytes=Buffer.from(await r.arrayBuffer())
    assert.ok(bytes.includes('OpusHead'))
  }
})

test('reservoir sound pans to shore and fades over open water or with altitude',()=>{
  const at={x:-13734,z:-11710}
  const {gain,pan}=sample(at).gefersa
  assert.ok(gain>.64&&pan>.18)
  assert.ok(Math.abs(sample({...at,heading:180}).gefersa.pan+pan)<1e-5)
  assert.ok(sample({...at,x:-13620}).gefersa.gain<gain*.57)
  assert.equal(sample({...at,height:111}).gefersa.gain,0)
  assert.equal(sample({}).gefersa.gain,0)
})

import {beherawi} from '../src/world/auditorium.ts'
test('theatre music follows the stage, carries softly into the foyer and falls silent outside or after hours',()=>{
  const at=(u:number,v:number,hour=16.22,heading=beherawi.angle)=>{
    const [x,z]=beherawi.at(u,v)
    return {...sample({x,z,hour,heading,height:3.7}).stage}
  }
  const seats=at(-7,-3),lobby=at(0,34)
  assert.ok(seats.pan>.15&&at(-7,-3,16.22,beherawi.angle+180).pan<-.15)
  assert.ok(lobby.gain<seats.gain*.39&&lobby.cutoff<seats.cutoff*.4)
  assert.equal(at(0,55).gain,0)
  assert.equal(at(0,-9,23).gain,0)
})
