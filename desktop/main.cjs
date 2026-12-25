'use strict'
const {app,BrowserWindow,protocol,session,Menu,shell}=require('electron')
const path=require('node:path')
const {realpathSync}=require('node:fs')
const {serve}=require('./serve.cjs')
const test=process.argv.includes('--mirage-test')&&require('node:fs').existsSync(path.join(__dirname,'smoke.cjs'))
const development=process.argv.includes('--dev')&&!!process.defaultApp
const home=development?'http://127.0.0.1:5173/':'mirage://city/'
app.setName('MIRAGE')
if(test){
  const {mkdtempSync}=require('node:fs')
  const configured=process.env.MIRAGE_CHECK_PROFILE
  const base=path.join(process.cwd(),'.cache')
  const custom=configured&&path.dirname(configured)===base&&/^electron-[A-Za-z0-9]+$/.test(path.basename(configured))
  app.setPath('userData',custom?configured:mkdtempSync(path.join(app.getPath('temp'),'mirage-qa-')))
}
protocol.registerSchemesAsPrivileged([{
  scheme:'mirage',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,codeCache:true},
}])
const allowed=new Set(['https://www.openstreetmap.org/copyright','https://opendatacommons.org/licenses/odbl/1.0/'])
let window
const stats={requests:0,blocks:0,compressed:0,photo:0,sheets:new Set()}
function open(){
  window=new BrowserWindow({
    width:1440,height:900,minWidth:720,minHeight:480,show:false,
    title:'MIRAGE',backgroundColor:'#101517',autoHideMenuBar:true,
    icon:path.join(__dirname,'icon.png'),
    webPreferences:{
      contextIsolation:true,sandbox:true,nodeIntegration:false,webSecurity:true,
      spellcheck:false,devTools:development||test,backgroundThrottling:!test,offscreen:test,
    },
  })
  const wc=window.webContents
  wc.on('will-navigate',(event,url)=>{if(url!==home)event.preventDefault()})
  wc.setWindowOpenHandler(({url})=>{
    if(allowed.has(url))void shell.openExternal(url)
    return {action:'deny'}
  })
  wc.on('will-attach-webview',event=>event.preventDefault())
  wc.on('before-input-event',(e,input)=>{
    if(input.type==='keyDown'&&input.key==='F11'&&!input.isAutoRepeat){
      e.preventDefault()
      window.setFullScreen(!window.isFullScreen())
    }
  })
  window.once('ready-to-show',()=>{if(!test)window.show()})
  window.on('closed',()=>window=undefined)
  if(test)require('./smoke.cjs')(app,window,stats)
  window.loadURL(home).catch(e=>{console.error(e);app.exit(1)})
}
app.whenReady().then(()=>{
  Menu.setApplicationMenu(null)
  if(!development){
    const root=realpathSync(path.join(__dirname,'../dist'))
    protocol.handle('mirage',async request=>{
      const response=await serve(root,request)
      if(response.ok){
        stats.requests++
        if(request.url.includes('world/blocks/'))stats.blocks++
        if(test&&request.url.endsWith('.ktx')){
          stats.sheets.add(path.basename(new URL(request.url).pathname,'.ktx'))
          stats.compressed=stats.sheets.size
        }
        if(test&&request.url.endsWith('/world/ortho.jpg'))stats.photo++
      }
      return response
    })
  }
  const can=(contents,permission)=>contents===window?.webContents&&
    contents?.getURL()===home&&['pointerLock','fullscreen'].includes(permission)
  session.defaultSession.setPermissionRequestHandler((contents,p,answer)=>answer(can(contents,p)))
  session.defaultSession.setPermissionCheckHandler(can)
  open()
  app.on('activate',()=>{if(!BrowserWindow.getAllWindows().length)open()})
}).catch(e=>{console.error(e);app.exit(1)})
app.on('window-all-closed',()=>{if(!test&&process.platform!=='darwin')app.quit()})
