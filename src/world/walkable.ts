import {skyInterior} from './design/skyInterior.ts'
import {bankInterior} from './design/bankInterior.ts'
import type {Tower} from './towerPlan.ts'
import {giorgisInterior} from './design/giorgis.ts'
import {aradaOffices} from './design/aradaOffices.ts'
import {panRoom} from './design/panAfrican.ts'
import {drumHall} from './design/negarit.ts'
import {mayoralHall} from './design/municipalHall.ts'
import {municipalWing} from './design/municipalWings.ts'
import {mazegaja} from './design/cityTheatre.ts'
import {archiveInterior} from './design/memoryHouse.ts'
import {meetingRooms} from './design/summitWing.ts'
import {auOffice} from './design/unionTower.ts'
import {auGallery} from './design/unionFoyer.ts'
import {mandelaInterior} from './design/summitChamber.ts'
import {scienceGallery} from './design/scienceGallery.ts'
import {domeHouse} from './design/spaceTheatre.ts'
import {palaceInterior} from './design/palaceInterior.ts'
import {publicSites} from './venues.ts'
import {splitGlazing} from './design/exhibition.ts'
import {Fabric} from './design/fabric.ts'
import {secretariatInterior} from './design/secretariat.ts'
import {assemblyInterior} from './design/assembly.ts'
import {terminalInterior} from './design/concourse.ts'
import {stationHall} from './design/stationHall.ts'
import {mainHouse} from './design/mainHouse.ts'
import {museumGallery} from './design/museumGallery.ts'
import {headquarters} from './design/headquarters.ts'
import {walls,mirrors} from './occluders.ts'
import {partition} from './facing.ts'
import {hullIndex} from '../flight/hull.ts'
import {bounded} from './mesh.ts'
import {illuminate} from './roomLight.ts'
import {exposureField} from './interiorLight.ts'

export type Request={key:string,index:number}
export function prepare({key,index}:Request){
  const site=publicSites.find(s=>s.key===key)!
  const m=new Fabric()
  const t=performance.now()
  if(site.tower?.project!==undefined)skyInterior(m,site as Tower,index)
  else if(site.tower)bankInterior(m,site as Tower,index)
  else if(key==='headquarters')headquarters(m,site,index)
  else if(key==='national-museum')museumGallery(m,site,index)
  else if(key==='beherawi')mainHouse(m,site)
  else if(key==='legehar')stationHall(m,site)
  else if(key==='terminal-2')terminalInterior(m,site,index)
  else if(key==='assembly')assemblyInterior(m,site)
  else if(key==='secretariat')secretariatInterior(m,site,index)
  else if(key==='palace')palaceInterior(m,site,index)
  else if(key==='science')scienceGallery(m,site,index)
  else if(key==='planetarium')domeHouse(m,site)
  else if(key==='mandela')mandelaInterior(m,site)
  else if(key==='au-lobby')auGallery(m,site)
  else if(key==='union-tower')auOffice(m,site,index)
  else if(key==='summit-wing')meetingRooms(m,site,index)
  else if(key==='au-archives')archiveInterior(m,site,index)
  else if(key==='giorgis')giorgisInterior(m,site,index)
  else if(key==='arada')aradaOffices(m,site,index)
  else if(key==='pan-african')panRoom(m,site)
  else if(key==='negari')drumHall(m,site)
  else if(key==='municipal')mayoralHall(m,site,index)
  else if(key==='mazegaja')mazegaja(m,site)
  else if(key==='civic-library'||key==='civic-studio')municipalWing(m,site,index)
  else throw new Error('Unknown hall '+key)
  const y=site.base+site.levels[index]
  m.shelter()
  m.place(site.frame.x,y,site.frame.z,site.frame.a)
  const opaque=splitGlazing(m)
  const packet=bounded(m.packet())
  const bounds=hullIndex(packet)
  const ornate=site.key==='palace'
  const office=(!!site.tower&&index>0)||(key==='union-tower'&&index>0&&index<19)||(key==='arada'&&index>1&&index<14)
  const field=illuminate(exposureField(packet,.166,ornate?1540000:644000,undefined,ornate?420:210),packet,office?3:1)
  const compass=opaque>=14000?partition({data:packet.data,indices:packet.indices.subarray(0,opaque)},site.radius>65?5.68:2.249):undefined
  const panels=walls(packet,opaque)
  return {key,index,packet,bounds,field,opaque,compass,panels,glass:mirrors(packet),elapsed:performance.now()-t}
}
export type Room=ReturnType<typeof prepare>
