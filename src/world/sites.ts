import {publicSites} from './venues.ts'
import {cutEntrances,framework} from './design/access.ts'
import {abrehot,bookFloor,libraryHeight} from './library.ts'
import {library} from './design/library.ts'
import type {Compass} from './facing.ts'
import {embankment,birdHide} from './design/waterside.ts'
import {eca,officeY} from './commission.ts'
import {hall,level as hallLevel} from './africaHall.ts'
import {africaHall,secretariat} from './design/africaHall.ts'
import {hallSteps} from './design/hallSteps.ts'
import {court,plinth} from './jubilee.ts'
import {palace} from './design/jubilee.ts'
import {imperialGarden} from './design/imperialGarden.ts'
import {sportPark} from './design/sportsGrounds.ts'
import {nationalTheatre,rehearsal,theatreCourt,stationCourt} from './design/theatre.ts'
import {theatreLion,stationLion} from './design/lions.ts'
import {railPlatform} from './design/rollingStock.ts'
import {platform} from './design/platform.ts'
import {skyport} from './design/kinf.ts'
import {services} from './kinf.ts'
import {friendship} from './design/friendship.ts'
import {nationalMuseum} from './design/museum.ts'
import {museumGrounds} from './design/grounds.ts'
import {menelik} from './design/monument.ts'
import {adwa} from './design/adwa.ts'
import {anwar} from './design/anwar.ts'
import {raguel} from './design/raguel.ts'
import {hallSite,cityHall,hallGardens} from './design/cityHall.ts'
import {bole,terminal} from './design/aviation.ts'
import type {Transit} from './transit.ts'
import type {Relief} from './geo.ts'
import {radians} from './geo.ts'
import {Fabric,type Draft} from './design/fabric.ts'
import {fixtures} from './fixtures.ts'
import {cbe} from './design/banks.ts'
import {financialStreet} from './design/financialStreet.ts'
import {financialTowers} from './financialPlan.ts'
import {towers} from './verticalPlan.ts'
import {verticalStreet} from './design/verticalStreet.ts'
import {courtOrigin} from './arenasite.ts'
import {approach,practice} from './design/recreation.ts'
import {stadium} from './arena.ts'
import {stadiumBowl} from './design/arena.ts'
import {scienceGarden} from './design/scienceGarden.ts'
import {science,domeTheatre} from './design/scienceCampus.ts'
import {disc,ringY,orrery,domeY} from './sciencePark.ts'
import {auTower,auPortico,auDome,auWing} from './design/union.ts'
import {oldCommission} from './design/archives.ts'
import {forecourt} from './design/unionGarden.ts'
import {congress,headquarters,legacy,congressY,archivesY} from './unionCampus.ts'
import {square} from './design/civic.ts'
import {giorgisCourt} from './design/giorgisCourt.ts'
import {giorgis,giorgisY} from './sanctuaries.ts'
import {station,trinity,saintGeorge,medhane} from './design/heritage.ts'
import sites from '../../scripts/world/sites.json' with {type:'json'}
import {bounded,type GeometryPacket} from './mesh.ts'

export type SiteLayer={
  name:string,packet:GeometryPacket,hull?:Float32Array,planting?:Float32Array,compass?:Compass,x:number,y:number,z:number,
  tier:number,height:number,range:number,
}

