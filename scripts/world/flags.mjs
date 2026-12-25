/** Bake the AU and 55 state banners from a pinned MIT-licensed source.
 * This script only reads SVG assets. The app has no remote asset requests. */
import {mkdirSync,readFileSync,copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const dir='.cache/flags',file=dir+'/flag-icons-7.9.0.tgz'
const url='https://registry.npmjs.org/flag-icons/-/flag-icons-7.9.0.tgz'
const expected='xI+DWCqwN7gDPcy9at1KzCOge0u3hIXKLEGmS81HYX62Vt5UCnIcp79OEWR+Y82ph8qdxags+llZfJPoEOuwRg=='
const names=('dz ao bj bw bf bi cv cm cf td km cg ci cd dj eg gq er sz ga gm gh gn gw ke ls lr ly '+ 
  'mg mw ml mr mu ma mz na ne ng rw eh st sn sc sl so za ss sd tz tg tn ug zm zw et afu').split(' ')
assert.equal(names.length,56)
assert.equal(new Set(names).size,names.length)
mkdirSync(dir,{recursive:true})
execFileSync('curl',['-fLsS','--retry','2',url,'-o',file])
assert.equal(createHash('sha512').update(readFileSync(file)).digest('base64'),expected)
const path=name=>'package/flags/4x3/'+name+'.svg'
execFileSync('tar',['xf',file,'-C',dir,'package/LICENSE',...names.map(path)])
const flags=names.map((name,i)=>{
  const out=dir+'/'+i+'.png'
  execFileSync('rsvg-convert',['-w','168','-h','126','-o',out,dir+'/'+path(name)])
  return out
})
execFileSync('magick',['montage',...flags,'-tile','3x19','-geometry','168x126+0+0','-background','#3f724a','-depth','8','-strip','public/art/flags.png'])
copyFileSync(dir+'/package/LICENSE','public/licenses/flag-icons.txt')
