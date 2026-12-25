import {weather,startingHour,type Weather,type Climate} from '../render/climate.ts'
import {cityDate} from '../world/calendar.ts'
import type {FrameBudget} from '../render/performance.ts'
import {defaults,presets,settingsKey,store,type Preset,type Settings} from '../flight/settings.ts'
import {photoSizes} from '../flight/photo.ts'
import {brand,button,cap,el,escape,icon,type Icon} from './icons.ts'

export type Page='world'|'graphics'|'camera'|'help'|'about'
const tabs:[Page,Icon,string][]=[
  ['world','world','World'],['graphics','screen','Graphics'],['camera','sliders','Flight'],
  ['help','keys','Controls'],['about','about','About'],
]
const group=(name:string)=>`<div class="option-label">${name}</div>`
const row=(key:string,name:string,on:boolean)=>`<button class="option" data-bool="${key}" aria-pressed="${on}"><span>${name}</span><i class="switch"></i></button>`
const range=(key:string,name:string,n:number,min:number,max:number,step:number,unit='')=>`
  <label class="slider">
    <span>${name}</span><output data-value="${key}">${n}${unit}</output>
    <input type="range" data-knob="${key}" data-unit="${unit}" aria-label="${name}" min="${min}" max="${max}" step="${step}" value="${n}">
  </label>`
