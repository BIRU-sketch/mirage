import {artSource} from './assets.ts'
import type {Texture} from 'three'

/** Artwork is independent of the district simulation. Start the image
 * decoders while the height field is inflating, then submit every bitmap
 * before linking the largest material programs on the GPU process. */
export async function loadArtwork(compressed=false){
  const texture=artSource(compressed)
  const source={
    apartments:texture('/art/apartments.webp',false,4),
    interiors:texture('/art/interiors.webp',false,4),
    thresholds:texture('/art/thresholds.webp',false,2),
    homes:texture('/art/homes.webp',true,4),
    low:texture('/art/residence.webp',true,4),
    shops:texture('/art/shops.webp',true,4),
    offices:texture('/art/offices.webp',true,4),
    roofs:texture('/art/roofs.webp',true,2),
    tree:texture('/art/woodcuts.webp',false),
    leafVectors:texture('/art/leaf-vectors.webp',false),
    sprays:texture('/art/sprays.webp',false),
    bark:texture('/art/cortex.webp',false),
    asphalt:texture('/art/asphalt_01.jpg',true,4),
    setts:texture('/art/setts.webp',true,4),
    aggregate:texture('/art/aggregate.webp',true,4),
    wall:texture('/art/rock_wall_06.jpg',true,4),
    gravel:texture('/art/river_small_rocks.jpg',true,4),
    plants:texture('/art/riverplants.webp',false),
    faces:texture('/art/residents.webp',false,2),
    neighbors:texture('/art/neighbors.webp',false,2),
    cloth:texture('/art/wardrobe.webp',false,2),
    tailors:texture('/art/tailors.webp',false,2),
    groom:texture('/art/groom.webp',false,2),
    goods:texture('/art/merchandise.webp',false,2),
    rims:texture('/art/wheels.webp',false,4),
    cabin:texture('/art/cabins.webp',false,4),
  }
  const art={} as Record<keyof typeof source,Texture>
  await Promise.all((Object.keys(source) as (keyof typeof source)[]).map(async k=>{
    art[k]=await source[k]
  }))
  return art
}
export type Artwork=Awaited<ReturnType<typeof loadArtwork>>
