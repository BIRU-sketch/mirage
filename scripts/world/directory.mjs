/** Resolve OSM amenity points to streamed city parcels. No point can
 * create a building, and a shared premise has a single main tenant. */
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {layer} from './layer.mjs'
import {addresses} from './tenants.mjs'
import {relief} from './sample.mjs'
import {inside,clamp} from '../../src/world/geo.ts'
import {fromCell,cellId} from '../../src/world/packets.ts'
import {readBuilding} from '../../src/world/building.ts'
import {replaced} from '../../src/world/parcels.ts'
import {homeEntry,approachPose} from '../../src/flight/entrances.ts'
import {planHome} from '../../src/world/floorplan.ts'
import {rectangle} from '../../src/world/mesh.ts'
import {publicSites} from '../../src/world/venues.ts'

const banks=[
  [/commercial|comercial|\bcbe\b|ንግድ ባንክ/i,0,0x54205a],
  [/nib|ንብ ባንክ/i,4,0x723e2b],[/zemen|ዘመን/i,5,0xaa1631],
  [/w[eo]gagen|ወጋገን/i,118,0xe27326],[/awash|አዋሽ/i,119,0x164782],
  [/dashen|ዳሽን/i,320,0x193e76],[/abyssinia|አቢሲኒያ/i,321,0xe4a22c],
  [/ahadu|አሐዱ/i,322,0x192d71],[/united|hibret|ሕብረት/i,323,0x195a79],
  [/tsehay|ፀሐይ|ጸሐይ/i,324,0x135363],[/co[- ]?op|ኅብረት ሥራ/i,326,0x144878],
  [/oromia|ኦሮሚያ/i,325,0x0c5f35],[/b[ei]rhan|ብርሃን/i,327,0x1a4276],
  [/bun+na|buna|ቡና/i,328,0x662e29],[/lion|anbesa|አንበሳ/i,329,0x15589c],
  [/enat|እናት/i,330,0x633569],[/abay|አባይ/i,331,0x087184],
  [/^addis bank|አዲስ ባንክ/i,332,0x702955],[/global bank/i,333,0x16584f],
  [/gadaa|ገዳ/i,334,0x244135],[/siinqee|ሲንቄ/i,335,0x453a75],
  [/^national bank/i,336,0x31475e],[/development bank/i,337,0x193354],
]
function scheme(use,name){
  if(use==='hotel')return [342,0x785544]
  if(use==='mall')return [319,0x214455]
  if(use==='office')return [350,0x333e4f]
  return banks.find(row=>row[0].test(name))?.slice(1)??[338,0x15566b]
}
const raw=JSON.parse(readFileSync('.cache/city/directory.json','utf8'))
const parts=JSON.parse(readFileSync(layer('structure.json'),'utf8')).parts
const table=new Map(),unit=48
const bucket=(x,z)=>(Math.floor(x/unit)+600)+(Math.floor(z/unit)+600)*1200
for(const [key,p] of Object.entries(addresses))if(p.at&&!raw.some(r=>r[0]===key))
  raw.push([key,'hotel',...p.at,p.name,p.am])