function segments(key:string,value:string|number,options:[string|number,string][]){
  return `<div class="segments spread">${options.map(([v,name])=>`<button data-choice="${key}" data-value="${v}" class="${v===value?'on':''}">${name}</button>`).join('')}</div>`
}
function helpGroup(title:string,items:string[][]){
  return group(title)+items.map(([name,...keys])=>`<div class="help-row"><span>${name}</span><div>${keys.map(cap).join('')}</div></div>`).join('')
}
function controls(){
  return helpGroup('Adrian Vale',[
    ['Deploy at aim / return to drone','J'],['Deploy directly below','Shift','J'],['Choose landing point','Alt','Click'],
    ['Inspect character','O'],['Walk / strafe','W','A','S','D'],['Hold to jog','Z'],['Run, then sprint','Shift'],
    ['Jump','Space'],['Toggle crouch','C'],['Swap shoulder','Q'],['Camera distance','Wheel'],
    ['Align / walk through door','V'],
  ])+helpGroup('Inspection',[
    ['Orbit / pan','Drag','Right drag'],['Zoom','Wheel'],['Choose camera','1 – 6'],['Lighting','[',']'],
    ['Next / previous movement','M','Shift + M'],['Playback speed','L'],['Advance one frame','.'],
    ['Pause motion','Space'],['Turntable','R'],['Clean view','H'],['Save portrait','K'],['Return','Esc','O'],
  ])+helpGroup('Pilot the drone',[
    ['Move','W','A','S','D'],['Look around','Drag','↑ ↓ ← →'],['Capture mouse','Right click'],['Release mouse','Esc'],
    ['Rise','Space','E'],['Descend','Q','C'],['Boost','Shift'],['Precision flight','Z'],['Set speed','Wheel'],['Adjust lens','Alt','Wheel'],
  ])+helpGroup('Flight deck',[
    ['Atlas','M'],['World controls','T'],['Settings / back','Esc'],['Hide or restore HUD','H'],['Performance','P'],['Full screen','F'],['Save a drone view','B'],['Save a clean photo','K'],['Clear waypoint','X'],['Controls','?'],
    ['High-resolution photo','Shift','K'],
    ['Line up / fly inside','V'],['Indoor floor plan','I'],['Call lift / choose floor','R'],['Floor down / up','[',']'],['Ground / top floor','Home','End'],
  ])+helpGroup('Atlas',[
    ['Pan','Drag','↑ ↓ ← →'],['Scale','Wheel','+','−'],['Search','/'],['Select place','Enter'],['Browse photos','[',']'],['Jump to selection','G'],['Place a waypoint','Right click'],['Centre on drone','F'],
  ])+group('Gamepad')+`<p>Use the left stick to move, the right stick to look and the triggers to rise and descend. A standard dual-stick controller is supported.</p>`
}
function graphics(s:Settings,b:FrameBudget){
  return group('Quality preset')+segments('preset',s.preset,[['economy','Low'],['balanced','Balanced'],['high','High'],['ultra','Ultra']])+
    group('Rendering')+row('adaptive','Adaptive resolution',s.adaptive)+
    range('resolution',s.adaptive?'Resolution ceiling':'Resolution scale',s.resolution,40,150,5,'%')+
    (s.adaptive?segments('target',s.target,[[30,'30 FPS'],[45,'45 FPS'],[60,'60 FPS']]):'')+
    range('detail','View distance',Math.round(s.detail*100),60,140,1,'%')+
    range('density','Vegetation',Math.round(s.density*100),10,100,1,'%')+
    range('population','Street activity',Math.round(s.population*100),0,130,1,'%')+
    group('Sun shadows')+segments('shadows',s.shadows,[[0,'Off'],[1,'Distant'],[2,'Detailed']])+
    group('Reflections')+segments('reflections',s.reflections,[[0,'Sky'],[1,'Terrain'],[2,'Local']])+
    group('Lens effects')+segments('effects',s.effects,[[0,'Off'],[1,'Natural'],[2,'Cinema']])+
    (s.effects?group('Temporal upscaling')+segments('upscale',s.upscale,[[0,'Off'],[1,'Auto'],[2,'On']]):'')+
    (s.effects?group('Ambient occlusion')+segments('contacts',s.contacts,[[0,'Off'],[1,'Auto'],[2,'Detailed']]):'')+
    group('Performance')+row('performance','Frame time graph',s.performance)+
    `<p class="hardware">${escape(b.adapter)}<br>WebGL 2  ·  ${Math.round(b.ratio*100/devicePixelRatio)}% render scale</p>`+
    (b.software?'<p>Software rendering detected. A hardware-accelerated browser is recommended. Shadows are disabled.</p>':'')
}
function camera(s:Settings){
  return group('Camera')+range('lens','Field of view',Math.round(s.lens),24,88,1,'°')+
    range('sensitivity','Look sensitivity',Math.round(100*s.sensitivity),10,300,5,'%')+
    range('damping','Response',Math.round(100*s.damping),25,250,5,'%')+
    row('invert','Invert mouse Y',s.invert)+row('bank','Bank into turns',s.bank)+row('level','Keep forward flight level',s.level)+
    group('Photo size · long edge')+segments('photo',s.photo,photoSizes.map(n=>[n,n+' px']))+
    '<p>Press Shift + K in flight for a four-sample PNG. Esc cancels the exposure. K saves a quick photo.</p>'+
    row('stepAssist','Follow entrance steps',s.stepAssist)+group('Instruments')+row('minimap','Minimap',s.minimap)+row('labels','District and coordinates',s.labels)+row('assist','Show launch tips',s.assist)+
    group('Audio')+row('ambience','City ambience',s.ambience)+range('volume','Volume',Math.round(s.volume*100),0,100,1,'%')
}
function world(c:Climate){
  const weatherButtons=(Object.keys(weather) as Weather[]).map(id=>`<button class="${id===c.preset?'on':''}" data-weather="${id}">${icon(id,19)}${weather[id].label}</button>`)
  return `
    <div class="clock-display">
      <div><strong class="local-clock">${c.timeLabel}</strong><small>EAT</small></div>
      <div class="eyebrow">Addis Ababa<br>UTC +03</div>
    </div>
    ${range('clock','Local time',Math.round(c.hour*60)%1440,0,1439,1)}
    <div class="day-shortcuts">
      ${[[6.43,'Dawn'],[12.41,'Noon'],[17.56,'Golden hour'],[20.6,'Night']].map(([hour,title])=>`<button data-hour="${hour}">${title}</button>`).join('')}
    </div>
    ${group('Time flow')}
    ${segments('rate',c.rate,[[0,'Hold'],[1,'1×'],[60,'60×'],[300,'300×'],[900,'900×']])}
    ${group('Weather')}
    <div class="weather-grid">${weatherButtons.join('')}</div>
    <p class="climate-note">${({
      clear:'A clear highland sky with long views across the city.',
      broken:'Scattered cloud drifts over the plateau.',
      mist:'Fog softens the skyline and limits visibility.',
      shower:'A passing shower darkens the streets and rooftops.',
      after:'Sunlight breaks through, leaving wet roads and roofs.',
    })[c.preset]}</p>
    ${group('City calendar')}
    ${range('date','Date',c.day,1,365,1)}
    <div class="calendar-day"><span lang="am"></span><small>Ethiopian calendar</small></div>
    ${segments('day',c.day,[[33,'February'],[136,'May'],[213,'August'],[315,'November']])}
    <div class="orbits">
      <span>${icon('clear',16)} Sun <i data-orbit="sun"></i></span>
      <span>${icon('night',16)} Moon <i data-orbit="moon"></i></span>
    </div>
  `
}
const about=()=>`
  <div class="about-brand">${brand}<div>MIRAGE<small>ADDIS ABABA · 2057</small></div></div>
  <p>A fictional city flight built on present-day streets and terrain. Shapes and heights are approximate. The new towers, skyways and changes to transport imagine one possible future for Addis Ababa.</p>
  ${group('City data')}
  <p>© OpenStreetMap contributors, via OpenStreetMap France. Roads, place names, light rail and building geometry.<br><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap · ODbL 1.0</a></p>
  <p>Microsoft Global ML Building Footprints, CDLA Permissive 2.0. Google Research Open Buildings and Open Buildings Temporal, ODbL 1.0. Additional footprint tiles via Chris Holmes and Source Cooperative.</p>
  <p>Sub-city boundaries adapted from CSA and BoFED, via HDX, CC BY-IGO 3.0.</p>
  ${group('Earth observation')}
  <p>Contains modified Copernicus Sentinel data 2025. Terrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.</p>
  ${group('Art and technology')}
  <p>Original procedural architecture, transport and lighting. Selected facade and vegetation textures were generated with OpenAI. Ground materials from Poly Haven. Three.js · Lucide · Manrope · Noto Sans Ethiopic · IBM Plex Mono.</p>
  <p><a href="/NOTICE.txt" download="MIRAGE-notices.txt">Sources and changes</a> · <a href="/licenses/COMPONENTS.txt" download>Software licenses</a> · <a href="/licenses/ODbL-1.0.txt" download>Open Database License</a></p>
`

