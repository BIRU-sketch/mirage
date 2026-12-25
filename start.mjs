// Start a source checkout, including a fresh download with no node_modules.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(dirname(fileURLToPath(import.meta.url)))
const [major, minor] = process.versions.node.split('.').map(Number)
if (major < 20 || (major === 20 && minor < 19) || major === 21 ||
    (major === 22 && minor < 13) || (major === 23 && minor < 5)) {
  console.error('MIRAGE needs a newer Node.js. Install Node.js 26 from https://nodejs.org/en/download and reopen the terminal.')
  process.exit(1)
}

const { dependencies, devDependencies } = JSON.parse(readFileSync('package.json', 'utf8'))
const missing = Object.keys({ ...dependencies, ...devDependencies })
  .some(name => !existsSync('node_modules/' + name + '/package.json'))
if (missing) {
  console.log('MIRAGE · First launch. Installing dependencies with npm. This can take a few minutes…')
  const args = ['ci', '--include=dev', '--prefer-offline', '--no-audit', '--no-fund']
  const npm = process.env.npm_execpath
  const install = npm
    ? spawnSync(process.execPath, [npm, ...args], { stdio: 'inherit' })
    : spawnSync('npm', args, { stdio: 'inherit', shell: process.platform === 'win32' })
  if (install.status !== 0) {
    console.error('Setup failed. Check that npm is installed and you are online, then run npm start again.')
    process.exit(1)
  }
}

const { createServer } = await import('vite')
const open = !process.argv.includes('--no-open') && process.env.BROWSER !== 'none'
const server = await createServer({ server: { host: '127.0.0.1', port: 5173, open } })
await server.listen()
console.log('MIRAGE · Open the local link to play. Keep this terminal open. Press Ctrl+C to stop.')
server.printUrls()
