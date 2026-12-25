import type {Venue} from './venues.ts'
import {abrehot,bookFloor,readingPitch,libraryHeight} from './library.ts'
import {rectangle} from './mesh.ts'

/** Abrehot is permanently in the city mesh, including its reading
 * floors. Its address shares the drone controls without a second mesh. */
export const libraryDoor:Venue={
  key:'Abrehot',title:'Abrehot Library',site:'Abrehot',frame:abrehot,base:bookFloor,
  perimeter:rectangle(0,-1.948,59.42,51.31,0),
  ceiling:libraryHeight,radius:41,levels:[0,readingPitch,2*readingPitch,3*readingPitch],
  entries:[{x:0,z:23.707,w:4.427,h:4.478,d:.851}]
}

/** Street and terrace doors only. A shared door between halls can be
 * used in the building without attracting a pilot from the street. */
export const publicDoors:Record<string,number[]>={
  'national-museum':[0],beherawi:[0,1],legehar:[0,1,2,3],
  'terminal-2':[1,0,2,3,4,5],assembly:[0,1],secretariat:[0],
  palace:[0,1,2],planetarium:[0],science:[0,3,1,2],
  'au-lobby':[1,0,2,7],'summit-wing':[1],'au-archives':[0,1],
  giorgis:[0,1,2],arada:[0,1,2,3],'pan-african':[3,2,4],
  negari:[0,1,2],municipal:[1,0,2,3],mazegaja:[2],
  'civic-library':[2],'civic-studio':[2],Abrehot:[0],
}
const aliases:Record<string,string[]>={
  'terminal-2':['Bole International Airport','Bole'],
  headquarters:['Commercial Bank of Ethiopia','CBE'],
  'au-lobby':['African Union','AU Commission Tower','Nelson Mandela Hall'],
  'summit-wing':['AU Press Centre'],'au-archives':['AU Archives'],
  assembly:['Africa Hall'],secretariat:['UNECA'],
  beherawi:['National Theatre'],palace:['Palace Museum'],
  giorgis:['St George'],science:['Science Museum'],'national-museum':['National Museum'],
  municipal:['City Hall'],negari:['Adwa Victory Memorial','Adwa'],
  Abrehot:['Abrehot'],weavers:['The Weavers'],
}
export function arrivalMatch(key:string,title:string,name:string){
  if(title===name||name.startsWith(title+' ·'))return true
  return aliases[key]?.some(label=>name===label||name.startsWith(label+' ·'))??false
}
