import { createWriteStream } from 'node:fs'
import { mkdir, readdir, readFile, rename, rm, stat } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { ZipFile } from 'yazl'

const { name, version, scripts: { start } } = JSON.parse(await readFile('package.json', 'utf8'))
const manifest = { name, version, private: true, type: 'module', scripts: { start } }
const output = 'release/MIRAGE-web.zip'
const temp = output + '.' + process.pid + '.tmp'
const files = await readdir('dist', { recursive: true, withFileTypes: true })
await stat('dist/index.html')
await mkdir('release', { recursive: true })

const zip = new ZipFile()
const mode = 0o100644
const addText = (name, text) => zip.addBuffer(Buffer.from(text), 'MIRAGE/' + name, { mode })
addText('package.json', JSON.stringify(manifest, null, 2) + '\n')
addText('START HERE.txt', await readFile('docs/START.txt', 'utf8'))
zip.addFile('docs/CONTROLS.md', 'MIRAGE/CONTROLS.md', { mode })
zip.addFile('scripts/local-server.mjs', 'MIRAGE/start.mjs', { mode })

// Only include built assets. Keep paths portable even when building on Windows.
for (const entry of files) {
  if (!entry.isFile() || entry.name.startsWith('.')) continue
  const file = resolve(entry.parentPath, entry.name)
  const path = relative('dist', file).split(sep).join('/')
  const compressed = /\.(gz|woff2|webp|jpg|png|ogg|pdf)$/i.test(path)
  zip.addFile(file, 'MIRAGE/dist/' + path, { mode, compressionLevel: compressed ? 0 : 6 })
}

zip.on('error', error => zip.outputStream.destroy(error))
try {
  const written = pipeline(zip.outputStream, createWriteStream(temp))
  zip.end()
  await written
  await rename(temp, output)
} finally {
  await rm(temp, { force: true })
}
console.log('Ready to share:', output, '(' + Math.ceil((await stat(output)).size / 1048576) + ' MiB)')
