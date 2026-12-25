import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {highlights,marketSections,skyStops} from '../src/world/gazetteer.ts'
import {scenes,sceneOf} from '../src/world/scenes.ts'
import {validPlace} from '../src/flight/frames.ts'
import {adjacent,tile,lightCard} from '../src/ui/album.ts'

test('Every featured viewpoint has its own local render and valid flight conditions',()=>{
  const places=[...highlights,...marketSections,...skyStops.slice(1)]
  assert.equal(scenes.length,places.length)
  assert.equal(new Set(scenes.map(s=>s.id)).size,places.length)
  for(const p of places){
    assert.ok(validPlace(p),p.name)
    const s=sceneOf({...p})
    assert.ok(s)
    assert.equal(s.place,p)
    assert.match(s.source,/^\/views\/[a-z0-9-]+\.webp$/)
    const raw=readFileSync('public'+s.source)
    assert.equal(raw.toString('ascii',8,12),'WEBP')
    assert.ok(raw.length>3600&&raw.length<180000)
    assert.ok(s.day>=1&&s.day<=365&&s.hour>=0&&s.hour<24&&s.lens>=20&&s.lens<=90)
    assert.ok(tile(p).includes(s.source))
    assert.match(lightCard(p,false,true),/aria-pressed="false"/)
    assert.doesNotMatch(lightCard(p,false,false),/data-act="match"/)
    assert.match(lightCard(p,true,true),/aria-pressed="true"/)
  }
})
test('Browsing wraps within search results and can leave a one-result search',()=>{
  const stations=skyStops.map(s=>({...s}))
  const start=sceneOf(stations[0])!
  assert.equal(adjacent(start,stations,scenes,-1).id,'kinf-9')
  assert.equal(adjacent(scenes[0],[highlights[0]],scenes,1).id,'cbe')
  assert.equal(adjacent(undefined,[],scenes,-1),scenes.at(-1))
  assert.equal(adjacent(undefined,[],scenes,1),scenes[0])
  assert.equal(sceneOf({...start.place,frame:{...start,id:'localview'}}),undefined)
})
