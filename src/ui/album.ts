import {type Location} from '../world/gazetteer.ts'
import {sceneOf,type Scene} from '../world/scenes.ts'
import {weather} from '../world/weather.ts'
import {button,icon,escape} from './icons.ts'
import {frameTime} from '../flight/frames.ts'

export function tile(p:Location){
  const f=p.frame
  if(f?.preview)return `<img class="frame-tile" src="${f.preview}" alt="">`
  const scene=sceneOf(p)
  if(!scene)return `<i>${icon(f?'photo':p.type,17)}</i>`
  return `<img class="photo-tile" width="61" height="45" loading="lazy" decoding="async" src="${scene.source}" alt="">`
}

export function lightCard(p:Location,match:boolean,preview:boolean){
  const f=p.frame
  if(f?.preview){
    const caption=frameTime(f)+' EAT · '+weather[f.preset].label+' · '+Math.round(f.lens)+'°'
    return `<div class="target-preview"><img src="${f.preview}" alt=""><span>${escape(caption)}</span></div>`
  }
  const scene=sceneOf(p)
  if(!scene)return ''
  const time=frameTime(scene)
  const label=weather[scene.preset].label
  const title=match?'Keep current time and weather':'Set the time, weather and lens on arrival'
  return `<div class="target-preview city-photo">
    <img src="${scene.source}" alt="${escape(p.name)} · ${time} EAT · ${label}">
    <div class="photo-nav">
      ${button('previous','back','Previous scene [','',16)}
      ${button('next','next','Next scene ]','',16)}
    </div>
    <div class="photo-data">
      <div>${icon(scene.hour>=18.45||scene.hour<5.83?'night':scene.preset,15)} ${time} <em>·</em> ${label}</div>
      ${preview?`<button data-act="match" aria-pressed="${match}" title="${title}" aria-label="Match preview light">${icon(match?'check':'time',13)} Match light</button>`:''}
    </div>
  </div>`
}

/** Cycle within a multi-result search. From a single search result or
 * an isolated pin, cycle through the main photo collection. */
export function adjacent(current:Scene|undefined,list:Location[],all:Scene[],step:number){
  const subset=list.map(sceneOf).filter(s=>!!s)
  const options=current&&subset.includes(current)&&subset.length>1?subset:all
  const from=current?options.indexOf(current):step>0?-1:0
  return options[(from+step+options.length)%options.length]
}
