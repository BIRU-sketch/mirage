import type {Transit} from './transit.ts'
import {sheetId} from './sheetIndex.ts'
import {gpuSheet} from './gpuSheets.ts'
import {Basins} from './basins.ts'
import {Edges} from './edges.ts'
import {Courts} from './courts.ts'
import * as T from 'three'
import {Relief} from './geo.ts'
import {grade} from './gardens.ts'
import {Almanac} from './ephemeris.ts'
import {KinfLine} from './kinf.ts'
import {pitches} from './trades.ts'

import {binary} from './binary.ts'
export {binary}

export async function texture(url:string,repeat=true,aniso=1,sheet?:string){
  if(sheet){
    try{
      const t=await gpuSheet(sheet,repeat,aniso)
      t.userData.source=url
      return t
    }
    catch(e){console.warn('Using source image for '+url,String(e))}
  }
  // Decode before first draw. The atlas can reuse the satellite bitmap.
  let t:T.Texture
  if(typeof createImageBitmap==='function'){
    const response=await fetch(url)
    if(!response.ok)throw new Error('Could not load '+url)
    const bitmap=await createImageBitmap(await response.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'})
    t=new T.Texture(bitmap)
    t.needsUpdate=true
  }else t=await new T.TextureLoader().loadAsync(url)
  t.flipY=false
  if(repeat) t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=aniso
  t.name=url
  return t
}

export function artSource(compressed:boolean){
  return (url:string,repeat=true,aniso=1)=>texture(url,repeat,aniso,compressed?sheetId(url):undefined)
}

// Data alpha carries optical coverage or an elevation percentile. Keep
// those bytes independent of RGB on every platform, including desktop.
async function fieldTexture(url:string,n:number,repeat=false){
  const bytes=new Uint8Array(await binary(url))
  if(bytes.length!==4*n*n)throw Error('Unexpected surface grid size at '+url)
  const grid=new T.DataTexture(bytes,n,n,T.RGBAFormat)
  if(repeat)grid.wrapS=grid.wrapT=T.RepeatWrapping
  grid.magFilter=T.LinearFilter
  grid.minFilter=T.LinearMipmapLinearFilter
  grid.generateMipmaps=true
  grid.needsUpdate=true
  grid.name=url
  return grid
}

async function occupancy(maximum:number){
  const [shape,sky]=await Promise.all([binary('/world/mass.bin.gz'),binary('/world/openness.bin.gz')])
  let bytes=new Uint8Array(shape)
  let size=6144
  while(size>maximum){
    const next=new Uint8Array(size*size/4)
    for(let y=0;y<size;y+=2)for(let x=0;x<size;x+=2){
      const pos=y*size+x
      next[y*size/4+x/2]=Math.max(bytes[pos],bytes[pos+1],bytes[pos+size],bytes[pos+size+1])
    }
    bytes=next;size/=2
  }
  const field=new T.DataTexture(bytes,size,size,T.RedFormat)
  // The occupancy lookup always uses level zero. Subsequent levels
  // encode hemispherical occlusion at progressively greater heights.
  const levels=[{width:size,height:size,data:bytes}]
  let offset=0
  for(let level=1,n=3072;level<=4;level++,n>>=1){
    let data=new Uint8Array(sky,offset,n*n)
    offset+=n*n
    let dim=n
    while(dim>size>>level){
      const m=dim>>1
      const small=new Uint8Array(m*m)
      for(let z=0;z<m;z++)for(let x=0;x<m;x++){
        const i=z*dim*2+x*2
        small[z*m+x]=(data[i]+data[i+1]+data[i+dim]+data[i+dim+1]+2)>>2
      }
      dim=m
      data=small
    }
    levels.push({width:dim,height:dim,data})
  }
  for(let n=size>>5;n;n>>=1)levels.push({width:n,height:n,data:new Uint8Array(n*n)})
  field.mipmaps=levels
  field.generateMipmaps=false
  field.magFilter=T.LinearFilter
  field.minFilter=T.LinearMipmapLinearFilter
  field.needsUpdate=true
  return field
}
export async function loadWorld(maximum=8192,compressed=false){
  const texture=artSource(compressed)
  const [data,ortho,fields,soil,grass,paving,cover,foliage,transit,mass,rooms,calendar,market,banks,meadow,courts,basins,edges]=await Promise.all([
    binary('/world/relief.bin.gz'),
    texture('/world/ortho.jpg',false,2),
    texture('/art/fields.png'),
    texture('/art/dirt_aerial_02.jpg',true,2),texture('/art/grass_path_2.jpg',true,2),texture('/art/joinery.webp',true,4),fieldTexture('/world/cover.bin.gz',2048),
    fieldTexture('/world/foliage.bin.gz',1024,true),
    fetch('/world/transit.json').then(response=>response.json() as Promise<Transit>),occupancy(maximum),
    texture('/art/window-bays.webp',false),
    binary('/world/addis-2057.bin.gz').then(data=>new Almanac(data)),
    binary('/world/merkato.bin.gz').then(pitches),
    binary('/world/banks.bin.gz').then(bytes=>new Uint32Array(bytes)),
    texture('/art/meadow.webp',false,2),
    binary('/world/courts.bin.gz').then(bytes=>new Courts(bytes)),
    binary('/world/basins.bin.gz').then(bytes=>new Basins(bytes)),
    binary('/world/edges.bin.gz').then(bytes=>new Edges(bytes)),
  ])
  const terrain=new Relief(data)
  grade(terrain)
  const elevation=new T.DataTexture(terrain.samples,1537,1537,T.RedFormat,T.FloatType)
  elevation.needsUpdate=true
  return {terrain,ortho,fields,elevation,soil,grass,paving,cover,foliage,transit,mass,rooms,calendar,market,banks,meadow,courts,basins,edges,kinf:new KinfLine(terrain)}
}
export type Assets=Awaited<ReturnType<typeof loadWorld>>
