// Tests may supply a GLSL replacement in .cache/filter<ID>.glsl.
// '0' always selects the shipping filter, 'z' the pre-vector baseline.
import {readFile} from 'node:fs/promises'

export async function variant(key){
  if(!key||key==='0')return ''
  if(key==='z')return readFile(new URL('./fixtures/legacy-filter.glsl',import.meta.url),'utf8')
  if(!/^[a-zA-Z0-9]$/.test(key))throw new Error('Bad filter key')
  return readFile(`.cache/filter${key}.glsl`,'utf8')
}
export async function sourcesFor(order){
  const sources={}
  for(const key of new Set(order))sources[key]=await variant(key)
  return sources
}