export class Panels{
  root=document.createElement('section')
  private content:HTMLElement
  page:Page='graphics'
  constructor(private s:Settings,private c:Climate,private b:FrameBudget,private close:()=>void,private change:()=>void,private fullscreen:()=>void){
    this.root.className='panels overlay'
    this.root.hidden=true
    this.root.innerHTML=`
      <aside class="settings-sheet pane">
        <header>
          <div><div class="eyebrow">${icon('drone',14)} Free flight</div><h1></h1></div>
          ${button('close','close','Back to flight (Esc)')}
        </header>
        <nav>${tabs.map(([page,i,label])=>`<button data-page="${page}" aria-label="${label}">${icon(i,18)}<span>${label}</span></button>`).join('')}</nav>
        <section class="panel-content"></section>
        <footer>
          <button class="revert" data-act="reset">${icon('reset',14)} Reset</button>
          ${button('full','full','Toggle full screen (F)')}
          <button class="primary" data-act="close">Resume flight ${cap('Esc')}</button>
        </footer>
      </aside>`
    this.content=el(this.root,'.panel-content')
    this.root.addEventListener('click',e=>this.click(e))
    this.root.addEventListener('input',e=>this.input(e))
    this.root.addEventListener('change',()=>this.save())
  }
  private save(){store(settingsKey,this.s)}
  open(page:Page){
    this.root.hidden=false
    if(this.page!==page)this.content.scrollTop=0
    this.page=page
    const tab=tabs.find(t=>t[0]===page)!
    el(this.root,'h1').textContent=tab[2]
    this.root.querySelectorAll<HTMLElement>('[data-page]').forEach(n=>n.classList.toggle('on',n.dataset.page===page))
    el(this.root,'.revert').hidden=page==='help'||page==='about'
    this.render()
  }
  private render(){
    const pos=this.content.scrollTop
    this.content.innerHTML=this.page==='world'?world(this.c):this.page==='graphics'?graphics(this.s,this.b):this.page==='camera'?camera(this.s):this.page==='help'?controls():about()
    this.content.querySelectorAll<HTMLInputElement>('input').forEach(input=>this.fill(input))
    this.content.scrollTop=pos
    this.tick()
  }
  private fill(input:HTMLInputElement){
    input.style.setProperty('--amount',((input.valueAsNumber-Number(input.min))/(Number(input.max)-Number(input.min))*100)+'%')
  }
  tick(){
    if(this.root.hidden||this.page!=='world')return
    const elTime=el(this.content,'.local-clock')
    const clock=el<HTMLInputElement>(this.content,'input')
    const output=el(this.content,'output')
    const date=el<HTMLInputElement>(this.content,'input[data-knob="date"]')
    const dateText=el(this.content,'output[data-value="date"]')
    if(dateText.dataset.day!==String(this.c.day)){
      const value=cityDate(this.c.day)
      dateText.textContent=value.date
      dateText.dataset.day=String(this.c.day)
      el(this.content,'.calendar-day span').textContent=value.local
      date.value=String(this.c.day)
      this.fill(date)
      this.content.querySelectorAll<HTMLElement>('[data-choice="day"]').forEach(b=>b.classList.toggle('on',Number(b.dataset.value)===this.c.day))
    }
    for(const body of ['sun','moon'] as const){
      const item=el(this.content,'[data-orbit="'+body+'"]')
      const orbit=body==='sun'?this.c.uniforms.uSun:this.c.uniforms.uMoon
      const altitude=Math.asin(orbit.value.y)*180/Math.PI
      const text=(altitude<0?'−':'+')+Math.abs(altitude).toFixed(1)+'°'
      if(item.textContent!==text)item.textContent=text
    }
    if(elTime.textContent!==this.c.timeLabel||output.textContent!==this.c.timeLabel){
      elTime.textContent=output.textContent=this.c.timeLabel
      clock.value=String(Math.min(1439,Math.floor(this.c.hour*60+.0001)))
      this.fill(clock)
    }
  }
  private input(e:Event){
    const control=e.target as HTMLInputElement
    const key=control.dataset.knob
    if(!key)return
    this.fill(control)
    const n=control.valueAsNumber
    if(key==='clock'){
      this.c.hour=n/60
      this.tick()
    }else if(key==='date'){
      this.c.day=n
      this.tick()
    }else{
      const value=['resolution','lens'].includes(key)?n:n/100
      Object.assign(this.s,{[key]:value})
      el(this.content,'output[data-value="'+key+'"]').textContent=n+(control.dataset.unit??'')
      this.change()
    }
  }
  private click(e:MouseEvent){
    if(e.target===this.root){this.close();return}
    const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button')
    if(!b)return
    const {page,act,choice,value,hour,weather,bool}=b.dataset
    if(page){this.open(page as Page);return}
    if(act==='close'){this.close();return}
    if(act==='full'){this.fullscreen();return}
    if(act==='reset'){
      if(this.page==='world')Object.assign(this.c,{hour:startingHour,preset:'broken',day:315,rate:0})
      else{
        const keys=this.page==='graphics'?['preset','adaptive','target','resolution','detail','shadows','reflections','contacts','population','density','effects','upscale','pixels','performance']:
          ['sensitivity','lens','bank','damping','invert','level','ambience','volume','labels','stepAssist','assist','minimap','photo']
        for(const key of keys)Object.assign(this.s,{[key]:defaults[key as keyof Settings]})
      }
    }
    if(choice==='preset'&&value&&Object.hasOwn(presets,value))Object.assign(this.s,presets[value as Preset],{preset:value})
    else if(choice==='day'||choice==='rate')Object.assign(this.c,{[choice]:Number(value)})
    else if(choice&&value!==undefined)Object.assign(this.s,{[choice]:Number(value)})
    if(bool)Object.assign(this.s,{[bool]:!this.s[bool as keyof Settings]})
    if(hour)this.c.hour=Number(hour)
    if(weather)this.c.preset=weather as Weather
    this.render()
    this.change()
    this.save()
  }
}
