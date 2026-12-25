// Test through the public UI so the same check runs on an extracted ZIP.
import assert from 'node:assert/strict'
import { listen } from './local-server.mjs'

const local = process.env.URL ? null : await listen('dist', 0)
if (local) process.env.URL = local.url
const origin = new URL(process.env.URL).origin
const files = new Set()
const errors = []

async function offline(page) {
  const context = page.context()
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === origin) return route.continue()
    errors.push('External request: ' + url.href)
    return route.abort()
  })
  context.on('response', response => {
    const path = new URL(response.url()).pathname
    if (response.status() >= 400) errors.push(response.status() + ' ' + path)
    else files.add(path)
  })
}

async function play(page, shot) {
  const press = key => page.keyboard.press(key)
  const wait = selector => page.locator(selector).waitFor({ state: 'visible', timeout: 25000 })
  await page.waitForFunction(() => Number(document.querySelector('#fps')?.textContent) > 0)
  await shot('local-flight', 1500)
  const native = await page.evaluate(() => {
    const gl = document.querySelector('#view').getContext('webgl2')
    return gl.getExtension('EXT_texture_compression_bptc') && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096
  })
  if (native) {
    const required = [
      'ortho','dirt_aerial_02','grass_path_2','joinery','window-bays','meadow','letters',
      'apartments','interiors','thresholds','homes','residence','shops','offices','roofs',
      'woodcuts','sprays','cortex','asphalt_01','setts','aggregate','rock_wall_06',
      'river_small_rocks','riverplants','residents','neighbors','wardrobe','tailors','groom',
      'merchandise','wheels','cabins',
    ]
    assert.deepEqual(required.filter(name => !files.has('/gpu/' + name + '.ktx')), [])
  }
  assert.ok([...files].some(path => path.startsWith('/world/blocks/')), 'No city blocks loaded')
  console.log('Flight and startup textures loaded from', origin)

  await press('m')
  const search = page.locator('.atlas-search input')
  for (const [term, title] of [['Jubilee', /National Palace/], ['Africa Hall', /Africa Hall/], ['CBE', /Commercial Bank/]]) {
    await search.fill(term)
    await search.press('Enter')
    assert.match(await page.locator('.map-target h2').innerText(), title)
    await page.locator('.map-target img').first().evaluate(img => img.decode())
  }
  await page.locator('[data-style=satellite]').click()
  await shot('local-atlas', 800)
  assert.ok(files.has('/world/ortho.jpg'), 'Satellite photo missing')
  await page.locator('.back-btn[data-act=close]').click()
  console.log('Atlas search, photos and satellite layer verified')

  await press('j')
  await wait('#telemetry.on-foot')
  await shot('local-adrian', 1200)
  await press('o')
  await wait('#vale-studio:not([hidden])')
  await press('Shift+m')
  await press('Shift+m')
  await press('Space')
  const action = name => page.locator('#vale-studio [data-action=' + name + ']')
  assert.match(await action('motion').innerText(), /run jump/i)
  assert.match(await action('hold').innerText(), /resume/i)
  await press('o')
  await wait('#telemetry.on-foot')
  await press('j')
  await wait('#telemetry:not(.on-foot)')
  assert.deepEqual(errors, [])
  console.log('Walking, inspection, paused running jump and return to flight verified.', files.size, 'local paths.')
}

try {
  const { inspect } = await import('./view.mjs')
  await inspect(play, { serviceWorkers: 'block' }, offline)
} finally {
  local?.server.close()
}
