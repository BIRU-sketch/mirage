import {preparePrograms} from './render/programs.ts'
import {nativeSheets} from './world/gpuSheets.ts'
import {loadArtwork} from './world/art.ts'
import {Rain} from './render/rain.ts'
import {SoundField} from './world/listening.ts'
import {Soundscape} from './flight/sound.ts'
import {Optics} from './render/optics.ts'
import {Clouds} from './render/clouds.ts'
import {Paving} from './render/paving.ts'
import {People} from './render/people.ts'
import {Traffic} from './render/traffic.ts'
import {Architecture,surfaceMaterial} from './render/architecture.ts'
import {FrameBudget} from './render/performance.ts'
import {loadSettings} from './flight/settings.ts'
import {Groves} from './render/groves.ts'
import {Streets} from './render/streets.ts'
import {SunShadows} from './render/shadows.ts'
import {Lighting} from './render/lighting.ts'
import {Photograph} from './render/photograph.ts'
import {StallLamps} from './world/stallLamps.ts'
import {Probe} from './render/probe.ts'
import './style.css'
import * as T from 'three'
import {loadWorld} from './world/assets.ts'
import {Climate} from './render/climate.ts'
import {LakeMirror} from './render/lakeMirror.ts'
import {Waterfowl} from './render/fowl.ts'
import {Shore} from './render/shore.ts'
import {Lakes} from './render/lakes.ts'
import {ground,skyDome,excavate} from './render/land.ts'
import {nightSky} from './render/stars.ts'
import {Daylight} from './render/daylight.ts'
import {fountains} from './render/fountains.ts'
import {FloorMirror} from './render/polish.ts'
import {Venues} from './render/venues.ts'
import {Elevators} from './render/elevators.ts'
import {readingSections} from './world/sectionMap.ts'
import {Residences} from './render/residences.ts'
import {hull} from './flight/hull.ts'
import {Drone} from './flight/drone.ts'
import {City,cityMaterials} from './render/blocks.ts'
import type {Adrian} from './vale/session.ts'
import {FlightDeck} from './ui/deck.ts'
import {Cartography} from './ui/cartography.ts'

const app=document.querySelector<HTMLElement>('#app')!
const boot=document.querySelector<HTMLElement>('#boot')!
const status=document.querySelector<HTMLElement>('#status')!

