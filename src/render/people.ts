import type {Venues} from './venues.ts'
import {handLuggage} from '../world/design/handLuggage.ts'
import {sightAcrossFloor} from '../world/roomSight.ts'
import {indoorVisitors} from '../world/visitors.ts'
import {landingOf,publicSites} from '../world/venues.ts'
import {walkAisle,aisle,type Aisle} from '../world/aisles.ts'
import {sportsLap,sportsGrounds,gardenRoutes} from '../world/sportPark.ts'
import {buna,berbere} from '../world/design/buna.ts'
import {gatheringUse,seat} from '../world/atHome.ts'
import {seatUse,type Bench} from '../world/courts.ts'
import {silhouettes,portrait,shopperType,wardrobe,garment,figure} from '../world/outfits.ts'
import {umbrella,panels,carries} from '../world/design/umbrella.ts'
import {eyeFit,headShape} from '../world/design/portraits.ts'
import {Ride} from '../world/ride.ts'
import {stepRate,runningRate,printStrength} from '../world/stride.ts'
import {atRank,rankCars,rankX,rankZ,waiting} from '../world/taxi.ts'
import {landmarkGarden,courtWalks} from '../world/churchill.ts'
import {type Transit,platformSlope,railHeight} from '../world/transit.ts'
import {gardenGround,reservedGarden} from '../world/gardens.ts'
import {esplanade} from '../world/promenade.ts'
import {reservedArena,trainingGroups,runnerAt,stadium} from '../world/arena.ts'
import {arenaWalks,stadiumGrounds} from '../world/arenasite.ts'
import {parkPaths} from '../world/design/friendship.ts'
import {abrehot,libraryCourt,libraryWalks,libraryLevel,readingSeats} from '../world/library.ts'
import {africaFloor,hallWalks,reservedHall} from '../world/africaHall.ts'
import {unionGround} from '../world/unionCampus.ts'
import {scienceGrounds,scienceWalks} from '../world/sciencePark.ts'
import {clearPalace,palaceWalks,publicVisit,gardenRise} from '../world/jubilee.ts'
import {adwaFloor,reservedAdwa,victoryWalks,museumWalks} from '../world/arada.ts'
import {anwarPaths,sanctuary} from '../world/merkato.ts'
import {marketHours,marketZone,type Pitch} from '../world/trades.ts'
import {Market} from './market.ts'
import * as T from 'three'
import type {Relief} from '../world/geo.ts'
import {clamp,wrap} from '../world/geo.ts'
import {Network,positionAlong,Way,type Route,keyAt,deck} from '../world/network.ts'
import {sidewalk,walkInset,walkSpread} from '../world/streets.ts'
import {random,routeFromPoints,distanceToEdge} from '../world/movement.ts'
import {resident,seated,athlete} from '../world/design/people.ts'
import {supplier,provisionBag} from '../world/design/supply.ts'
import {porter} from '../world/design/porter.ts'
import type {Artwork} from '../world/art.ts'
import {isEntrance} from '../world/doorways.ts'
import {stall,farStall,bench,shelter,restingPlace} from '../world/design/markets.ts'
import {Fabric,iron} from '../world/design/fabric.ts'
import {contacts,movingMaterial,MovingBatch,MovingView} from './moving.ts'
import type {City} from './blocks.ts'
import type {Climate} from './climate.ts'

const garments=[0xebe0d3,0x272b2f,0x714c70,0xbd5044,0x6c8e9b,0xa39375,0x324066,0x354634,0xe3ae4e,0x414d5e,0x466d64,0xa27965,0x82aec2,0x404454,0xeae9db]
const shades=[0xf4bd3e,0xb34027,0x126797,0x228176,0xe8e1bc,0xb95041,0x396690,0x297248]
const pick=(a:number[],n:number)=>a[Math.floor(random(n)*a.length)]
const palette=(id:number,type:number,beside=false):[number,number,number]=>[
  type===2?0xe8e4d9:pick(garments,id+71),
  type<2||type>=4?pick([0x19253e,0x283c46,0x626860,0x5a4d43,0x343137],id+42):pick(shades,id+19),portrait(id,type,beside),
]
type Site={model:number,x:number,y:number,z:number,dx:number,dz:number,id:number}
type Walk={route:Route,id:number,side:number,spacing:number,velocity:number,counts:number,apron:boolean}
const paths=[
  [[-1,-3431],[78,-3396],[168,-3361],[240,-3364],[276,-3383]],
  [[38,-3415],[251,-3391]],[[77,-3390],[223,-3349]],[[73,-3409],[204,-3387],[233,-3356]],
  [[240,-3379],[132,-3361],[38,-3393]],[[178,-3339],[137,-3409]],[[30,-3411],[206,-3376]],
  [[-793,-3287],[-724,-3278],[-705,-3273]], [[-749,-3271],[-742,-3310]],
  ...parkPaths,
  ...arenaWalks,
  ...victoryWalks,
  ...museumWalks,
  ...anwarPaths,
  ...courtWalks,
  ...gardenRoutes,
]

