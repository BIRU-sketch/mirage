// This file ships as start.mjs in the web ZIP. Keep it dependency-free.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createReadStream } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ktx': 'image/ktx',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8', '.pdf': 'application/pdf',
  // City workers decompress these bytes themselves.
  '.gz': 'application/octet-stream', '.bin': 'application/octet-stream',
}
const policy = "default-src 'self'; object-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"

function inside(root, file) {
  const path = relative(root, file)
  return path && path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path)
}

async function serve(root, req, res) {
  const port = req.socket.localPort
  if (!['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host))
    return res.writeHead(403).end()
  if (req.method !== 'GET' && req.method !== 'HEAD')
    return res.writeHead(405, { Allow: 'GET, HEAD' }).end()

  const path = decodeURIComponent(req.url.split('?')[0])
  if (!path.startsWith('/') || /[\\:\0]/.test(path)) return res.writeHead(400).end()
  const file = resolve(root, path === '/' ? 'index.html' : '.' + path)
  const type = types[extname(file)]
  if (!type || !inside(root, file)) return res.writeHead(403).end()
  const actual = await realpath(file)
  if (!inside(root, actual)) return res.writeHead(403).end()
  const info = await stat(actual)
  if (!info.isFile()) return res.writeHead(404).end()

  const etag = 'W/"' + info.size + '-' + info.mtimeMs + '"'
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('ETag', etag)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Security-Policy', policy)
  if (req.headers['if-none-match'] === etag) return res.writeHead(304).end()
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size })
  if (req.method === 'HEAD') return res.end()
  await pipeline(createReadStream(actual), res)
}

export async function listen(directory, port = 5173) {
  const root = await realpath(directory)
  const server = createServer((req, res) => {
    serve(root, req, res).catch(error => {
      if (res.headersSent || res.destroyed) return res.destroy()
      res.writeHead(error instanceof URIError ? 400 : 404).end()
    })
  })
  for (;;) {
    try {
      server.listen(port, '127.0.0.1')
      await once(server, 'listening')
      return { server, url: 'http://127.0.0.1:' + server.address().port + '/' }
    } catch (error) {
      if (error.code !== 'EADDRINUSE' || port === 65535) throw error
      port++
    }
  }
}

function openBrowser(url) {
  const [command, ...args] = process.platform === 'win32'
    ? ['rundll32.exe', 'url.dll,FileProtocolHandler', url]
    : [process.platform === 'darwin' ? 'open' : 'xdg-open', url]
  const child = spawn(command, args, { stdio: 'ignore', windowsHide: true })
  const manual = () => console.log('Open this link in your browser to play: ' + url)
  child.on('error', manual)
  child.on('exit', code => { if (code) manual() })
  child.unref()
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { url } = await listen(fileURLToPath(new URL('./dist/', import.meta.url)))
    console.log('\nMIRAGE · ' + url + '\nKeep this terminal open. Press Ctrl+C to stop.\n')
    if (!process.argv.includes('--no-open') && process.env.BROWSER !== 'none') openBrowser(url)
  } catch (error) {
    console.error(error.code === 'ENOENT'
      ? 'Game files missing. Extract the entire MIRAGE ZIP into a folder and try again.'
      : 'Could not start MIRAGE. ' + error.message)
    process.exitCode = 1
  }
}
