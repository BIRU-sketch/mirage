import {existsSync} from 'node:fs'
// A street-front revision is packed and checked in a separate directory
// before replacing the live set. Relief and other layers can be shared.
export function layer(file){
  const root=process.env.MIRAGE_WORLD
  return root&&existsSync(root+'/'+file)?root+'/'+file:'public/world/'+file
}
