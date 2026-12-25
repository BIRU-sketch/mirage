/** Original source paths, explicit top-level dimensions and no
 * dependency on a network decoder in a native desktop session. */
export const imageSheets:Record<string,[number,number]>={
  '/world/ortho.jpg':[4096,4096],
  '/art/residence.webp':[2048,2048],
  '/art/thresholds.webp':[2048,1024],
  '/art/aggregate.webp':[1024,1024],
  '/art/cabins.webp':[1536,1024],
  '/art/procession.webp':[1280,1280],
  '/art/giorgis.webp':[1280,1280],
  '/art/apartments.webp':[1280,1280],
  '/art/voices.webp':[1280,1280],
  '/art/centenary.webp':[1280,1280],
  '/art/cortex.webp':[1280,1280],
  '/art/experiments.webp':[1280,1280],
  '/art/groom.webp':[1280,1280],
  '/art/homes.webp':[1280,1280],
  '/art/interiors.webp':[1280,2560],
  '/art/joinery.webp':[1024,1024],
  '/art/meadow.webp':[1536,1024],
  '/art/merchandise.webp':[1280,1280],
  '/art/neighbors.webp':[1280,1280],
  '/art/offices.webp':[1280,1280],
  '/art/orbits.webp':[2048,4096],
  '/art/residents.webp':[1280,1280],
  '/art/riverplants.webp':[1280,1280],
  '/art/roofs.webp':[1280,1280],
  '/art/setts.webp':[1024,1024],
  '/art/shops.webp':[1280,1280],
  '/art/sprays.webp':[1280,1280],
  '/art/tailors.webp':[1280,2560],
  '/art/wardrobe.webp':[1280,1280],
  '/art/wheels.webp':[1536,1024],
  '/art/window-bays.webp':[1280,1280],
  '/art/woodcuts.webp':[1024,2048],
  '/art/asphalt_01.jpg':[1024,1024],
  '/art/dirt_aerial_02.jpg':[1024,1024],
  '/art/grass_path_2.jpg':[1024,1024],
  '/art/river_small_rocks.jpg':[1024,1024],
  '/art/rock_wall_06.jpg':[1024,1024],
}
export function sheetId(path:string){
  return imageSheets[path]?path.slice(path.lastIndexOf('/')+1,path.lastIndexOf('.')):undefined
}
export const sheetSize:Record<string,[number,number]>={letters:[4096,4096]}
for(const path of Object.keys(imageSheets))sheetSize[sheetId(path)!]=imageSheets[path]
