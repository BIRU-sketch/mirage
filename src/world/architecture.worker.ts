import {hullIndex} from '../flight/hull.ts'
import {partition} from './facing.ts'
import {Relief} from './geo.ts'
import {CitySites} from './sites.ts'
import type {Transit} from './transit.ts'

/** Build and bound the bespoke landmarks once off the rendering thread.
 * Transfer ownership before releasing the scratch heap and worker. */
self.onmessage=({data}:{data:{samples:Float32Array,transit:Transit}})=>{
  const terrain=Object.assign(Object.create(Relief.prototype),{samples:data.samples})
  const {layers}=new CitySites(terrain,data.transit)
  const transfer=layers.flatMap(layer=>{
    const p=layer.packet
    layer.hull=hullIndex(p)
    const buffers=[p.data.buffer,p.indices.buffer,layer.hull.buffer]
    if(layer.planting)buffers.push(layer.planting.buffer)
    if(p.lights)buffers.push(p.lights.buffer)
    if(p.indices.length>=450){
      const c=layer.compass=partition(p)
      buffers.push(c.cuts.buffer,c.ids.buffer)
    }
    return buffers
  })
  self.postMessage(layers,{transfer})
  self.close()
}
