import {clamp} from '../world/geo.ts'
import {photoSizes} from './photo.ts'

export const presets={
  economy:  {pixels:590000,  detail:.69, density:.50, shadows:1, population:.47, effects:0, reflections:0,contacts:0},
  balanced: {pixels:910000,  detail:.91, density:.89, shadows:2, population:.84, effects:1, reflections:2,contacts:1},
  high:     {pixels:1640000, detail:1.1, density:1, shadows:2, population:1, effects:1, reflections:2,contacts:1},
  ultra:    {pixels:3800000, detail:1.34, density:1,shadows:2,population:1.25, effects:2, reflections:2,contacts:2},
}
export type Preset=keyof typeof presets
export const defaults={
  preset:'balanced' as Preset,...presets.balanced,
  adaptive:true, resolution:100, target:60, performance:false,upscale:1,
  sensitivity:1, invert:false, bank:true, lens:59, damping:1, level:false,
  volume:.43, ambience:true,minimap:true,stepAssist:true,assist:true,labels:true,photo:1920,
}
export type Settings=typeof defaults
export const settingsKey='mirage.settings.v1'

export function normalize(input:Partial<Settings>){
  const s={...defaults}
  if(input?.preset&&Object.hasOwn(presets,input.preset))s.preset=input.preset
  Object.assign(s,presets[s.preset])
  s.photo=photoSizes.find(edge=>edge===input?.photo)??defaults.photo
  for(const key of ['adaptive','performance','invert','bank','ambience','minimap','stepAssist','assist','labels','level'] as const){
    if(typeof input?.[key]==='boolean')s[key]=input[key]
  }
  const ranges={
    detail:[.6,1.4],density:[.1,1],shadows:[0,2],population:[0,1.3],effects:[0,2],reflections:[0,2],contacts:[0,2],
    resolution:[40,150],target:[30,120],sensitivity:[.1,3],lens:[24,88],damping:[.25,2.5],volume:[0,1],upscale:[0,2],
  }
  for(const key of Object.keys(ranges) as (keyof typeof ranges)[]){
    const n=input?.[key],bounds=ranges[key]
    if(typeof n==='number' && Number.isFinite(n))s[key]=clamp(n,bounds[0],bounds[1])
  }
  return s
}
export function readStorage<T>(key:string,fallback:T):T{
  try{return JSON.parse(localStorage.getItem(key)??'null')??fallback}catch{return fallback}
}
export function store(key:string,value:unknown){
  try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
export function loadSettings(){return normalize(readStorage(settingsKey,{}))}

