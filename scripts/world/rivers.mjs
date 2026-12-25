import {BankSpace} from './bank-space.mjs'
import {net} from './clearance.mjs'
import {Way,positionAlong,keyAt} from '../../src/world/network.ts'
import {waterProfile} from '../../src/world/rivers.ts'
import {distanceToEdge,random} from '../../src/world/movement.ts'
import {riversideWalk} from '../../src/world/promenade.ts'
import {plantCode} from '../../src/world/flora.ts'
import {readFileSync,writeFileSync} from 'node:fs'
import {layer} from './layer.mjs'
import {gzipSync,gunzipSync} from 'node:zlib'

const lots=new BankSpace()
const water=[]
for(const [index,r] of net.routes.entries()){
  if(r.kind!==Way.Water)continue
  water.push({index,r})
}
console.log(lots.grid.size,'sectors')
const tiles=Array.from({length:6400},()=>[])
const counts=new Uint32Array(8)
let local=0,marsh=0
// Stagger the taller trees away from the lip, then plant bushes on open
// stretches. Low reeds and grasses form clumps just inside the waterline.
for(let row=0;row<5;row++)for(const {index,r} of water){
  if(row>2&&!r.points.some((q,i)=>i%3===1&&q>15133))continue
  const w=r.width*.5
  for(const side of [-1,1]){
    const init=index*6853+side*98837+row*927197
    const span=row===0?8.82:row===1?4.57:row===2?3.06:1.79
    for(let j=1,d=span*random(init);d<r.length;d+=span*(.679+.77*random(init+(j++)*311))){
      const seed=init+j*467
      const {x:a,z:b,dx,dz}=positionAlong(r,d)
      const {width,lining,wet}=waterProfile(a,b,w)
      if(row===2&&(lining>.71||random(seed+415)<.62+.42*lining-.47*wet))continue
      if(row===1&&random(seed+873)<.26+.08*wet)continue
      if(row>2){
        if(!wet)continue
        const patch=.54+.32*Math.sin(.054*a+.071*b+side)+.22*Math.cos(.17*a-.14*b+side)
        if(random(seed+455)>wet*patch)continue
      }
      const forest=random(Math.floor(a/42)*114019+Math.floor(b/42)*4177)
      let kind,h,radius,buffer
      const id=random(seed+321)
      if(row===0){
        if(random(seed+445)>.47+.35*forest+.21*lining-.482*wet)continue
        kind=id<.18?0:id<.72?1:id<.94?2:3
        h=5.81+random(seed+6)*6.4+forest*2.4
        radius=kind===0?1.42:2.1
        buffer=width+1.9+random(seed+772)*5.13
      }else if(row===1){
        kind=id<.51-.248*wet?5:id<.84?6:7
        h=kind===5?.98+random(seed+23)*1.38:.59+random(seed+43)*.69
        radius=.61
        buffer=width+.51+random(seed+54)*1.85
      }else if(row>2){
        kind=id>.51?4:id<.17?7:6
        h=(kind===4?1.45:.72)*(.71+random(seed+13)*.9)
        radius=.412
        buffer=(row===3?.62:3.15)+random(seed+32)*2.32
      }else{
        kind=id>.48-.18*wet?4:6
        h=kind===4?1.185+random(seed+48)*1.06:.64+random(seed+38)*.53
        radius=.37
        buffer=.112-random(seed+113)*.223
      }
      const move=side*(w+.21+buffer)
      const x=Math.round((a-dz*move)*8)/8,z=Math.round((b+dx*move)*8)/8
      if(!lots.space(x,z,radius)||riversideWalk(x,z)||row===0&&riversideWalk(a-dz*(move-side*1.9),b+dx*(move-side*1.9)))continue
      let bank=99
      for(const part of lots.get(x,z).water)bank=Math.min(bank,Math.sqrt(distanceToEdge(x,z,part.r.points,part.i))-part.w)
      if(row<2&&bank<width+radius*.59||row>=2&&bank<-.91)continue
      // Below grade herbs are tagged separately so the renderer can
      // reconstruct the surface height from the current terrain.
      tiles[keyAt(x,z)].push([plantCode(x,z,kind,h),row>=2])
      if(wet>.5)marsh++
      counts[kind]++
      lots.place(x,z,radius)
      if(Math.abs(x+160)<190&&Math.abs(z+3610)<190)local++
    }
  }
}
// Two ranges per cell. The first lies on the high bank, the second by the
// water. Prefixes are absolute uint32 offsets into this same file.
const start=tiles.length*2+1
const words=new Uint32Array(start+counts.reduce((a,b)=>a+b))
let slot=start,id=0
for(const list of tiles)for(const low of [false,true]){
  words[id++]=slot
  for(const [code,lower] of list)if(lower===low)words[slot++]=code
}
words[id]=slot
const buffer=gzipSync(words,{level:9})
if(process.argv.includes('--verify')){
  const expected=gunzipSync(readFileSync(layer('banks.bin.gz')))
  if(!Buffer.from(words.buffer).equals(expected))throw Error('River vegetation does not match the current city')
  console.log('Verified riverbank records')
}else writeFileSync(process.env.BANKS||'public/world/banks.bin.gz',buffer)
console.log(Array.from(counts),slot-start,'specimens of which',local,'by the stadium and',marsh,'in the wetland. Bytes',buffer.length)
