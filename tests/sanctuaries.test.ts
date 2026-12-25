import test from 'node:test'
import assert from 'node:assert/strict'
import {relief} from '../scripts/world/sample.mjs'
import {walkthrough} from './tour.ts'
import {giorgisHall,verifyGrades,interiorAt} from '../src/world/venues.ts'
import {saintGeorge} from '../src/world/design/heritage.ts'
import {giorgisInterior} from '../src/world/design/giorgis.ts'
import {TAU} from '../src/world/design/fabric.ts'

test('Giorgis permits three approaches and a complete circuit, protecting the central sanctuary',()=>{
  const v=giorgisHall,f=v.frame
  assert.ok(verifyGrades(relief).find(g=>g.key===v.key)!.pad>1.2)
  const {fly,stop}=walkthrough(v,giorgisInterior,saintGeorge,[f.x,v.base,f.z,f.a])
  const pin=(a:number,r:number,h=1.559):[number,number,number]=>[-r*Math.sin(a),r*Math.cos(a),h]
  for(const entry of v.entries){
    const a=entry.a!
    fly(pin(a,22,.149),pin(a,16.334),pin(a,10.813),pin(a,7.883))
    stop(pin(a,9.416),pin(a,3.284))
  }
  const circuit=Array.from({length:41},(_,i)=>pin(i*TAU/40,11.757))
  fly(...circuit)
  for(const [u,z,y] of circuit)assert.equal(interiorAt(u+f.x,y+v.base,z+f.z),v)
  stop([10.16,0,1.5],[20.94,0,1.5])
  stop([-10.447,-4.312,2],[-10.447,-4.312,-2])
  stop([-10.447,-4.312,2],[-10.447,-4.312,12.752])
  stop([3.944,-10.937,2.54],[3.944,-17.634,2.54])
})
