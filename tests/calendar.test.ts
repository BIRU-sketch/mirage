import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as A from 'astronomy-engine'
import {Almanac} from '../src/world/ephemeris.ts'
import {cityDate} from '../src/world/calendar.ts'
import {LAT,LON,radians} from '../src/world/geo.ts'

const book=new Almanac(new Uint8Array(gunzipSync(readFileSync('public/world/addis-2057.bin.gz'))).buffer)
test('Cubic reconstruction agrees with topocentric reference between local hour samples',t=>{
  const site=new A.Observer(LAT,LON,2350)
  let worst=0,checks=0
  for(const day of [1,33,81,103,105,136,173,213,241,315,365]){
    for(const hour of [.017,6.12,7.81,11.2,12.38,13.7,18.462,22.47,23.9]){
      const instant=new A.AstroTime(new Date(Date.UTC(2057,0,day,-3)+hour*3600000))
      const value=book.at(day,hour)
      const delta=new Float64Array(3)
      assert.ok(value[3]>.0044&&value[3]<.0049)
      assert.ok(value[7]>.004&&value[7]<.0051)
      for(const [body,index] of [[A.Body.Sun,0],[A.Body.Moon,4]] as const){
        const eq=A.Equator(body,instant,site,true,true)
        const {azimuth,altitude}=A.Horizon(instant,site,eq.ra,eq.dec)
        const a=azimuth*radians,b=altitude*radians,m=Math.hypot(...value.slice(index,index+3))
        delta[0]=value[index]/m-Math.sin(a)*Math.cos(b)
        delta[1]=value[index+1]/m-Math.sin(b)
        delta[2]=value[index+2]/m+Math.cos(a)*Math.cos(b)
        const error=2*Math.asin(Math.hypot(...delta)/2)/radians
        worst=Math.max(error,worst)
        checks++
      }
    }
  }
  t.diagnostic(checks+' directions, maximum angular error '+worst.toFixed(5)+' degrees')
  assert.ok(worst<.025)
})
test('Gregorian and Ethiopian labels agree at New Year and the opening viewpoint',()=>{
  assert.ok(cityDate(315).local.includes('2050'))
  assert.equal(cityDate(315).date,'11 Nov 2057')
  assert.ok(cityDate(1).local.includes('2049'))
  assert.ok(cityDate(365).local.includes('2050'))
  assert.ok(cityDate(255).local.includes('መስከረም'))
  assert.equal(cityDate(365).date,'31 Dec 2057')
})
test('Last hour interpolation is local to 2057 and next year wraps back to January',()=>{
  const end=[...book.at(365,23.99)]
  const jan=[...book.at(1,0)]
  assert.deepEqual([...book.at(365,24)],jan)
  assert.ok(Math.abs(end[5]-jan[5])>.01)
  assert.throws(()=>new Almanac(new ArrayBuffer(16)))
})