const retry=boot.querySelector('button')!
retry.onclick=()=>location.reload()
function loading(label:string,fraction:number){
  if(import.meta.env.DEV)performance.mark('boot: '+label)
  status.textContent=label
  boot.style.setProperty('--progress',String(fraction))
}
function failure(error:unknown){
  console.error(error)
  boot.classList.remove('done')
  boot.inert=false
  status.textContent=error instanceof Error?error.message:'The renderer could not initialize'
  retry.hidden=false
}
async function run(){
  loading('Loading the highlands',.09)
  const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',reversedDepthBuffer:true})
  const canvas=renderer.domElement
  canvas.id='view'
  canvas.setAttribute('aria-label','Free-flight drone over Addis Ababa')
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    renderer.setAnimationLoop(null)
    failure(new Error('Graphics device was interrupted. Reload the city to resume.'))
  })
  app.append(canvas)
  const compressed=nativeSheets(renderer)
  const world=loadWorld(renderer.capabilities.maxTextureSize,compressed)
  const images=loadArtwork(compressed)
  const settings=loadSettings()
  const budget=new FrameBudget(renderer,settings)
  const effects=budget.software?0:settings.effects
  // Query the extension limit before shader links, otherwise this first
  // synchronous getParameter may block behind the entire driver queue.
  renderer.capabilities.getMaxAnisotropy()
  const core=preparePrograms(renderer,effects)
  const assets=await world
  const prepareSites=Architecture.prepare(assets.terrain,assets.transit)
  const scene=new T.Scene()
  // Streamed geometry is in world space and moving instances use attributes.
  // Avoid walking every cell once for each shadow and colour pass.
  scene.matrixWorldAutoUpdate=false
  const climate=new Climate(assets)
  const rain=new Rain(climate)
  scene.add(rain.mesh)
  const optics=new Optics(climate)
  const shadows=new SunShadows(renderer,climate)
  const drone=new Drone(assets.terrain,canvas)
  const camera=drone.camera
  const resize=()=>{
    budget.resize(true)
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
  }
  // A high-resolution exposure may span several display refreshes. A
  // window resize must not change the projection between its samples.
  let resized=false
  window.addEventListener('resize',()=>resized=true)
  resize()
  const land=ground(climate)
  const fountainsInCity=[fountains(climate),fountains(climate,true)]
  scene.add(skyDome(climate),land,...fountainsInCity)
  const programs=[core.ready,optics.compile(renderer,camera,scene,effects)]
  loading('Assembling the districts',.34)
  const art=await images
  const [city,groves,materials,clouds,stars,daylight]=await Promise.all([
    cityMaterials(climate,art,core.materials).then(m=>new City(m,assets)),Groves.create(assets.terrain,climate,assets.banks,art,assets.courts,assets.basins,assets.edges),surfaceMaterial(climate,assets.transit,core.materials.sites,compressed),Clouds.create(climate),
    nightSky(climate),Daylight.create(climate),
  ])
  const fowl=new Waterfowl(assets.basins,climate)
  const shore=new Shore(assets,climate,art)
  const lakes=new Lakes(assets.basins,climate,art.gravel,new LakeMirror(climate,land,groves,city,shore.group,fowl.group),fowl)
  scene.add(stars,lakes.group,shore.group,fowl.group)
  city.detailMaterial=materials
  const residences=city.residences=new Residences(city,materials,art.interiors,art.apartments)
  loading('Laying roads and rail',.53)
  const streets=await Streets.create(assets,climate,city.materials.outline,materials,art,core.materials)
  const sound=new Soundscape(settings,new SoundField(
    assets.cover.image.data as Uint8Array,assets.mass.image.data as Uint8Array,streets.network,assets.market,assets.basins,
  ))
  drone.waterline=(x,z,onlyWater)=>assets.basins.floor(x,z)??streets.rivers.floor(x,z,onlyWater)
  const foundation=excavate(land,streets.rivers.mesh)
  programs.push(optics.compile(renderer,camera,foundation.preview,effects))
  scene.add(streets.rivers.mesh,streets.rivers.herbs)
  const paving=new Paving(city,streets.network,climate,renderer)
  scene.add(paving.meadow.mesh)
  const prepareAtlas=Cartography.create(assets,streets.network,city.materials.parts)
  const prepareTraffic=Traffic.create(assets.terrain,streets.network,climate,materials,assets.transit,assets.kinf,art,streets.lots)
  const preparePeople=People.create(assets.terrain,streets.network,city,climate,materials,assets.transit,art,assets.market,streets.seats)
  drone.set({x:-187,z:-3610,y:assets.terrain.at(-187,-3610)+164,heading:-72,pitch:-11})
  drone.cruise=42
  loading('Preparing the city atlas',.67)
  city.update(drone.position,0,budget.detail,camera)
  streets.update(drone.position,0,budget.detail,drone.altitude,camera)
  groves.update(drone.position,drone.altitude,0,budget.detail)
  const [chart,traffic,people]=await Promise.all([prepareAtlas,prepareTraffic,preparePeople])
  const sites=await prepareSites
  groves.landscape(sites)
  const architecture=new Architecture(materials,sites)
  residences.library=readingSections(sites)
  drone.space=city.space
  for(const layer of sites)city.space.add(hull(layer.packet,layer.hull))
  lakes.mirror.buildings=architecture.group
  const lighting=new Lighting(climate,[streets.group,city.group,architecture.group],new StallLamps(assets.market,assets.terrain))
  scene.add(lighting.glow)
  const probe=new Probe(climate,city,streets,architecture)
  if(!budget.software&&settings.reflections===2)programs.push(probe.compile(renderer))
  scene.add(clouds.overlay,city.group,streets.group,groves.group,architecture.group)
  people.marketLanes=traffic.marketLanes
  traffic.view.sight=city.sight
  chart.landmarks.add(architecture.group)
  loading('Starting the street simulation',.78)
  scene.add(traffic.group,people.group)
  programs.push(optics.compile(renderer,camera,scene,effects))
  const deck=new FlightDeck(app,chart,drone,climate,budget,settings,new Photograph(renderer,scene,climate,clouds))
  const lifts=new Elevators(city,drone,residences,materials,deck.hud.root)
  const polish=new FloorMirror()
  const venues=new Venues(city.space,residences.material,compressed)
  const outside=[land,city.group,streets.group,groves.group,traffic.group,shore.group,fowl.group,lakes.group,paving.meadow.mesh,lighting.glow,rain.mesh,streets.rivers.mesh,streets.rivers.herbs]
  const hidden:T.Object3D[]=[]
  people.venues=venues
  scene.add(venues.group)
  drone.doors.floorReady=(id,i)=>venues.hasFloor(id,i)
  let adrian:Adrian|undefined
  const switcher=deck.hud.root.querySelector<HTMLElement>('.identity-switch')!
  let changing=false
  async function character(action:'deploy'|'inspect',below=false,ray?:T.Vector3){
    if(changing||deck.screen!=='flight'||deck.inspecting||deck.exposing)return
    changing=true
    switcher.classList.add('busy')
    switcher.setAttribute('aria-busy','true')
    const notice=window.setTimeout(()=>deck.toast(action==='inspect'?'Preparing inspection…':'Preparing Adrian Vale…'),320)
    try{
      const {Adrian}=await import('./vale/session.ts')
      adrian??=new Adrian(deck,scene,streets,renderer)
      if(action==='deploy')await adrian.deploy(ray,below)
      else await adrian.inspect()
      if(deck.notice.textContent?.startsWith('Preparing '))deck.notice.hidden=true
      budget.reset()
    }catch(error){
      console.error('Adrian Vale',error)
      deck.toast('Character assets could not load. Try again.')
    }finally{
      clearTimeout(notice)
      changing=false
      switcher.classList.remove('busy')
      switcher.removeAttribute('aria-busy')
    }
  }
  deck.character=(action,below)=>void character(action,below)
  canvas.addEventListener('pointerdown',e=>{
    if(drone.pilot||!e.altKey||e.button!==0||!drone.enabled)return
    e.preventDefault()
    const ray=new T.Vector3(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,.5)
    ray.unproject(camera).sub(camera.position).normalize()
    void character('deploy',false,ray)
  },true)
  if(import.meta.env.DEV) {
    Object.assign(window,{mirage:{get adrian(){return adrian},polish,venues,lifts,residences,drone,climate,renderer,scene,city,clouds,daylight,optics,shadows,lighting,probe,streets,groves,lakes,shore,fowl,paving,architecture,budget,settings,deck,chart,traffic,people,sound}})
    // Only a development reload should restore a pose. A fresh visit always
    // opens on the calibrated aerial view.
    const saved=sessionStorage.getItem('mirage.hot')
    if(saved){
      sessionStorage.removeItem('mirage.hot')
      const {pose,cruise,hour,preset,day,rate,lens,at}=JSON.parse(saved)
      if(Date.now()-at<90000){
        drone.set(pose)
        drone.cruise=cruise
        if(Number.isFinite(lens))drone.setFov(lens)
        climate.hour=hour
        climate.preset=preset
        if(Number.isFinite(day))climate.day=day
        if(Number.isFinite(rate))climate.rate=rate
        climate.update(0,true)
      }
    }
    import.meta.hot?.on('vite:beforeFullReload',()=>{
      sessionStorage.setItem('mirage.hot',JSON.stringify({
        pose:drone.pose,cruise:drone.cruise,lens:drone.fov,hour:climate.hour,day:climate.day,rate:climate.rate,preset:climate.preset,at:Date.now(),
      }))
    })
  }
  loading('Preparing light and materials',.82)
  await Promise.all(programs)
  loading('Uploading textures',.85)
  const uploads=new Set(Object.values(art))
  for(const u of Object.values(city.materials.simple.uniforms)){
    const t=u.value
    if(t instanceof T.Texture&&!t.isRenderTargetTexture)uploads.add(t)
  }
  for(const texture of uploads)renderer.initTexture(texture)
  paving.prepare()
  loading('Calibrating the camera',.87)
  let prev=performance.now(),lastDraw=prev
  const started=prev
  let frames=0,arrived=false
  renderer.setAnimationLoop(now=>{
    const uiStep=Math.min(.08,Math.max(0,(now-prev)/1000))
    prev=now
    if(document.hidden)return
    if(deck.exposing){lastDraw=now;return}
    if(resized){resized=false;resize()}
    if(adrian?.inspecting){
      if(!budget.submissions.ready(performance.now()))return
      const dt=Math.min(.08,Math.max(0,(now-lastDraw)/1000))
      lastDraw=now
      adrian.studio.draw(dt)
      budget.submissions.note(performance.now())
      return
    }
    sound.update(uiStep,drone,climate,traffic,deck.screen)
    if(deck.screen==='map'){
      deck.atlas.tick(uiStep,now)
      if(arrived&&!deck.captureQueued){lastDraw=now;return}
    }
    if(arrived&&!budget.submissions.ready(performance.now()))return
    const dt=Math.min(.08,Math.max(0,(now-lastDraw)/1000))
    lastDraw=now
    budget.begin(now)
    residences.update(drone,dt)
    venues.update(drone,lifts,dt)
    foundation(venues.current)
    lifts.update(dt)
    drone.update(dt)
    venues.focus(camera)
    residences.focus(camera)
    streets.rivers.update(camera,land.geometry,drone.altitude)
    land.geometry.select(camera)
    climate.update(dt)
    if(!drone.pilot)climate.downwash.follow(drone.position,climate.elapsed)
    chart.service.time=climate.elapsed
    chart.service.enabled=budget.population>0
    daylight.update(renderer,camera)
    stars.visible=climate.uniforms.uNight.value>.045
    // Every nozzle fades by view-depth 1560. Avoid running the complete
    // particle trajectory shader for a distant, invisible water show.
    const view=camera.matrixWorldInverse.elements
    for(const spray of fountainsInCity){
      const p=spray.geometry.boundingSphere!
      spray.visible=-(view[2]*p.center.x+view[6]*p.center.y+view[10]*p.center.z+view[14])<1560+p.radius
    }
    shadows.enabled=budget.shadows
    groves.branchDepth=settings.preset==='ultra'
    groves.density=budget.density
    const detail=budget.detail
    climate.uniforms.uReflection.value=budget.software||detail<.74||!settings.reflections?0:budget.fastLens?.34:detail>1?1.48:.71
    city.update(drone.position,dt,detail,camera)
    city.sight.update(drone.position,drone.altitude)
    city.districts.update(camera,city.sight)
    paving.update(drone.position,drone.altitude,dt,budget.density,camera)
    streets.update(drone.position,dt,detail,drone.altitude,camera)
    groves.update(drone.position,drone.altitude,dt,detail)
    shore.update(drone.position,drone.altitude)
    lakes.update(drone.position)
    fowl.update(drone.position,budget.population,detail)
    architecture.update(camera,dt,detail)
    traffic.update(drone.position,drone.altitude,dt,detail,budget.population,camera)
    people.update(drone.position,drone.altitude,dt,detail,budget.population,camera)
    lighting.update(camera,drone.altitude,city.version+streets.version,budget.sampleHeight,budget.fastLens||detail<.82)
    shadows.update(scene,drone,city.version+groves.version+shore.version+architecture.version+streets.version,traffic.kinf.closest.range)
    rain.update(drone,detail)
    if(arrived)probe.update(renderer,drone,budget,settings)
    daylight.beams(renderer,camera,budget,shadows.revision,settings.effects,drone.altitude)
    lakes.mirror.update(renderer,camera,lakes.surfaces,assets.basins.all,budget,settings)
    clouds.update(renderer,camera,detail)
    polish.update(renderer,camera,climate,venues,settings,adrian?.reflection)
    if(venues.canHideCity(camera))for(const o of outside){
      if(o.visible){o.visible=false;hidden.push(o)}
    }
    optics.draw(renderer,scene,camera,budget,settings.effects,!!drone.pilot)
    for(const o of hidden)o.visible=true
    hidden.length=0
    // Do not count loading time against a fence created at the end of
    // that work. First-use shader compilation can last several seconds.
    if(arrived)budget.submissions.note(performance.now())
    deck.tick(now)
    if(!arrived){
      if(++frames===1)loading('Approaching Addis Ababa',.93)
      if((city.ready&&(!city.streaming||city.active>=4)&&frames>6)||now-started>7400){
        arrived=true
        loading('Ready for flight',1)
        boot.inert=true
        window.setTimeout(()=>{
          boot.classList.add('done')
          deck.hud.beginTips()
        },175)
        budget.reset(1.5)
      }
    }
  })
}
run().catch(failure)
