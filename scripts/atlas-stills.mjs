/** Generate travel-card photographs from the same playable city.
 * HMR stays off on this process only, so the public dev server can
 * continue updating. Output stays in .cache until reviewed. */
import {createServer} from 'vite'
import {scenes} from '../src/world/scenes.ts'
import {mkdir,readFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'

const exec=promisify(execFile)
const {LABEL='plates',WAIT='1035',EXTRAS=''}=process.env
const server=await createServer({cacheDir:'.cache/plate-server',server:{port:5178,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
process.env.URL=server.resolvedUrls.local[0]
process.env.W??='960'
process.env.H??='540'
const {inspect}=await import('./view.mjs')
const {views,move}=await import('./survey.mjs')
const args=process.argv.slice(2)
await mkdir('.cache/views',{recursive:true})
try{
  await inspect(async(page,shot)=>{
    await page.keyboard.press('h')
    await page.evaluate(()=>{
      const {budget,settings,climate}=window.mirage
      Object.assign(settings,{adaptive:false,resolution:100,detail:1.03,density:1,contacts:2,upscale:0,effects:1})
      budget.resize(true)
      const update=climate.update.bind(climate)
      climate.update=(_,snap=false)=>update(0,snap)
    })
    const settle=async()=>{
      await page.waitForTimeout(553)
      await page.waitForFunction(()=>{
        const {city,streets,residences,venues}=window.mirage
        return city.ready&&city.streaming===0&&streets.waiting.size===0&&!residences.loading&&!venues.loading
      },null,{timeout:45000}).catch(async error=>{
        console.log('Still pending',await page.evaluate(()=>{
          const {city,streets,residences,venues}=window.mirage
          return {ready:city.ready,tiles:city.streaming,streets:streets.waiting.size,resident:residences.progress?.id,
            building:venues.pending,wants:venues.wants.map(p=>p.key+'@'+p.index),rooms:[...venues.active.keys()]}
        }))
        throw error
      })
    }
    for(const name of EXTRAS.split(',').filter(Boolean)){
      await move(page,views[name])
      await settle()
      await shot(LABEL+'-'+name,+WAIT)
      console.log('QA',name)
    }
    // Validate proposed cards locally before exposing their buttons.
    const proposed=process.env.CANDIDATES?JSON.parse(await readFile(process.env.CANDIDATES,'utf8')):[]
    const selected=[...scenes.filter(s=>!proposed.some(p=>p.id===s.id)&&(!args.length||args.includes(s.id))),...proposed]
    const failures=[]
    for(const {day,hour,preset,lens,id,place:p} of selected){
      const t=Date.now()
      await page.evaluate(([day,hour,preset,lens,p])=>{
        const {climate,drone,chart}=window.mirage
        const [x,z,h,heading,pitch]=p.view
        const height=p.kinf===undefined?h+drone.terrain.at(x,z):chart.service.line.stops[p.kinf].y+8.2
        climate.elapsed=p.kinf===undefined?(p.name.startsWith('Dome Theatre')?21:52):chart.service.line.legs[p.kinf].start+4.82
        climate.day=day;climate.hour=hour;climate.preset=preset
        climate.update(0,true)
        drone.setFov(lens)
        drone.set({x,y:height,z,heading,pitch})
      },[day,hour,preset,lens,p])
      await settle()
      // Validate against the live collision hull after all detailed
      // floors have arrived. Do not publish a photograph that depends
      // on the solver pushing the pilot away from the chosen pose.
      const delta=await page.evaluate(p=>{
        if(p.kinf!==undefined)return 0
        const [x,z,h]=p.view
        const {drone}=window.mirage
        const at=drone.position.clone().set(x,h+drone.terrain.at(x,z),z)
        const target=at.clone()
        drone.space.move(at,target,drone.velocity.clone().set(0,0,0))
        return Math.max(at.distanceTo(target),at.distanceTo(drone.position))
      },p)
      if(delta>.067){
        const issue='Position inside geometry or below clearance for '+id+' ('+delta.toFixed(3)+' m)'
        if(!proposed.length)throw Error(issue)
        console.error(issue);failures.push(id)
      }
      if(p.visit&&p.interior){
        const live=await page.evaluate(()=>window.mirage.residences.current?.id)
        if(live!==p.visit.id){console.error('Incorrect inside',id,p.visit.id,live);failures.push(id)}
      }
      const path=LABEL+'-'+id
      await shot(path,+WAIT)
      const [error,triangles,streaming]=await page.evaluate(()=>{
        const {renderer,budget,city}=window.mirage
        return [renderer.getContext().getError(),budget.triangles,city.streaming]
      })
      if(error||!triangles)throw Error('Failed to draw '+id)
      await exec('magick',['.cache/shots/'+path+'.jpg','-resize','576x324!','-quality','87','.cache/views/'+id+'.webp'])
      console.log(id,Date.now()-t,triangles,streaming)
      // A clocked, fixed-camera check for motion on the water itself.
      // Read the lower middle of the image to exclude clouds and most
      // shoreline activity. All photographed frames use the game shader.
      if(process.env.MOTION?.split(',').includes(id)){
        const stamp=await page.evaluate(()=>window.mirage.climate.elapsed)
        const samples=[]
        for(const phase of [.28,.637]){
          await page.evaluate(now=>{
            const {climate}=window.mirage
            climate.elapsed=now
            climate.update(0,true)
          },stamp+phase)
          const next=path+'-'+Math.round(phase*1000)
          await shot(next,421)
          const images=[path,next].map(name=>'.cache/shots/'+name+'.jpg')
          const {stdout}=await exec('magick',[...images,'-gravity','South','-crop','47%x28%+0+0','+repage','-compose','difference','-composite','-colorspace','Gray','-format','%[fx:mean*255]','info:'])
          const diff=Number(stdout)
          if(!Number.isFinite(diff)||diff<.69)failures.push('low-motion-'+id)
          samples.push(diff)
        }
        console.log('Water motion',id,samples)
      }
    }
    if(failures.length)throw Error('Review '+failures.join(', '))
  })
}finally{await server.close()}