export class CitySites{
  readonly layers:SiteLayer[]=[]
  readonly terrain:Relief
  constructor(terrain:Relief,transit:Transit){
    this.terrain=terrain
    transit.stops.forEach((s,index)=>{
      this.add(s.name+' Station',s.x,terrain.at(s.x,s.z),s.z,s.a/radians,platform(s,index,terrain),14,1,2050)
    })
    this.build('CBE',18,cbe)
    for(const s of financialTowers){
      const {frame:f,tower:{datum}}=s
      this.add(s.site,f.x,datum,f.z,f.angle,financialStreet(s,terrain),s.ceiling+s.base-datum)
    }
    this.add('Stadium',stadium.x,stadium.y,stadium.z,stadium.a/radians,stadiumBowl,41)
    this.site('Stadium gardens',-396,141,-3686,approach(terrain),8)
    this.add('Practice courts',courtOrigin.x,courtOrigin.y,courtOrigin.z,courtOrigin.a/radians,practice,11,1,3000)
    this.add('Science',disc.x,ringY,disc.z,disc.angle,science,17.592)
    this.site('Science gardens',244,192,-4603,scienceGarden(terrain),18)
    this.add('Planetarium',orrery.x,domeY,orrery.z,orrery.angle,domeTheatre,26)
    this.add('AU',headquarters.x,congressY,headquarters.z,headquarters.angle,auTower,113.2)
    this.add('AU hall',congress.x,congressY,congress.z,congress.angle,auDome,32)
    this.add('AU Lobby',congress.x,congressY,congress.z,congress.angle,auPortico,7)
    this.add('AU Wing',congress.x,congressY,congress.z,congress.angle,auWing,22)
    this.add('AU Plaza',congress.x,congressY,congress.z,congress.angle,forecourt(terrain),14)
    this.add('AU old',legacy.x,archivesY,legacy.z,legacy.angle,oldCommission,27)
    this.build('La Gare',7,station)
    this.add('La Gare · Platform',-746,157.889,-3258,7,railPlatform,9,1,2100)
    this.add('Lion of Judah · La Gare',-754.5,155.932,-3414.96,187,stationLion,10,1,3200)
    this.add('Ethiopian National Theatre',-860.97,152.63,-3988.09,-5.19,nationalTheatre,29)
    this.site('Rehearsal spaces',-879,153.27,-3940,rehearsal,8)
    this.site('Theatre forecourt',-860,152,-4024,theatreCourt(terrain),12)
    this.site('Railway forecourt',-754,155.9,-3420,stationCourt(terrain),11)
    this.add('Lion of Judah · Theatre',-839.04,151.86,-4026.35,-6,theatreLion,10,1,3200)
    this.add('Bole International',bole.x,bole.y,bole.z,bole.angle,terminal(terrain),33)
    this.add('Abrehot Library',abrehot.x,bookFloor,abrehot.z,abrehot.angle,library(terrain),libraryHeight)
    this.build('Selassie',0,trinity)
    this.site('Giorgis court',giorgis.x,giorgisY,giorgis.z,giorgisCourt(terrain),8)
    this.add('Giorgis',giorgis.x,giorgisY,giorgis.z,giorgis.angle,saintGeorge,28)
    this.build('Medhane Alem',-60,medhane)
    this.add('National Museum',204.16,263.95,-6417.03,-95.29,nationalMuseum,18)
    this.site('Museum compound',204,264,-6453,museumGrounds(terrain),18)
    this.add('Menelik II',-834,269.928,-6176,-137,menelik,14,1,3900)
    this.add('City Hall',...hallSite,cityHall,45)
    this.site('Civic gardens',-996,258,-5990,hallGardens(terrain),12)
    this.site('Adwa Victory Memorial',-842,258,-5969,adwa(terrain),49)
    this.site('Grand Anwar Mosque',-2100,245,-5841,anwar(terrain),35)
    this.site('St Raguel Church',-2209,252,-5775,raguel(terrain),34)
    this.site('Addis Sport Park',1611,154,-3720,sportPark(terrain),23)
    this.add('Africa Hall',hall.x,hallLevel,hall.z,hall.angle,africaHall,21)
    this.add('Africa Hall gardens',hall.x,hallLevel,hall.z,hall.angle,hallSteps(terrain),13)
    this.add('UNECA Secretariat',eca.x,officeY,eca.z,eca.angle,secretariat,39)
    this.add('National Palace',court[0],plinth,court[1],court[2],palace(terrain),21)
    this.site('Jubilee gardens',135,162,-4019,imperialGarden(terrain),16)
    this.site('Friendship Square',-73,184,-4929,friendship(terrain),74)
    this.site('Meskel Square',132,141,-3340,square(terrain),38)
    for(const v of towers){
      const {frame:f,tower:{datum}}=v
      const row=sites.find(s=>s[0]===v.site)!
      this.add(v.site,f.x,datum,f.z,f.angle,verticalStreet(v,terrain),Number(row[4]))
    }
    for(const v of publicSites)this.add(v.title+' · interior',v.frame.x,v.base,v.frame.z,v.frame.angle,(_m,_d,c)=>framework(c,v),v.ceiling,1,1500)
    for(const s of services)this.add('Kinf · '+s.name,s.x,terrain.at(s.x,s.z)+s.h,s.z,s.angle/radians,skyport(s.index),13,1,4900)
    this.site('Gefersa · crest',-12968,386,-9247,embankment(terrain,0),9)
    this.site('Dire · crest',19054,353,-18625,embankment(terrain,1),7)
    this.add('Gefersa · bird hide',-13673,403.65,-11320,0,birdHide,7,1,3600)
  }
  private build(name:string,degrees:number,draw:Draft,scale=1){
    const site=sites.find(row=>row[0]===name)
    if(!site)throw new Error('Missing building position for '+name)
    const [,x,z,,height]=site as [string,number,number,number,number]
    this.add(name,x,this.terrain.at(x,z),z,degrees,draw,height,scale)
  }
  private site(name:string,x:number,y:number,z:number,draw:Draft,height:number){
    this.add(name,x,y,z,0,(...layers)=>{
      draw(...layers)
      for(const layer of layers)layer.place(-x,-y,-z)
    },height)
  }
  add(name:string,x:number,y:number,z:number,degrees:number,draw:Draft,height:number,scale=1,limit=21100){
    const forms:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
    draw(...forms)
    const ranges=[Math.min(limit,6000+height*68),Math.min(3350,1260+height*5.4),440+height*.6]
    for(let i=0;i<3;i++){
      if(!forms[i].indices.length)continue
      forms[i].place(x,y,z,degrees*radians,scale)
      cutEntrances(name,forms[i])
      const packet=bounded(fixtures(forms[i].packet(),name==='Addis Sport Park'?'sports':'site'))
      this.layers.push({name,packet,planting:forms[i].planting(),x,y,z,tier:i,height,range:ranges[i]})
    }
  }
}