export class People{
  venues?:Venues
  marketLanes=new Set<Route>()
  readonly group=new T.Group()
  residents=0
  stalls=0
  private view=new MovingView()
  private walk:MovingBatch[]=[]
  private props:MovingBatch[]=[]
  private seat:MovingBatch
  private reader:MovingBatch
  private guest:MovingBatch
  private seatedMid:MovingBatch[]
  private sittingBack:MovingBatch
  seatedInGardens=0
  atHome=0
  private yards:MovingBatch[]
  private runners:MovingBatch[]
  private carts:MovingBatch[]
  private stock:MovingBatch[]
  private purchases:MovingBatch[]
  private luggage:MovingBatch
  private parasols:MovingBatch[]
  umbrellas=0
  private shadows:MovingBatch
  private last=new T.Vector3(-1e5,0,0)
  private roster:Walk[]=[]
  private aisles:Aisle[]=[]
  private turns=new WeakMap<Route,Aisle>()
  private places:Site[]=[]
  private visiting=[...palaceWalks,...hallWalks,...libraryWalks,...scienceWalks].map(p=>routeFromPoints(p,Way.Path))
  private plaza=paths.map(p=>routeFromPoints(p,Way.Path))
  private quay=esplanade.map(p=>routeFromPoints(p,Way.Path))
  private stamp=0
  private next=0
  private seenVersion=-1
  private amount=0
  private distance=0
  // A short strip outside the frustum casts shadows into the view.
  // Only silhouettes reaching the image need fingers and facial relief.
  private portraitMargin=1.29
  private close=5**2
  private paving:Ride
  private hallLamps={value:new Float32Array(32)}
  private noLamps=this.hallLamps.value
  private prints=new Float32Array(4)
  private near=17**2
  private mid=47**2
  static create(terrain:Relief,net:Network,city:City,climate:Climate,common:T.ShaderMaterial,transit:Transit,art:Artwork,sites:Pitch[],benches:Map<number,Bench[]>){
    const {faces,neighbors,cloth,groom,tailors}=art
    const market=Market.create(terrain,common,art,sites)
    return new People(terrain,net,city,climate,common,transit,faces,neighbors,cloth,groom,tailors,market,benches)
  }
  private constructor(
    private terrain:Relief,private net:Network,private city:City,private climate:Climate,common:T.ShaderMaterial,private transit:Transit,
    faces:T.Texture,neighbors:T.Texture,cloth:T.Texture,groom:T.Texture,tailors:T.Texture,private market:Market,private benches:Map<number,Bench[]>,
  ){
    this.paving=new Ride(net,terrain)
    this.view.sight=city.sight
    this.group.name='Public life'
    this.group.add(market.group)
    const animate=movingMaterial(common,true),material=movingMaterial(common)
    animate.uniforms={...animate.uniforms,uFaces:{value:faces},uNeighbors:{value:neighbors},uCloth:{value:cloth},uTailors:{value:tailors},uGroom:{value:groom},
      uRegistration:{value:eyeFit},uHead:{value:headShape},uVisitorLamps:this.hallLamps}
    // Keep silhouettes contiguous within each distance tier.
    for(const [tier,limit] of [48,172,310,84].entries())for(let type=0;type<silhouettes;type++){
      const b=new MovingBatch('Walker '+tier+'/'+type,resident(type,tier),animate,limit)
      b.mesh.userData.movingShadow=tier!==2
      this.walk.push(b)
    }
    this.yards=[buna(true),buna(false),berbere(true),berbere(false)].map((shape,i)=>{
      const b=new MovingBatch(i<2?'Buna':'Drying peppers',shape,material,i%2===0?6:42)
      b.mesh.userData.movingShadow=i===0
      this.group.add(b.mesh)
      return b
    })
    this.luggage=new MovingBatch('Wheeled hand luggage',handLuggage(),animate,81)
    this.luggage.mesh.userData.movingShadow=true
    this.group.add(this.luggage.mesh)
    this.seat=new MovingBatch('Seated residents',seated(),animate,36)
    this.guest=new MovingBatch('Seated guests',seated(true,false,3),animate,36)
    this.reader=new MovingBatch('Reader',seated(true,true),animate,18)
    this.reader.mesh.userData.movingShadow=true
    this.seatedMid=[0,3].map(p=>new MovingBatch('Seated audience',seated(false,false,p,true),animate,137))
    this.group.add(...this.seatedMid.map(b=>b.mesh))
    this.sittingBack=new MovingBatch('Benches',seated(false),animate,142)
    this.group.add(this.reader.mesh,this.sittingBack.mesh,this.guest.mesh)
    this.runners=[0,1,2].map(lod=>new MovingBatch('Runners',athlete(lod),animate,42))
    this.group.add(...this.runners.map(b=>b.mesh))
    this.parasols=[0,1,2].map(lod=>new MovingBatch('Rain umbrellas',umbrella(lod),animate,[72,234,536][lod]))
    this.group.add(...this.parasols.map(b=>b.mesh))
    this.stock=[0,3,1].map((tier,i)=>new MovingBatch('Walker · fabric delivery',supplier(tier),animate,[8,23,84][i]))
    this.purchases=[true,false].map(fine=>new MovingBatch('Shopping bags',provisionBag(fine),animate,fine?24:87))
    this.carts=[0,1].map(lod=>new MovingBatch('Handcarts',porter(lod),animate,lod===0?13:45))
    for(const shape of [stall(0),stall(1),stall(2),stall(3),stall(4),bench(),shelter(),restingPlace(),farStall(0),farStall(1),farStall(2),farStall(3),farStall(4)]){
      this.props.push(new MovingBatch('Street furniture',shape,material,60))
    }
    for(const b of [...this.runners.slice(0,2),...this.carts,...this.stock.slice(0,2),this.purchases[0],...this.parasols.slice(0,2),this.seat,...this.props.slice(0,8)])b.mesh.userData.movingShadow=true
    const blob=new Fabric()
    blob.quad([-1,0,-1],[-1,0,1],[1,0,1],[1,0,-1],iron)
    this.shadows=new MovingBatch('Foot contact',blob,contacts(common),982)
    this.group.add(this.seat.mesh,this.shadows.mesh,...[...this.walk,...this.props,...this.carts,...this.purchases,...this.stock].map(a=>a.mesh))
  }
  private occupied(x:number,z:number,r:number){
    if(this.city.insideYard(x,z,r+.32))return true
    const data=this.city.footprints(keyAt(x,z))
    if(!data)return false
    for(let i=0;i<data.length;i+=12){
      if(data[i+9]<0)continue
      const dx=x-data[i],dz=z-data[i+2],c=data[i+6],s=data[i+7]
      if(Math.abs(dx*c+dz*s)<data[i+4]*.5+r&&Math.abs(dz*c-dx*s)<data[i+5]*.5+r)return true
    }
    return false
  }
  private addWalk(route:Route,id:number,side:number,gap:number,apron=false){
    const count=Math.floor(route.length/gap+random(id+20))
    if(count<1)return
    this.roster.push({route,id,side,spacing:route.length/count,velocity:(random(id+274)*.62+.95)*(random(id)>.43?1:-1),counts:count,apron})
  }
  private setup(pos:T.Vector3,dist:number,pop:number){
    this.aisles.length=this.roster.length=this.places.length=0
    this.last.copy(pos);this.amount=pop;this.distance=dist;this.seenVersion=this.city.version
    const bounds=(dist+64)**2
    this.net.nearby(pos.x,pos.z,dist+97,(r,index)=>{
      if(r.kind>Way.Arterial||r.length<9||r.flags&1)return
      let near=false
      for(let i=0;i<r.points.length-3;i+=3){
        if(distanceToEdge(pos.x,pos.z,r.points,i)<bounds){near=true;break}
      }
      if(!near)return
      if(this.marketLanes.has(r)){
        let loop=this.turns.get(r)
        if(!loop){loop=aisle(r,index,this.net);this.turns.set(r,loop)}
        this.aisles.push(loop)
      }
      const mid=positionAlong(r,r.length*.5)
      const market=mid.x>-3060&&mid.x<-1840&&mid.z>-5920&&mid.z<-4770
      const busy=mid.x>-3600&&mid.x<4050&&mid.z>-6700&&mid.z<-700
      const major=r.kind>=3
      const pass=r.kind===Way.Path
      if(!busy&&!major&&random(index+3)>.17)return
      const gap=market?major?5.6:pass?6:6.85:busy?major?19:pass?29:76:major?56:140
      const margin=sidewalk(r)
      for(const side of [-1,1]){
        if(pass&&side===-1)continue
        const seed=index*7531+side*1891
        const off=pass?0:side*(r.width*.5+walkInset(margin))
        this.addWalk(r,seed,off,gap/pop)
        if(pass||!market&&!major)continue
        const spacing=market?9:busy?48:105
        for(let n=0;mAt(n)<r.length-5;n++){
          const id=seed+n*917
          if(random(id+163)>pop*(market?.86:.71))continue
          const d=mAt(n)
          const offset=side*(r.width*.5+margin+1.244)
          let at=positionAlong(r,d,offset)
          // Slide the cart and its customers together along the same pavement.
          if(isEntrance(at.x,at.z,1.75)){
            for(const delta of [6.91,-6.91,11.36,-11.36]){
              if(d+delta<3||d+delta>r.length-3||Math.abs(delta)*2>=spacing)continue
              const next=positionAlong(r,d+delta,offset)
              if(!isEntrance(next.x,next.z,1.75)){at=next;break}
            }
            if(isEntrance(at.x,at.z,1.75))continue
          }
          if((at.x-pos.x)**2+(at.z-pos.z)**2>bounds)continue
          if(marketZone(at.x,at.z))continue
          if(unionGround(at.x,at.z)||libraryCourt(at.x,at.z)||scienceGrounds(at.x,at.z)||clearPalace(at.x,at.z)||reservedHall(at.x,at.z)||sportsGrounds(at.x,at.z)||stadiumGrounds(at.x,at.z)||reservedArena(at.x,at.z)||landmarkGarden(at.x,at.z)||reservedAdwa(at.x,at.z)||sanctuary(at.x,at.z)||this.occupied(at.x,at.z,1.5))continue
          if(this.net.space.distance(at.x,at.z,r)<1.8)continue
          const x=at.x,z=at.z
          const dx=-at.dx*side,dz=-at.dz*side
          const type=market?Math.floor(random(id)*5):random(id+9)>.58?random(id)>.44?5:6:Math.floor(random(id)*5)
          this.install(type,x,z,dx,dz,id)
        }
        function mAt(i:number){return (i+.45+random(seed+i)*.22)*spacing}
      }
    })
    for(const [i,stop] of this.transit.stops.entries()){
      if((stop.x-pos.x)**2+(stop.z-pos.z)**2>bounds)continue
      const slope=platformSlope(stop,this.terrain),a=stop.a
      const h=this.terrain.at(stop.x,stop.z)+railHeight+.56
      for(const side of [-1,1]){
        const c=Math.cos(a),s=Math.sin(a)
        for(let k=0;k<28;k++){
          const id=i*3461+side*331+k*930
          if(random(id+77)>.83*pop)continue
          const u=46*(random(id)-.5),v=side*(stop.width*.5+2.74+.935*random(id+4))
          const angle=a-side*Math.PI*.5+(random(id+64)-.5)*1.3
          this.places.push({x:stop.x+c*u-s*v,y:h+u*slope+.006,z:stop.z+s*u+c*v,
            dx:Math.cos(angle),dz:Math.sin(angle),id,model:10+Math.floor(silhouettes*random(id+412))})
        }
      }
    }
    if(Math.hypot(-161-pos.x,-3727-pos.z)<dist+265){
      this.quay.forEach((route,i)=>this.addWalk(route,71347+i*977,0,(i<2?13.67:7.14)/pop,true))
    }
    this.visiting.forEach((route,i)=>{
      if(Math.hypot(route.points[0]-pos.x,route.points[1]-pos.z)<dist+244)this.addWalk(route,498736+i*517,0,(i===0?27:22)/pop,true)
    })
    this.plaza.forEach((route,i)=>{
      if(Math.hypot(route.points[0]-pos.x,route.points[1]-pos.z)<dist+325)this.addWalk(route,231765+i*1029,0,(i>=7?8:13)/pop,true)
    })
    for(const [x,z,angle,kind] of [
      [-876,-4034,-.08,2],[-872,-4030,.04,5],[-860,-4026,.088,5],[-859,-4020,.24,5],
      [-862,-4006,-.04,1],[-869,-4005,-.06,4],[-834,-4009,-.09,0],[-828,-4010,-.05,3],
      [-832,-4041,.03,5],[-851,-4016,-.1,5],[-757,-3429,.13,5],[-742,-3415,1.3,5],
    ]){
      if((x-pos.x)**2+(z-pos.z)**2<bounds)this.install(kind,x,z,Math.cos(angle),Math.sin(angle),Math.abs(4027*x+z),.093)
    }
    for(const [x,z,angle,kind] of [
      [76,-3398,.31,2],[82,-3396,.24,0],[89,-3395,.22,1],[96,-3394,.24,5],
      [238,-3371,-.24,4],[231,-3369,-.33,2],[224,-3366,-.22,5],
      [-728,-3283,.12,2],[-736,-3284,.12,5],[-760,-3284,.12,0],[-771,-3287,.12,7],
      [-765,-3285,.12,2],[-748,-3286,.12,6],
    ]){
      if((x-pos.x)**2+(z-pos.z)**2<bounds)this.install(kind,x,z,Math.cos(angle),Math.sin(angle),Math.abs(4019*x+z),x>0?.289:.054)
    }
  }
  private install(type:number,x:number,z:number,dx:number,dz:number,id:number,lift=.077){
    const add=(model:number,u:number,v:number,direction:number,extra:number)=>{
      const a=x+u*dx-v*dz,b=z+u*dz+v*dx
      const ca=Math.cos(direction),sa=Math.sin(direction)
      this.places.push({model,x:a,y:this.terrain.at(a,b)+lift,z:b,dx:dx*ca-dz*sa,dz:dx*sa+dz*ca,id:id+extra})
    }
    add(type,0,0,0,0)
    if(type<5){
      add(10+(id%2===0?3:0),.14,-1.03,1.5,4)
      if(random(id+471)>.18)add(10+Math.floor(random(id+35)*silhouettes),-.58,1.21,-1.14,46)
      if(random(id+912)>.52)add(10+Math.floor(random(id+91)*silhouettes),.57,1.36,-1.7,67)
      if(type===2&&id%2===0)add(9,1.53,.86,-2.05,102)
    }else if(type===7){
      add(5,0,0,0,122)
      add(9,.18,0,1.31,93)
      add(14,.91,1.25,-1.92,61)
    }else{
      add(9,-.35,0,1.48,90)
      if(random(id)>.5)add(9,.45,0,1.75,65)
      if(type===6)add(11,.95,.47,1.42,221)
    }
  }
  private contact(ds:number,x:number,y:number,z:number,dx:number,dz:number,scale:number,phase:number,motion:number,grade=0,bank=0){
    if(ds>135**2)return
    const near=ds<this.near
    this.shadows.put(x,y+.018,z,dx,dz,grade,1,.41*scale,.271*scale,near?6.38:0,bank)
    if(!near)return
    printStrength(this.prints,phase,motion)
    for(let i=0;i<4;i+=2){
      const opacity=this.prints[i+1]
      if(opacity<.032)continue
      const a=this.prints[i]*scale,b=(i===0?.093:-.093)*scale
      this.shadows.put(x+a*dx-b*dz,y+.016+a*grade+b*bank,z+a*dz+b*dx,dx,dz,grade,1,.188*scale,.096*scale,6+opacity,bank)
    }
  }
  private person(type:number,id:number,pos:T.Vector3,x:number,y:number,z:number,dx:number,dz:number,phase:number,motion:number,grade=0,bank=0,shopping=false,indoors=false,passenger=false){
    if(!this.view.visible(x,y+.9,z,5.5)||!indoors&&this.city.sight.hidden(x,y-.32,z,2.03,2.84))return
    const ds=(x-pos.x)**2+(z-pos.z)**2+(y-pos.y)**2
    const direct=ds<this.near&&this.view.visible(x,y+.926,z,this.portraitMargin)
    const delivery=shopping&&motion===1&&random(id+983)<.278
    if(delivery)type=1
    const guest=type<0&&type!==-2&&random(id+53821)<.472&&indoors
    const sit=direct&&(!indoors||ds<this.close*1.53||type===-2)?
      type===-2?this.reader:guest?this.guest:this.seat:
      indoors&&ds<this.near*3.088?this.seatedMid[+guest]:this.sittingBack
    const batch=delivery?this.stock[direct?ds<this.close?0:1:2]:type<0?sit:
      this.walk[type+silhouettes*(direct?ds<this.close?0:3:ds<this.mid?1:2)]
    const scale=type<0?.995+random(id+33)*.021:.899+random(id+33)*.192
    const outfit=type===-2||guest?3:type===-3?1:type<0?0:type
    const beside=shopping&&motion!==1&&(id&1)===1
    const [shirt,second,tone]=palette(id,outfit,beside)
    if(motion>=.5)phase/=scale
    const flow=this.view.motion.at(id,x,y+.927*scale,z)
    const cover=!indoors&&!delivery&&motion>=1&&type>=0&&carries(id,this.climate.uniforms.uRain.value)&&!(libraryCourt(x,z)&&abrehot.v(x,z)<32)
    const variant=wardrobe(id,outfit,beside),model=figure(id,tone,variant,cover)
    const carrying=passenger&&type>=0&&motion>=.5&&random(id+38)<.677
    batch.put(x,y,z,dx,dz,grade,scale,garment(variant,id,type,shirt),second,model,phase,motion,carrying?5:indoors?4:bank,flow)
    if(carrying)this.luggage.put(x,y,z,dx,dz,grade,scale,pick([0x243451,0x4e564d,0x762f26,0x282529,0xd09a61],id+38),second,model,phase,motion,5,flow)
    if(shopping&&!delivery&&type!==3&&ds<this.mid&&random(id+2841)<.36){
      const cloth=pick([8,9,10,11,13,14,15,29,30],id+351)
      const bag=this.purchases[direct&&ds<8**2?0:1]
      bag.put(x,y,z,dx,dz,grade,scale,shirt,cloth,model,phase,motion,bank,flow)
    }
    if(cover){
      const cloth=panels(id)
      const lod=direct?0:ds<this.mid?1:2
      this.parasols[lod].put(x,y,z,dx,dz,grade,scale,cloth[0],cloth[1],model,phase,motion,bank,flow)
      this.umbrellas++
    }
    if(type<0)this.shadows.put(x,y+.038,z,dx,dz,0,1,.47,.28)
    else this.contact(ds,x,y,z,dx,dz,scale,phase,motion,grade,bank)
    this.residents++
  }
  private courtyards(pos:T.Vector3,time:number,pop:number){
    const hour=this.climate.hour,rain=this.climate.uniforms.uRain.value
    for(const page of this.city.gatherings.values())for(const f of page){
      const {x,y,z,c,s,key}=f
      const ds=(x-pos.x)**2+(z-pos.z)**2+(y-pos.y)**2
      if(ds>83**2||!this.view.visible(x,y+.89,z,3.5))continue
      const activity=gatheringUse(key,hour,rain,pop)
      if(!activity||this.city.sight.hidden(x,y-.31,z,2.07,3.1))continue
      const fine=ds<24**2
      const batch=this.yards[(activity-1)*2+(fine?0:1)]
      batch.put(x,y,z,c,s,0,1,pick(shades,key+21))
      this.shadows.put(x,y+.013,z,c,s,0,1,1.03,.71)
      if(activity!==1)continue
      for(const step of [-1,1]){
        const dx=c*step,dz=s*step
        const id=1700000000+key*2+(step===1?1:0)
        const old=this.residents
        this.person(-1,id,pos,x+seat*dx,y,z+seat*dz,-dx,-dz,time+random(id)*12,.032)
        this.atHome+=this.residents-old
      }
    }
  }
  private gardens(pos:T.Vector3,night:number,time:number,pop:number){
    const rain=this.climate.uniforms.uRain.value
    if(Math.abs(pos.x-abrehot.x)<94&&Math.abs(pos.z-abrehot.z)<94&&publicVisit(this.climate.hour)){
      for(const {x,y,z,dx,dz,id} of readingSeats){
        if(random(id*1451+this.climate.day)>.32*pop||(x-pos.x)**2+(z-pos.z)**2+(y-pos.y)**2>51**2)continue
        if(!this.view.visible(x,y+.89,z,1.87))continue
        this.person(random(id+114)>.23?-2:-1,1326178900+id,pos,x,y,z,dx,dz,time+id%13,.024)
      }
    }
    for(const tile of this.benches.values())for(const {x,z,dx,dz,id} of tile){
      if((x-pos.x)**2+(z-pos.z)**2>118**2)continue
      const count=seatUse(id,this.climate.hour,night,rain,pop)
      if(!count)continue
      const y=this.terrain.at(x,z)+.081
      const ds=(x-pos.x)**2+(z-pos.z)**2+(y-pos.y)**2
      if(ds>118**2||!this.view.visible(x,y+.77,z,3.7))continue
      for(let i=0;i<count;i++){
        const left=i===0?-1:1
        const angle=count===2?-.278*left:(random(id+181)-.5)*.41
        const c=Math.cos(angle),s=Math.sin(angle)
        const lateral=count===2?.482*left:.587*(random(id+29)-.5)
        const model=count===1&&random(id+27)<.564?-2:-1
        const before=this.residents
        this.person(model,1342177280+id+i*13,pos,x-dz*lateral,y,z+dx*lateral,dx*c-dz*s,dz*c+dx*s,time+id%17,.024)
        this.seatedInGardens+=this.residents-before
      }
    }
  }
  private taxiStand(pos:T.Vector3,time:number,pop:number){
    if((pos.x-rankX)**2+(pos.z-rankZ)**2>168**2)return
    const hour=this.climate.hour
    for(const {id,x,z} of rankCars){
      if(!waiting(id,hour,pop)||id%5===0)continue
      const u=x-.72,v=z-1.42
      this.person(id%2?0:1,id,pos,u,this.terrain.at(u,v)+.278,v,.647,.762,time+.5*id,.048)
      if(random(id+94)>.56&&hour<20.5){
        this.person(2+id%3,id+509,pos,u+.83,this.terrain.at(u+.83,v)+.278,v,-.981,-.194,time+id,.116)
      }
    }
    if(hour<5.44||hour>22.41)return
    const base=this.terrain.at(-482.4,-3568.88)+.474
    for(const [i,x] of [-486.036,-484.915,-480.92,-478.63].entries()){
      if(random(i+196)>pop*(hour>19?.5:1))continue
      const a=(i%2?1:-1)*.165
      this.person(-1,1851+i*123,pos,x,base,-3569.212,a,.986,time+i*1.1,.025)
    }
  }
  private marketPeople=this.person.bind(this)
  private training(pos:T.Vector3,time:number,pop:number){
    const park=(pos.x-1611)**2+(pos.z+3720)**2<482**2
    if(!park&&(pos.x-stadium.x)**2+(pos.z-stadium.z)**2>398**2)return
    const h=this.climate.hour
    if(h<5.63||h>(park?21.7:20.3))return
    const runners=(h<9.75||h>16.3?1:.28)*pop
    for(const [lane,pace,count,start] of trainingGroups){
      const spacing=lane===6?14.46:lane===5?10.48:lane===1?38:5.24
      for(let i=0;i<count;i++){
        const id=59343+lane*3521+i*37
        if(random(id)>runners)continue
        const metres=pace*time+start-i*spacing-(i>=4?150:0)
        let x,y,z,dx,dz,slope=0,bank=0
        if(park){
          const p=sportsLap(metres+lane*127,(lane%3-1)*1.314)
          x=p.x;z=p.z;dx=p.dx;dz=p.dz
          const ground=this.terrain.at(x,z)
          y=ground+.261
          slope=this.terrain.at(x+dx,z+dz)-ground
          bank=this.terrain.at(x-dz,z+dx)-ground
        }else ({x,y,z,dx,dz}=runnerAt(lane,metres))
        const d=(pos.x-x)**2+(pos.z-z)**2+(pos.y-y)**2
        if(d>284**2||!this.view.visible(x,y+.9,z,4.2)||this.city.sight.hidden(x,y-.19,z,1.62,2.7))continue
        const active=d<this.near&&this.view.visible(x,y+.919,z,this.portraitMargin)
        const b=this.runners[active?0:d<this.mid?1:2]
        const scale=.934+.151*random(id+7)
        const phase=time*pace*runningRate/scale+id%11
        const team=pick([0x0b8863,0xd3492a,0xe9bc31,0x237a9d,0xe6e3dd,0x277455],id+1)
        b.put(x,y,z,dx,dz,slope,scale,team,0x203145,pick([0,1,3,4,5,6,7,9,10,12,13,14,16,17],id+2)+.21+.28*random(id+3),phase,2,bank,this.view.motion.at(id,x,y+.91*scale,z))
        this.contact(d,x,y,z,dx,dz,scale,phase,2,slope,bank)
        this.residents++
      }
    }
  }
  private fillLanes(pos:T.Vector3,time:number,pop:number){
    if(!marketHours(this.climate.hour))return
    const r2=this.mid*4.3
    for(const loop of this.aisles){
      const {route,key:id}=loop
      walkAisle(loop,time,pop,(n,distance,offset,side,travel,attention,angle)=>{
        const at=positionAlong(route,distance,offset)
        const {x,z}=at
        const d2=(pos.x-x)**2+(pos.z-z)**2
        if(d2>r2||this.net.space.distance(x,z,route,3)<1.31)return
        const phase=travel*stepRate+n%11
        const type=shopperType(n)
        const p=d2<31**2?this.paving.trace(route,distance,offset,side,.66):undefined
        const u=p?.dx??side*at.dx,v=p?.dz??side*at.dz
        const c=angle?Math.cos(angle):1,s=angle?Math.sin(angle):0
        const grade=p?.grade??0,bank=p?.bank??0
        this.person(type,n,pos,p?.x??x,p?p.y-.009:this.terrain.at(x,z)+.139,p?.z??z,u*c+v*s,v*c-u*s,
          phase,attention,grade*c-bank*s,bank*c+grade*s,true)
      })
      for(let lane=0;lane<2;lane++){
        const side=lane?1:-1,seed=id*513+lane*7361
        const count=Math.floor(route.length*pop/57+random(seed+33))
        if(!count)continue
        const gap=route.length/count
        const speed=.946+random(seed+112)*.236
        const phase=side*time*speed+route.length*random(seed+151)
        const step=wrap(phase,gap),index=Math.floor(phase/gap)
        for(let j=0;j<count;j++){
          const n=seed+wrap(j-index,count)*353
          const distance=wrap(step+j*gap+(random(n+766)-.5)*gap*.595,route.length)
          if(distance<loop.start+1.84||distance>loop.end-1.84)continue
          const at=positionAlong(route,distance,side*.59+(random(n)-.5)*.079)
          const {x,z}=at
          const d2=(pos.x-x)**2+(pos.z-z)**2
          if(d2>r2||this.net.space.distance(x,z,route,3)<1.31)continue
          const dx=side*at.dx,dz=side*at.dz,y=this.terrain.at(x,z)+.139
          if(!this.view.visible(x,y+1,z,3.6)||this.city.sight.hidden(x,y-.5,z,4.22,3.51))continue
          const [ink,second,tone]=palette(n,1)
          const grade=this.terrain.at(x+dx,z+dz)-this.terrain.at(x,z)
          const close=d2<this.near&&this.view.visible(x+dx*.734,y+.894,z+dz*.734,1.76)
          const clock=time*speed*stepRate+n%11
          this.carts[close?0:1].put(x,y,z,dx,dz,grade,1,ink,second,figure(n,tone,wardrobe(n,1),false),clock,1,0,this.view.motion.at(n,x,y+.78,z))
          this.shadows.put(x+dx*.85,y+.048+grade*.85,z+dz*.85,dx,dz,grade,1,1.43,.56)
          this.residents++
        }
      }
    }
  }
  update(pos:T.Vector3,alt:number,dt:number,detail:number,pop:number,camera:T.Camera){
    this.view.update(camera)
    if(alt>268||pop===0){this.group.visible=false;this.atHome=this.seatedInGardens=this.umbrellas=this.residents=this.stalls=0;return}
    this.group.visible=true
    this.stamp-=dt;this.next-=dt
    const time=this.climate.elapsed
    const night=this.climate.uniforms.uNight.value
    const r=Math.round(206*detail+24)
    if(this.last.distanceToSquared(pos)>34**2||this.distance!==r||this.amount!==pop||this.seenVersion!==this.city.version&&this.next<0){
      this.setup(pos,r,pop);this.next=.83
      this.stamp=0
    }
    if(this.stamp>0)return
    this.stamp=alt>84&&!this.venues?.current ? .075:0
    const lens=clamp(camera.projectionMatrix.elements[5]*.57,.82,2.08)
    this.close=((2.64+3.17*detail)*lens)**2
    this.near=((7+10*detail)*lens)**2
    this.mid=((26+22*detail)*lens)**2
    this.atHome=this.seatedInGardens=this.umbrellas=this.residents=this.stalls=0
    this.hallLamps.value=this.noLamps
    if(this.venues)for(const site of publicSites){
      if(Math.abs(pos.x-site.frame.x)>site.radius+59||Math.abs(pos.z-site.frame.z)>site.radius+59)continue
      const floor=landingOf(site,pos.y)
      const room=this.venues.active.get(site.key+'@'+(site.hall?0:floor))
      if(room&&(this.venues.current===site||!this.venues.current))this.hallLamps.value=(room.mesh.material as T.ShaderMaterial).uniforms.uRoomSource.value
      const from=site.hall||site.atrium?0:floor,to=site.hall?0:site.atrium?site.levels.length-1:floor
      for(let i=from;i<=to;i++){
        const hall=this.venues.active.get(site.key+'@'+i)
        if(!hall?.mesh.visible)continue
        const gate=hall.faces?.gate
        const through=this.venues.current===site?sightAcrossFloor(site,i,pos):undefined
        indoorVisitors(site,i,time,this.climate.hour,pop,(type,id,x,y,z,dx,dz,phase,motion)=>{
          if(gate&&!gate.passes(x,y+.907,z,.682,1.032,.682)||through&&!through(x,y+.907,z,.619,1.016))return
          this.person(type,id,pos,x,y,z,dx,dz,phase,motion,0,0,false,true,site.key==='terminal-2')
        })
      }
    }
    const premises=this.city.residences
    if(premises&&!this.venues?.current)for(const room of premises.active.values()){
      if(!room.visitors||premises.current&&premises.current!==room||Math.abs(pos.y-room.plan.base)>6)continue
      room.visitors(time,this.climate.hour,pop,(type,id,x,y,z,dx,dz,phase,motion)=>{
        this.person(type,id,pos,x,y,z,dx,dz,phase,motion,0,0,false,true)
      })
    }
    this.training(pos,time,pop)
    this.taxiStand(pos,time,pop)
    if(alt<84)this.courtyards(pos,time,pop)
    if(alt<126)this.gardens(pos,night,time,pop)
    this.fillLanes(pos,time,pop)
    this.stalls=this.market.update(this.view,pos,detail,pop,time,this.climate.hour,this.marketPeople,this.shadows)
    const range=r*r
    for(const {route,id,side,spacing,velocity,counts,apron} of this.roster){
      if(!apron&&this.marketLanes.has(route)&&marketHours(this.climate.hour))continue
      const spread=walkSpread(sidewalk(route))
      const visitor=apron&&this.visiting.includes(route)
      if(visitor&&!publicVisit(this.climate.hour))continue
      const quay=apron&&this.quay.includes(route)
      const phase=random(id+13)*route.length+velocity*time
      const start=wrap(phase,spacing)
      for(let j=0;j<counts;j++){
        const seed=id+wrap(j-Math.floor(phase/spacing),counts)*157
        if(random(seed+34)>1-night*.72)continue
        const d=start+j*spacing
        const rank=apron&&atRank(route.points[0],route.points[1])
        const offset=side+(random(seed)-.5)*(rank?.71:visitor?.752:quay?1.33:apron?2.3:spread)
        const a=positionAlong(route,d,offset)
        const dist2=(pos.x-a.x)**2+(pos.z-a.z)**2
        if(dist2>range)continue
        const k=Math.sign(velocity)
        const contact=!apron&&dist2<32**2&&Math.abs(offset)<route.width*.5+sidewalk(route)?this.paving.trace(route,d,offset,k,.671):undefined
        if(contact){a.x=contact.x;a.z=contact.z}
        if(!apron&&!this.net.space.pedestrian(a,route))continue
        const garden=reservedGarden(a.x,a.z)
        if(!apron&&(garden||unionGround(a.x,a.z)||libraryCourt(a.x,a.z)||scienceGrounds(a.x,a.z)||clearPalace(a.x,a.z)||reservedHall(a.x,a.z)||sportsGrounds(a.x,a.z)||stadiumGrounds(a.x,a.z)||reservedArena(a.x,a.z)||landmarkGarden(a.x,a.z)||reservedAdwa(a.x,a.z)||sanctuary(a.x,a.z)))continue
        const ground=this.terrain.at(a.x,a.z)
        const memorial=apron?adwaFloor(a.x,a.z):-Infinity
        const visitFloor=visitor?Math.max(africaFloor(a.x,a.z),libraryLevel(a.x,a.z,ground)):-Infinity
        const y=visitFloor>ground?visitFloor+.009:visitor?ground+(scienceGrounds(a.x,a.z)?.178:gardenRise(a.x,a.z)):rank?ground+.395:quay?ground+.159:memorial>ground?memorial+.018:apron&&reservedAdwa(a.x,a.z)?ground+.149:apron&&sanctuary(a.x,a.z)?ground+.187:garden?Math.max(ground,gardenGround(a.x,a.z))+.018:
          ground+(apron?(sportsGrounds(a.x,a.z)?.187:a.x> -600&&a.x< -185&&a.z> -3820&&a.z< -3533?.21:a.x>0?.305:landmarkGarden(a.x,a.z)?.154:.037):.087+route.kind*.022+deck(route,d))
        const type=Math.floor(random(seed+412)*silhouettes)
        const clock=Math.abs(velocity)*stepRate*time+seed%11
        if(contact&&contact.x===a.x&&contact.z===a.z)
          this.person(type,seed,pos,a.x,contact.y-.009,a.z,contact.dx,contact.dz,clock,1,contact.grade,contact.bank)
        else this.person(type,seed,pos,a.x,y,a.z,k*a.dx,k*a.dz,clock,1)
      }
    }
    for(const a of this.places){
      const {x,y,z,dx,dz,id,model}=a
      const d2=(pos.x-x)**2+(pos.z-z)**2
      if(d2>range)continue
      if(model>=9){
        if(d2<135**2)this.person(model-10,id,pos,x,y,z,dx,dz,time+id%13,.073)
      }else{
        if(!this.view.visible(x,y+1,z,7)||this.city.sight.hidden(x,y-.51,z,5.41,4.8))continue
        if(model<5)this.stalls++
        this.props[model<5&&d2+alt*alt>62**2?model+8:model].put(x,y,z,dx,dz,0,1,pick(shades,id),pick(shades,id+93),pick(shades,id+104),0,1,0,1)
        this.shadows.put(x,y+.051,z,dx,dz,0,1,model===5?1.54:2.5,model===5?.58:1.36)
      }
    }
    this.luggage.commit()
    for(const b of this.seatedMid)b.commit()
    this.seat.commit();this.reader.commit();this.guest.commit();this.sittingBack.commit();this.shadows.commit()
    for(const m of this.yards)m.commit()
    for(const m of this.carts)m.commit()
    for(const m of this.stock)m.commit()
    for(const m of this.purchases)m.commit()
    for(const m of this.parasols)m.commit()
    for(const m of this.runners)m.commit()
    for(const m of this.walk)m.commit()
    for(const m of this.props)m.commit()
  }
}
