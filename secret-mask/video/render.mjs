// node render.mjs <outDir>              every frame, plus cues.json for the sound
// node render.mjs <outDir> 1.5,4.6      stills at those times
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const FPS = 60
const WORKERS = 5
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }
const root = fileURLToPath(new URL('..', import.meta.url))
const [, , outDir, times] = process.argv
if (!outDir) throw new Error('Usage: node render.mjs <outDir> [time,time,...]')
await mkdir(outDir, { recursive: true })

// Modules do not load from file://, so serve the project folder to this machine only.
const server = createServer(async (request, response) => {
  const path = join(root, normalize(new URL(request.url, 'http://x').pathname))
  try {
    if (!path.startsWith(root)) throw new Error('outside the project')
    response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' })
    response.end(await readFile(path))
  } catch {
    response.writeHead(404).end()
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const url = `http://127.0.0.1:${server.address().port}/video/index.html`

const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    page.on('pageerror', (error) => console.error(error))
    await page.goto(url)
    await page.evaluate(() => window.ready)
    return page
  }
  const first = await open()
  const { duration, cues, muffled } = await first.evaluate(() => ({
    duration: window.DURATION, cues: window.CUES, muffled: window.MUFFLED,
  }))
  await writeFile(join(outDir, 'cues.json'), JSON.stringify({ duration, cues, muffled }))
  const list = times ? times.split(',').map(Number) : Array.from({ length: Math.round(duration * FPS) }, (_, i) => i / FPS)
  const pages = [first, ...(await Promise.all(Array.from({ length: Math.min(WORKERS, list.length) - 1 }, open)))]
  await Promise.all(pages.map(async (page, worker) => {
    for (let i = worker; i < list.length; i += pages.length) {
      await page.evaluate((t) => window.render(t), list[i])
      await page.screenshot({ path: join(outDir, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 97 })
    }
  }))
} finally {
  await browser.close()
  server.close()
}
