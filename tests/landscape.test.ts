import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Relief} from '../src/world/geo.ts'
import {grade,parkZ,lakeY,gardenGround,stage,upperDeck} from '../src/world/gardens.ts'
import {Fabric,grass,rectangle} from '../src/world/design/fabric.ts'
import {drape} from '../src/world/design/landscape.ts'
import {friendship,parkPaths} from '../src/world/design/friendship.ts'
import {replaced} from '../src/world/parcels.ts'

const bytes=gunzipSync(readFileSync('public/world/relief.bin.gz'))
const relief=new Relief(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
const elsewhere=relief.at(-400,-4929)
grade(relief)

test('Sloped grounds match DEM triangles through rotation and holes',()=>{
  for(const angle of [0,Math.PI/4,.197,-1.092]){
    const out=new Fabric()
    drape(out,relief,rectangle(-10,-4930,137,105,angle),grass(),.14,[rectangle(-10,-4930,45,17,angle)])
    let area=0
    const d=out.data
    for(let i=0;i<d.length;i+=36){
      const x=(d[i]+d[i+12]+d[i+24])/3
      const z=(d[i+2]+d[i+14]+d[i+26])/3
      const y=(d[i+1]+d[i+13]+d[i+25])/3
      assert.ok(Math.abs(relief.at(x,z)+.14-y)<.00001)
      const signed=((d[i+14]-d[i+2])*(d[i+24]-d[i])-(d[i+12]-d[i])*(d[i+26]-d[i+2]))*.5
      assert.ok(signed>0)
      area+=signed
    }
    assert.ok(Math.abs(area-(137*105-45*17))<.001)
  }
})

test('Earthworks stay local and the fountain basin clears the height field',()=>{
  assert.equal(elsewhere,relief.at(-400,-4929))
  for(let x=-211;x<=-163;x+=3)for(let v=-47;v<=47;v+=2){
    assert.ok(relief.at(x,parkZ+v)<lakeY)
    assert.equal(gardenGround(x,parkZ+v),lakeY)
  }
  assert.ok(gardenGround(-142,parkZ)>stage)
  assert.ok(gardenGround(60,parkZ)>upperDeck)
  for(const path of parkPaths)for(const [x,z] of path)assert.ok(Number.isFinite(gardenGround(x,z)))
  for(const [x,z] of [[-103.78,-5014.8],[-103,-4840.9],[-156.72,-4820.59],[-147.5,-5025.59]])assert.ok(replaced(x,z))
})

test('Park authoring emits bounded finite geometry in all distance bands',()=>{
  const layers:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
  friendship(relief)(...layers)
  for(const layer of layers){
    assert.ok(layer.data.length>0&&layer.data.every(Number.isFinite))
    assert.ok(layer.indices.every(i=>i>=0&&i*12<layer.data.length))
    assert.ok(layer.indices.length/3<32_000)
  }
})


import {cityHall,hallGardens,hallSite,forecourt} from '../src/world/design/cityHall.ts'
import {nationalMuseum} from '../src/world/design/museum.ts'
import {museumGrounds} from '../src/world/design/grounds.ts'
import {menelik} from '../src/world/design/monument.ts'
import {adwa} from '../src/world/design/adwa.ts'
import {adwaFloor,podiumY,axis,reservedAdwa,terraces,victoryWalks} from '../src/world/arada.ts'

test('City Hall landing and all 56 descending stair treads provide drone clearance',()=>{
  const [x,y,z,a]=hallSite
  const bearing=a*Math.PI/180
  const ground=(l:number,v:number)=>forecourt(x+l*Math.cos(bearing)-v*Math.sin(bearing),z+l*Math.sin(bearing)+v*Math.cos(bearing))
  assert.equal(ground(0,32),y+1.2)
  for(let j=0;j<56;j++){
    for(const offset of [-35.11,0,33.62]){
      assert.ok(Math.abs(ground(offset,58.25+j*.5)-(y+1.2-j*.167))<.001)
    }
  }
  assert.equal(ground(0,90),-Infinity)
  assert.equal(ground(65,17),-Infinity)
})

test('Civic sites keep geometry finite and separate from generic blocks',()=>{
  for(const asset of [menelik,cityHall,hallGardens(relief),nationalMuseum,museumGrounds(relief),adwa(relief)]){
    const bands:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
    asset(...bands)
    for(const f of bands){
      assert.equal(f.data.length%12,0)
      assert.ok(f.data.every(Number.isFinite))
      assert.ok(f.indices.every(k=>k>=0&&k*12<f.data.length))
      assert.ok(f.indices.length/3<35_000)
    }
  }
  for(const [x,z] of [[204.16,-6417.03],[197.81,-6442.72],[-999.25,-6086.25]])assert.ok(replaced(x,z))
})

test('Adwa landings follow all six flights of stairs and leave the through street clear',()=>{
  const c=Math.cos(axis),s=Math.sin(axis)
  for(const [u,w,a,d,n] of terraces){
    for(let i=0;i<n;i++){
      const v=a+d*(i+.5)
      for(const p of [u-w*.43,u,u+w*.43]){
        const floor=adwaFloor(-936+p*c-v*s,-5880+p*s+v*c)
        assert.ok(Math.abs(floor-(podiumY-.194*(i+1)))<.0001)
      }
    }
  }
  for(const walk of victoryWalks)for(const [x,z] of walk)assert.ok(Number.isFinite(adwaFloor(x,z)))
  for(const [x,z] of [[-836,-6012],[-978,-5897],[-830,-5835]])assert.ok(replaced(x,z))
  for(const [x,z] of [[-905,-6037],[-848,-5872],[-801,-5858],[-915,-5894],[-738,-5999]])assert.ok(!reservedAdwa(x,z))
})

import {anwar} from '../src/world/design/anwar.ts'
import {raguel} from '../src/world/design/raguel.ts'
import {mosqueFloor,mosquePoint,anwarSite,sanctuary,anwarPaths} from '../src/world/merkato.ts'

test('Merkato prayer hall and market church keep their own grounds, streets and dome normals',()=>{
  for(const [x,z] of [[-2209.84,-5775.44],[-2091.38,-5870],[-2068.84,-5812.38]])assert.ok(replaced(x,z))
  for(const [x,z] of [[-2038,-5840],[-2045,-5766],[-2163,-5818],[-2179,-5866]])assert.ok(!sanctuary(x,z))
  for(let i=0;i<12;i++){
    const [x,z]=mosquePoint(3,26.83+.46*i)
    assert.ok(Math.abs(mosqueFloor(x,z)-(anwarSite[1]-.18*(i+1)))<.00001)
  }
  for(const row of anwarPaths)for(const [x,z] of row)assert.ok(sanctuary(x,z))
  for(const asset of [anwar,raguel]){
    const bands:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
    asset(relief)(...bands)
    for(const f of bands){
      assert.ok(f.data.every(Number.isFinite)&&f.data.length>0)
      assert.ok(f.indices.every(k=>k>=0&&k*12<f.data.length))
      assert.ok(f.indices.length/3<35_000)
    }
  }
  const cap=new Fabric()
  cap.dome(1,12,-8,3,6,grass(),16,7,true,1.3)
  const v=cap.data
  for(let i=0;i<v.length;i+=12){
    assert.ok(Math.abs(Math.hypot(v[i+3],v[i+4],v[i+5])-1)<.000001)
    assert.ok(v[i+3]*(v[i]-1)+v[i+4]*(v[i+1]-12)+v[i+5]*(v[i+2]+8)>0)
  }
})

import {nib,zemen,awash,wegagen,sengateraNorth} from '../src/world/design/financial.ts'
import {stationLion,theatreLion} from '../src/world/design/lions.ts'

test('Ras Abebe Aregay Street landmarks retain coherent height and geometry',()=>{
  const models=[nib,zemen,awash,wegagen,sengateraNorth,stationLion,theatreLion]
  const heights=[135,123,73,107,105,10,10]
  for(const [i,draft] of models.entries()){
    const bands:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
    draft(...bands)
    let height=0
    for(const layer of bands){
      assert.ok(layer.data.length>0&&layer.data.every(Number.isFinite))
      assert.equal(layer.data.length%12,0)
      assert.equal(layer.indices.length%3,0)
      assert.ok(layer.indices.every(k=>k>=0&&k*12<layer.data.length))
      assert.ok(layer.indices.length/3<24_000)
      for(let j=1;j<layer.data.length;j+=12)height=Math.max(height,layer.data[j])
    }
    assert.ok(Math.abs(height-heights[i])<1.71,draft.name+' '+height)
  }
  for(const [x,z] of [[-997.38,-3935.78],[-432.16,-3487.56],[-963.56,-3830],[-840.41,-4032.31]])assert.ok(replaced(x,z))
  for(const [x,z] of [[-995.53,-3808.03],[-948.75,-3911.44],[-1034.06,-3903.16]])assert.ok(!replaced(x,z))
})

import {nationalTheatre,rehearsal,theatreCourt,stationCourt,courtTrees} from '../src/world/design/theatre.ts'
import {courtWalks,landmarkGarden} from '../src/world/churchill.ts'

test('The theatre, both lion gardens and their walkers stay on their own sites',()=>{
  for(const draw of [nationalTheatre,rehearsal,theatreCourt(relief),stationCourt(relief)]){
    const bands:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
    draw(...bands)
    for(const layer of bands){
      assert.ok(layer.data.length>0&&layer.data.every(Number.isFinite))
      assert.ok(layer.indices.every(i=>i>=0&&i*12<layer.data.length))
      assert.ok(layer.indices.length/3<24000)
    }
  }
  for(const railway of [true,false]){
    const trees=courtTrees(relief,railway)
    for(let i=0;i<trees.length;i+=4)assert.ok(landmarkGarden(trees[i],trees[i+2]))
  }
  for(const trail of courtWalks){
    for(let i=1;i<trail.length;i++){
      const [x,z]=trail[i-1],[u,v]=trail[i]
      assert.ok(landmarkGarden(.5*(x+u),.5*(z+v)))
    }
  }
  for(const [x,z] of [[-860.97,-3988.09],[-879,-3940.28],[-883.12,-4017.44],[-870.16,-4013.62]])assert.ok(replaced(x,z))
  for(const [x,z] of [[-813,-4013],[-840,-4060],[-769,-3411],[-737,-3424]])assert.ok(!landmarkGarden(x,z))
})

test('sky visibility has complete mip levels with diminishing mean obstruction at height',()=>{
  const field=gunzipSync(readFileSync('public/world/openness.bin.gz'))
  let start=0,previous=255
  for(const width of [3072,1536,768,384]){
    const end=start+width*width
    let sum=0,peak=0
    for(let i=start;i<end;i++){
      sum+=field[i]
      if(field[i]>peak)peak=field[i]
    }
    const mean=sum/(end-start)
    assert.ok(mean>0&&mean<previous&&peak>100)
    previous=mean
    start=end
  }
  assert.equal(field.length,start)
})

test('The district height field resolves the stadium bowl, the Science Museum annulus and the new park',()=>{
  const raw=gunzipSync(readFileSync('public/world/mass.bin.gz'))
  const h=(x:number,z:number)=>(raw[Math.floor(z/5+3072)*6144+Math.floor(x/5+3072)]/12)**2
  assert.ok(h(-392,-3686)<4&&h(-439,-3645)>15)
  assert.ok(h(265,-4587)<6&&h(319,-4587)>13)
  assert.ok(h(1643,-3807)<2&&h(1683,-3676)>9)
  assert.ok(Math.abs(h(-630,-4042)-209)<5)
})
