'use strict'
const {mkdir,writeFile,rm}=require('node:fs/promises')
const path=require('node:path')
const {setTimeout:pause}=require('node:timers/promises')
module.exports=(app,win,stats)=>{
  const wc=win.webContents
  wc.on('paint',()=>{})
  const errors=[]
  const userData=app.getPath('userData')
  wc.on('console-message',(_event,details)=>{
    if(details.level==='error'){errors.push(details.message);console.error(details.message)}
  })
  wc.on('did-fail-load',(_,code,desc,url)=>errors.push({code,desc,url}))
  const timer=setTimeout(()=>{console.error('Desktop smoke test timed out');app.exit(1)},121000)
  wc.once('did-finish-load',async ()=>{
    try{
      let ready=false
      for(let i=0;i<110;i++){
        await pause(420)
        ready=await wc.executeJavaScript(`!!document.querySelector('#boot.done')&&+document.querySelector('#fps')?.textContent>0`)
        if(ready)break
        if(i===24)console.log(await wc.executeJavaScript("({title:document.title,hidden:document.hidden,fps:document.querySelector('#fps')?.textContent,phase:document.querySelector('#status')?.textContent})"),stats)
      }
      if(!ready)throw new Error(await wc.executeJavaScript('document.body.innerText'))
      await pause(3350)
      const info=await wc.executeJavaScript(`(()=>{
        const canvas=document.querySelector('#view'),gl=canvas.getContext('webgl2')
        const ext=gl.getExtension('WEBGL_debug_renderer_info')
        return {url:location.href,fps:document.querySelector('#fps').textContent,
          size:[canvas.width,canvas.height],renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'default',
          sandbox:typeof require==='undefined'&&typeof process==='undefined',
          native:!!gl.getExtension('EXT_texture_compression_bptc')&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096,
          hidden:document.hidden}
      })()`)
      console.log(JSON.stringify({...info,...stats}))
      const out=path.resolve('.cache/shots')
      await mkdir(out,{recursive:true})
      const capture=await wc.capturePage()
      await writeFile(path.join(out,'desktop.jpg'),capture.toJPEG(91))
      if(!info.sandbox||stats.requests<20||!stats.blocks||capture.isEmpty())throw new Error('Unexpected launch environment')
      await wc.executeJavaScript("document.querySelector('.locator').click()")
      await pause(765)
      if(!(await wc.executeJavaScript("!!document.querySelector('input[type=search]')")))throw new Error('Atlas missing')
      if(info.native){
        // Verify the named startup textures. A fixed request count also
        // counted repeats and broke whenever a new room sheet shipped.
        const required=[
          'ortho','dirt_aerial_02','grass_path_2','joinery','window-bays','meadow','letters',
          'apartments','interiors','thresholds','homes','residence','shops','offices','roofs',
          'woodcuts','sprays','cortex','asphalt_01','setts','aggregate','rock_wall_06',
          'river_small_rocks','riverplants','residents','neighbors','wardrobe','tailors','groom',
          'merchandise','wheels','cabins',
        ]
        const missing=required.filter(name=>!stats.sheets.has(name))
        if(missing.length)throw new Error('Missing GPU sheets '+missing.join(', '))
      }
      const selected=await wc.executeJavaScript(`(async()=>{
        const search=document.querySelector('input[type=search]')
        const names=[]
        for(const text of ['Jubilee','Africa Hall']){
          search.value=text
          search.dispatchEvent(new Event('input',{bubbles:true}))
          await new Promise(resolve=>setTimeout(resolve,175))
          document.querySelector('[data-result="0"]').click()
          const target=document.querySelector('.map-target')
          const photo=target.querySelector('img')
          await photo.decode()
          names.push(target.querySelector('h2').innerText)
        }
        document.querySelector('[data-style=satellite]').click()
        return names
      })()`)
      for(let i=0;i<35&&!stats.photo;i++)await pause(140)
      if(stats.photo!==1||selected.join('|')!=='National Palace|Africa Hall')throw Error('Atlas content unavailable '+JSON.stringify({selected,...stats}))
      console.log('Local photos, palace, Africa Hall and satellite layer verified.')
      // Exercise both lazy model files through the packaged city protocol.
      const waitFor=async(selector)=>{
        for(let i=0;i<65;i++){
          if(await wc.executeJavaScript('!!document.querySelector('+JSON.stringify(selector)+')'))return
          await pause(220)
        }
        throw new Error('Missing '+selector+' '+await wc.executeJavaScript('document.body.innerText.slice(-300)'))
      }
      await wc.executeJavaScript(`document.querySelector('.back-btn[data-act=close]').click();
        document.querySelector('[data-ui=deploy]').click()`)
      await waitFor('#telemetry.on-foot')
      await pause(1830)
      await writeFile(path.join(out,'desktop-vale.jpg'),(await wc.capturePage()).toJPEG(96))
      await wc.executeJavaScript("document.querySelector('[data-ui=inspect]').click()")
      await waitFor('#vale-studio:not([hidden])')
      await pause(1200)
      const inspection=await wc.capturePage()
      if(inspection.isEmpty())throw Error('Inspection unavailable')
      await writeFile(path.join(out,'desktop-portrait.png'),inspection.toPNG())
      const motion=await wc.executeJavaScript(`(()=>{
        const action=name=>document.querySelector('#vale-studio [data-action="'+name+'"]')
        action('previous').click()
        action('previous').click()
        for(let i=0;i<66;i++)action('step').click()
        return [action('motion').querySelector('span').textContent,action('hold').textContent.trim()]
      })()`)
      if(motion.join('|')!=='Run jump|Resume')throw Error('Motion preview unavailable '+motion.join('|'))
      await pause(1200)
      const jump=await wc.capturePage()
      if(jump.isEmpty())throw Error('Missing paused jump')
      await writeFile(path.join(out,'desktop-jump.png'),jump.toPNG())
      await wc.executeJavaScript(`document.querySelector('#vale-studio [data-action=close]').click();
        document.querySelector('[data-ui=deploy]').click()`)
      await waitFor('#telemetry:not(.on-foot):not([hidden])')
      console.log('Deployment, inspection, paused running jump and drone return verified.')
      if(errors.length)throw new Error(JSON.stringify(errors))
      clearTimeout(timer)
      win.destroy()
      if(path.basename(userData).startsWith('mirage-qa-'))await rm(userData,{force:true,recursive:true}).catch(()=>{})
      app.exit(0)
    }catch(error){console.error(error);app.exit(1)}
  })
}
