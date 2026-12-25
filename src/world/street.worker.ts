import {addressPaths} from './doorways.ts'
import {Edges} from './edges.ts'
import {Courts} from './courts.ts'
import {Network} from './network.ts'
import {herbs} from './flora.ts'
import {riverMesh} from './rivers.ts'
import {Relief} from './geo.ts'
import {streets} from './streets.ts'
import {corridor} from './design/corridor.ts'
import {cluster} from './clusters.ts'
import {bounded} from './mesh.ts'
import {fixtures} from './fixtures.ts'

type Setup={raw:ArrayBuffer,edges:ArrayBuffer,courts:ArrayBuffer,banks:Uint32Array,heights:Float32Array,signals:number[][]}
let edges:Edges,courts:Courts,net:Network,terrain:Relief,signals:number[][],banks:Uint32Array
self.onmessage=async({data}:{data:number|Setup|{detail:number}|{river:true,x:number,z:number}})=>{
  if(typeof data==='number'){
    const {surface,supports,ranges}=streets(net,data,terrain)
    bounded(surface);bounded(supports)
    self.postMessage({id:data,surface,supports,ranges},{transfer:[surface.data.buffer,surface.indices.buffer,supports.data.buffer,supports.indices.buffer]})
  }else if('river' in data){
    const river=riverMesh(net,terrain,data.x,data.z)
    river.herbs=herbs(river,banks)
    self.postMessage({river},{transfer:[river.vertices.buffer,river.indices.buffer,river.regions.buffer,river.herbs.buffer]})
  }else if('detail' in data){
    await addressPaths()
    const props=bounded(cluster(fixtures(corridor(net,terrain,signals,data.detail,courts.rows(data.detail),courts.lots.get(data.detail),edges),'avenue')))
    self.postMessage({id:data.detail,props},{transfer:[props.data.buffer,props.indices.buffer,...props.lights?[props.lights.buffer]:[]]})
  }else{
    terrain=Object.assign(Object.create(Relief.prototype),{samples:data.heights})
    banks=data.banks
    edges=new Edges(data.edges)
    courts=new Courts(data.courts)
    signals=data.signals
    net=new Network(data.raw)
  }
}