for(const [feature,use,cx,cz,original,local] of raw){
  const patch=addresses[feature]
  const [x,z]=patch?.at??[cx,cz],am=patch?.am??local
  const name=(patch?.name??original).replace(/\s+/g,' ').trim()
  if(/^home of /i.test(name)||name.length<3||!/[a-zA-Z\u1200-\u137f]/.test(name)||name.length>99)continue
  if(publicSites.some(v=>Math.hypot(x-v.frame.x,z-v.frame.z)<v.radius+1.2&&inside(v.frame.u(x,z),v.frame.v(x,z),v.perimeter)))continue
  const [sign,color]=patch?.sign?[patch.sign,patch.color]:scheme(use,name)
  const row={tenant:{feature,use,name,am,sign,color},x,z,choice:undefined}
  const key=bucket(x,z)
  const block=table.get(key)??{rows:[],lots:[]}
  block.rows.push(row);table.set(key,block)
}
for(const id of parts){
  const bytes=gunzipSync(readFileSync(layer('blocks/'+id+'.bin.gz')))
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  for(let k=0;k<16;k++){
    const cell=cellId(id,k),[x,z]=fromCell(cell)
    const begin=view.getUint32(4*k,true),end=view.getUint32(4*(k+1),true)
    for(let i=begin;i<end;i+=16+view.getUint8(i+15)*4){
      const cx=x+view.getUint16(i,true)/32,cz=z+view.getUint16(i+2,true)/32
      const r=Math.hypot(view.getUint16(i+4,true),view.getUint16(i+6,true))/32+32
      let parcel
      for(let a=Math.floor((cx-r)/unit);a<=Math.floor((cx+r)/unit);a++)for(let b=Math.floor((cz-r)/unit);b<=Math.floor((cz+r)/unit);b++){
        const block=table.get(a+600+(b+600)*1200)
        if(!block)continue
        if(!parcel){
          const q=readBuilding(relief,view,i,x,z,true)
          if(replaced(q.x,q.z,q.w,q.d,q.a))continue
          const ring=q.ring.length?q.ring:rectangle(q.x,q.z,q.w,q.d,q.a)
          parcel={id:cell+'-'+(i-begin),b:q,ring}
        }
        block.lots.push(parcel)
      }
    }
  }
}
function separation(x,z,ring){
  if(inside(x,z,ring))return 0
  let best=Infinity,last=ring.at(-1)
  for(const p of ring){
    const dx=p[0]-last[0],dz=p[1]-last[1],a=x-last[0],b=z-last[1]
    const a0=clamp((dx*a+dz*b)/Math.max(.0001,dx*dx+dz*dz),0,1)
    best=Math.min(best,Math.hypot(a-dx*a0,b-dz*a0))
    last=p
  }
  return best
}
const directory=[],pending=[]
for(const {rows,lots} of table.values()){
  for(const {tenant,x,z} of rows){
    const candidates=[]
    for(const parcel of lots){
      const {b,ring}=parcel
      if(b.h<2.437||b.kind>12||b.d*b.w<37||Math.min(b.w,b.d)<3.178)continue
      const d=separation(x,z,ring)
      if(d>2.613)continue
      const distance=Math.hypot(b.x-x,b.z-z)
      candidates.push({parcel,d,score:d+.009*distance})
    }
    // Keep pre-existing retail addresses on shop lots when the point
    // lies between stores and an adjacent industrial shell.
    const preferred=candidates.filter(row=>row.parcel.b.kind!==11)
    const matches=preferred.length&&!addresses[tenant.feature]?.door?preferred:candidates
    matches.sort((a,b)=>a.score-b.score)
    if(!matches.length||matches[0].d>.4&&matches[1]?.d<matches[0].d+.754)continue
    const {parcel,score}=matches[0]
    const {id,b}=parcel
    const blocked=(x,z)=>lots.some(p=>p.id!==id&&inside(x,z,p.ring))
    const door=addresses[tenant.feature]?.door
    if(door&&door[0]!==id)throw Error('Survey mismatch '+tenant.feature+' '+id)
    let plan=planHome(b,relief,undefined,blocked,door?{...tenant,edge:door[1],offset:door[2]}:tenant)
    // Slide along the specified elevation when the centre falls on an
    // outbuilding or landscaping. Leave a generous route to the lobby.
    if(door&&(plan?.score??-1)<0)for(let j=1;j<16;j++)for(const s of [1,-1]){
      const next=planHome(b,relief,undefined,blocked,{...tenant,edge:door[1],offset:door[2]+j*s*1.637})
      if(next?.edge===door[1]&&next.score>(plan?.score??-Infinity)&&next.door>1.81)plan=next
    }
    if(door&&plan?.edge!==door[1])throw Error('Gate mismatch '+tenant.feature)
    if(!plan||plan.score<0||plan.door<1.094||plan.depth<2.174)continue
    const priority=door?-1:({bank:0,hotel:1,mall:2,office:3}[tenant.use])*10+(tenant.feature.startsWith('w')?0:3)+score
    const g=homeEntry(plan,id,tenant.name)
    const end=g.depth+g.length
    const target=Math.min(6.04,1.725+plan.door*1.381)
    g.setback=.417
    // Look ahead from the final tread through a shoulder-width lane.
    // Stop before a compound or a concave return of this building.
    for(let v=end+.484;v<=target;v+=.238){
      let free=true
      for(const u of [-.637,0,.637]){
        const [a,b]=plan.frame.at(u,v)
        if(inside(u,v,plan.ring)||blocked(a,b)||relief.at(a,b)>plan.grade+.38){free=false;break}
      }
      if(!free)break
      g.setback=Math.max(.417,v-end-.212)
    }
    const p=approachPose(g,relief)
    const gps=[plan.frame.x,plan.frame.z].map(n=>+n.toFixed(3))
    const view=[p.x,p.z,p.y-relief.at(p.x,p.z),p.heading,p.pitch].map(n=>+n.toFixed(4))
    const entry={...tenant,id,x:b.x,z:b.z,edge:plan.edge,offset:plan.offset,gps,view}
    pending.push({entry,priority})
  }
}
pending.sort((a,b)=>a.priority-b.priority)
const added=new Set()
for(const {entry} of pending){
  if(added.has(entry.id))continue
  directory.push(entry);added.add(entry.id)
}
for(const [feature,p] of Object.entries(addresses))if(p.door&&!directory.find(t=>t.feature===feature))
  throw Error('Missing address '+feature)
const target=process.env.MIRAGE_WORLD||'public/world'
writeFileSync(target+'/directory.json.gz',gzipSync(JSON.stringify(directory),{level:9}))
console.log('Matched addresses',Object.fromEntries(['bank','hotel','mall','office'].map(use=>[use,directory.filter(t=>t.use===use).length])))
