import * as T from 'three'
import {artSource} from '../world/assets.ts'
import {publicSites,type Venue} from '../world/venues.ts'

/** One copy per sheet. Several floors or even neighbouring buildings
 * share the same imagery without duplicate decodes and GPU uploads. */
export class HallArt{
  private read:ReturnType<typeof artSource>
  constructor(compressed=false){this.read=artSource(compressed)}
  private pending=new Map<string,Promise<T.Texture|null>>()
  load(site:Venue){
    for(const path of [site.artwork,site.projection]){
      if(!path||this.pending.has(path))continue
      this.pending.set(path,this.read(path,false,4).catch(err=>{
        console.warn('Could not load gallery panel',err)
        this.pending.delete(path)
        return null
      }))
    }
  }
  ready(key:string){
    const site=publicSites.find(s=>s.key===key)!
    return Promise.all([this.pending.get(site.artwork??''),this.pending.get(site.projection??'')])
  }
  sweep(keep:Set<string>){
    for(const [key,task] of this.pending){
      if(publicSites.some(s=>keep.has(s.key)&&(s.artwork===key||s.projection===key)))continue
      this.pending.delete(key)
      void task.then(t=>{
        if(!t)return
        t.dispose()
        if(typeof ImageBitmap!=='undefined'&&t.image instanceof ImageBitmap)t.image.close()
      })
    }
  }
}
export function displayArt(finish:T.ShaderMaterial,site:Venue,tex?:T.Texture|null){
  const u=finish.uniforms
  if(site.key==='planetarium'){
    u.uHall.value=2
    u.uRoomSource.value.set([site.frame.x,site.base+4.17,site.frame.z,-11])
  }
  u.uHallArt={value:tex??u.uHallArt?.value??u.uGrass.value}
  const a=u.uWindow={value:new T.Vector4(0,0,0,1)}
  const b=u.uFrontage={value:new T.Vector4(0,0,1,0)}
  if(site.key==='giorgis'&&tex){
    a.value.set(site.frame.x,site.base,site.frame.z,15.503)
    // Negative reach marks the eight-sided array of arched panes.
    b.value.set(3.943,1.867,2.017,-10.24)
  }
  if(site.window&&tex){
    const {frame:f,window:v}=site
    const [x,z]=f.at(v.x,v.z)
    a.value.set(x,site.base+v.y,z,v.h)
    b.value.set(f.c,f.s,v.w,v.cast)
  }
}
