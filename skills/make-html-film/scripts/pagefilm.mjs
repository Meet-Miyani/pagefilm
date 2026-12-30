#!/usr/bin/env node
// Films an HTML page. Needs Node 18.14+, Chrome (or Chromium, Edge, Brave) and ffmpeg. No packages.
import { spawn, spawnSync } from 'node:child_process'
import { createReadStream, createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { availableParallelism, homedir, tmpdir } from 'node:os'
import { basename, dirname, extname, join, resolve, sep } from 'node:path'

const HELP = `pagefilm: film an HTML page

  pagefilm look   film.html [times]   a contact sheet to look at. Times in seconds: 0 2.5 8
                                      or a range 3-5 (12 frames) or 3-5:24 (24 frames). None: 12 across the film.
  pagefilm render film.html           the finished mp4, picture and sound. With -o sound.wav, only the sound
  pagefilm play   film.html           open it in a browser window with sound

  -o file          where to write           --from s --to s   only this part (render)
  --scale 2        4K from 1080p, 4/3 for 2K, 0.5 for a draft   --fps n   override the page's rate
  --workers n      browsers side by side   --anyway           keep rendering when the page reports errors
  --jump           go straight to the moments asked for, without drawing the ones before. Only for a page
                   that works out each frame from the time alone and schedules all its sound at the start

The page says how big and long it is:
  <meta name="film" content="width=1920 height=1080 fps=30 duration=60">
Set CHROME_PATH or FFMPEG_PATH if they are not found.`

const die = (msg) => { console.error(msg); process.exit(1) }

// ---- arguments
const [command, ...rest] = process.argv.slice(2)
const opt = {}, words = []
for (let i = 0; i < rest.length; i++) {
  if (rest[i] === '-o') opt.o = rest[++i]
  else if (['--anyway', '--jump'].includes(rest[i])) opt[rest[i].slice(2)] = true
  else if (rest[i].startsWith('--')) opt[rest[i].slice(2)] = rest[++i]
  else words.push(rest[i])
}
const [page, ...times] = words
if (!['look', 'render', 'play'].includes(command) || !page) { console.log(HELP); process.exit(command ? 1 : 0) }
const file = resolve(page)
if (!existsSync(file)) die(`No such page: ${file}`)
const meta = readFileSync(file, 'utf8').match(/<meta\s+name=["']film["']\s+content=["']([^"']+)["']/i)?.[1] ?? ''
const film = Object.fromEntries([...meta.matchAll(/(\w+)\s*=\s*([\d.]+)/g)].map((m) => [m[1], +m[2]]))
if (!film.width || !film.height || !film.duration) die(`${page} needs <meta name="film" content="width=1920 height=1080 fps=30 duration=60"> in its head.`)
film.fps = +(opt.fps ?? film.fps ?? 30)
const scale = String(opt.scale ?? 1).split('/').map(Number).reduce((a, b) => a / b)
const frames = Math.round(film.duration * film.fps)
if (opt.o) mkdirSync(dirname(resolve(opt.o)), { recursive: true })

// ---- tools on this machine
const chromePath = [process.env.CHROME_PATH,
  ...['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser'].flatMap((a) => ['', homedir()].map((h) => `${h}/Applications/${a}.app/Contents/MacOS/${a}`)),
  ...['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'].map((n) => `/usr/bin/${n}`), '/snap/bin/chromium',
  ...[process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean).flatMap((d) => [`${d}\\Google\\Chrome\\Application\\chrome.exe`, `${d}\\Microsoft\\Edge\\Application\\msedge.exe`]),
].find((p) => p && existsSync(p)) ?? die('Chrome was not found. Install it or set CHROME_PATH.')
const ffmpeg = process.env.FFMPEG_PATH ?? 'ffmpeg'
if (command === 'render' && spawnSync(ffmpeg, ['-version']).error) die('ffmpeg was not found. Install it or set FFMPEG_PATH.')

// ---- the page's folder, served locally so modules, fetch and sound files work
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' }
const root = dirname(file)
const post = {} // what to do with the sound and picture the page sends back
const server = createServer((req, res) => {
  if (req.method === 'POST') { const parts = []; req.on('data', (d) => parts.push(d)).on('end', () => { post[req.url.slice(2)]?.(Buffer.concat(parts)); res.end() }); return }
  const path = resolve(root, '.' + decodeURIComponent(req.url.split('?')[0].replace(/%(?![0-9a-f]{2})/gi, '%25')))
  if (!(path + sep).startsWith(root + sep) || !existsSync(path) || !statSync(path).isFile()) { res.writeHead(404).end(); return }
  if (command === 'play' && path === file) { // a film bigger than the window is shown smaller
    res.writeHead(200, { 'content-type': 'text/html' }).end(`${readFileSync(file, 'utf8')}<script>addEventListener('load', () => { const d = document.documentElement; if (d.scrollWidth > innerWidth) d.style.zoom = innerWidth / ${film.width} })</script>`); return
  }
  const { size } = statSync(path), type = { 'content-type': TYPES[extname(path).toLowerCase()] ?? 'application/octet-stream', 'accept-ranges': 'bytes' }
  const range = req.headers.range?.match(/bytes=(\d+)-(\d*)/)
  if (!range) { res.writeHead(200, { ...type, 'content-length': size }); createReadStream(path).pipe(res); return }
  const start = +range[1], end = range[2] ? Math.min(+range[2], size - 1) : size - 1
  if (start > end) { res.writeHead(416, { 'content-range': `bytes */${size}` }).end(); return }
  res.writeHead(206, { ...type, 'content-length': end - start + 1, 'content-range': `bytes ${start}-${end}/${size}` })
  createReadStream(path, { start, end }).pipe(res)
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const url = `http://127.0.0.1:${server.address().port}/${encodeURIComponent(basename(file))}`

const tmp = mkdtempSync(join(tmpdir(), 'pagefilm-'))
const kids = new Set()
process.on('exit', () => { for (const k of kids) k.kill(); try { rmSync(tmp, { recursive: true, force: true, maxRetries: 3 }) } catch {} })
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130))

if (command === 'play') {
  const k = spawn(chromePath, [`--user-data-dir=${tmp}/play`, `--app=${url}`, `--window-size=${Math.min(film.width, 1280)},${Math.round(Math.min(film.width, 1280) * film.height / film.width) + 30}`, '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-default-browser-check'])
  kids.add(k); console.log(`Playing ${url}\nPress Ctrl-C to stop.`)
  await new Promise((ok) => k.on('exit', ok)); process.exit(0)
}

// ---- the clock. Runs inside the page before its own scripts: time moves only when pagefilm says so.
function clock(film) {
  const real = { raf: requestAnimationFrame.bind(window), Date, fetch: fetch.bind(window) }
  let now = 0, id = 0, seed = 1, finished = false, started = false, least = 0
  const { port1, port2 } = new MessageChannel(), turn = () => new Promise((ok) => { port1.onmessage = ok; port2.postMessage(0) })
  const sec = () => now / 1000
  const patch = (proto, name, make) => { const was = Object.getOwnPropertyDescriptor(proto, name); Object.defineProperty(proto, name, { ...was, ...make(was) }) }
  const call = (fn, ...a) => { try { typeof fn === 'function' ? fn(...a) : (0, eval)(fn) } catch (e) { reportError(e) } }

  Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32 }
  performance.now = () => now
  const epoch = 1767225600000
  window.Date = class extends real.Date { constructor(...a) { if (a.length) super(...a); else super(epoch + now) } static now() { return epoch + now } }
  const timers = new Map(), rafs = new Map()
  window.setTimeout = (fn, ms, ...args) => (timers.set(++id, { fn, args, at: now + Math.max(least, +ms || 0) }), id)
  window.setInterval = (fn, ms, ...args) => (timers.set(++id, { fn, args, at: now + Math.max(1, +ms || 0), every: Math.max(1, +ms || 0) }), id)
  window.clearTimeout = window.clearInterval = (n) => { timers.delete(n) }
  window.requestAnimationFrame = (fn) => (rafs.set(++id, fn), id)
  window.cancelAnimationFrame = (n) => { rafs.delete(n) }

  // CSS animations, transitions and element.animate()
  const ledger = new WeakMap(), A = Animation.prototype, pauseReal = A.pause
  const entry = (a, held = false) => { if (!ledger.has(a)) ledger.set(a, { at: now, from: 0, held }); return ledger.get(a) }
  const local = (a, e) => e.held ? e.from : e.from + (now - e.at) * a.playbackRate
  const setTime = Object.getOwnPropertyDescriptor(A, 'currentTime').set
  patch(A, 'currentTime', (was) => ({ set(v) { const e = entry(this, this.playState === 'paused'); e.from = v; e.at = now; was.set.call(this, v) } }))
  patch(A, 'pause', (was) => ({ value() { const e = entry(this); e.from = local(this, e); e.held = e.js = true; was.value.call(this) } }))
  patch(A, 'play', (was) => ({ value() { const e = entry(this); if (e.done) { e.from = 0; e.done = false } e.held = false; e.js = true; e.at = now; was.value.call(this) } }))
  const keep = (a) => { const e = entry(a); e.from = local(a, e); e.at = now; return e }
  patch(A, 'playbackRate', (was) => ({ set(v) { keep(this); was.set.call(this, v) } }))
  patch(A, 'updatePlaybackRate', () => ({ value(v) { this.playbackRate = v } }))
  patch(A, 'reverse', (was) => ({ value() { const e = keep(this); e.done = e.held = false; e.js = true; was.value.call(this) } }))
  const roots = [document], born = new WeakMap()
  patch(Element.prototype, 'attachShadow', (was) => ({ value(o) { const r = was.value.call(this, o); roots.push(r); return r } }))
  const animate = () => {
    for (const a of new Set(roots.flatMap((r) => r.getAnimations()))) {
      if (a.timeline !== document.timeline) continue
      const e = entry(a, a.playState === 'paused')
      if (a instanceof CSSAnimation && !e.js) { // paused by us, it no longer follows animation-play-state, so follow that here
        const css = getComputedStyle(a.effect.target, a.effect.pseudoElement), states = css.animationPlayState.split(', ')
        const stop = states[css.animationName.split(', ').indexOf(a.animationName) % states.length] === 'paused'
        if (stop !== e.held) { e.from = local(a, e); e.at = now; e.held = stop }
      }
      if (e.held || e.done) continue
      if (a.playState === 'running') pauseReal.call(a)
      const t = local(a, e)
      if (a.playbackRate < 0 ? t <= 0 : t >= (a.effect?.getComputedTiming().endTime ?? Infinity)) { e.done = finished = true; a.finish() } else setTime.call(a, t)
    }
    for (const s of document.querySelectorAll('svg')) if (!s.ownerSVGElement) { if (!born.has(s)) born.set(s, sec()); s.pauseAnimations(); s.setCurrentTime(sec() - born.get(s)) }
  }
  const hold = () => { if (!started) { animate(); real.raf(hold) } } // nothing moves while the page is still loading
  real.raf(hold)

  // <audio>, <video> and AudioContext all end up in one offline mix on the same clock
  const Offline = window.OfflineAudioContext, length = Math.ceil(film.duration * 48000), contexts = []
  window.AudioContext = window.webkitAudioContext = class extends Offline {
    constructor() { super(2, length, 48000); contexts.push(this) }
    get currentTime() { return sec() } get state() { return 'running' } get baseLatency() { return 0 } get outputLatency() { return 0 }
    async resume() {} async suspend() {} async close() {}
    createMediaElementSource(el) { return track(el).out = this.createGain() }
  }
  const held = new WeakMap()
  patch(AudioParam.prototype, 'value', (was) => ({
    get() { return held.get(this) ?? was.get.call(this) },
    set(v) { if (now > 0) { held.set(this, v); this.setValueAtTime(v, sec()) } else was.set.call(this, v) },
  }))
  for (const p of [AudioScheduledSourceNode.prototype, AudioBufferSourceNode.prototype]) for (const m of ['start', 'stop']) {
    if (Object.hasOwn(p, m)) patch(p, m, (was) => ({ value(when = 0, ...a) { was.value.call(this, Math.max(when, sec()), ...a) } }))
  }
  const media = new Map(), M = HTMLMediaElement.prototype, halt = M.pause
  const track = (el) => { if (!media.has(el)) media.set(el, { runs: [] }); return media.get(el) }
  const run = (el) => { const r = media.get(el)?.runs.at(-1); return r && r.end === undefined ? r : null }
  const seek = Object.getOwnPropertyDescriptor(M, 'currentTime').set
  const start = (el, from) => track(el).runs.push({ at: sec(), from, src: el.src || el.currentSrc, volume: [] })
  const stop = (el) => { const r = run(el); if (r) { const at = el.currentTime; r.end = sec(); seek.call(el, at) } }
  patch(M, 'play', () => ({ value() { if (run(this) && run(this).src !== (this.src || this.currentSrc)) stop(this); if (!run(this)) start(this, this.ended ? 0 : this.currentTime); return Promise.resolve() } }))
  patch(M, 'pause', () => ({ value() { stop(this) } }))
  patch(M, 'paused', () => ({ get() { return !run(this) } }))
  patch(M, 'currentTime', (was) => ({
    get() { const r = run(this); if (!r) return was.get.call(this); const t = r.from + (sec() - r.at) * this.playbackRate; return this.loop && this.duration ? t % this.duration : t },
    set(v) { const on = run(this); if (on) stop(this); was.set.call(this, v); if (on) start(this, v) },
  }))
  const play = async () => {
    for (const el of media.keys()) {
      if (!run(el)) continue
      if (!el.loop && el.currentTime >= el.duration) { stop(el); el.dispatchEvent(new Event('ended')); continue }
      if (el.error) console.error(`This ${el.tagName.toLowerCase()} could not be read: ${el.currentSrc}`)
      else if (el.tagName === 'VIDEO' && el.readyState) await new Promise((ok) => { el.addEventListener('seeked', ok, { once: true }); seek.call(el, el.currentTime + 0.001) }) // just past the edge between two pictures
    }
  }

  // The fast way to film. When one full-size canvas is all there is to see, Chrome encodes it on the graphics chip.
  let grab, flat, encoder, chunks = [], sending
  const alone = () => {
    const seen = [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
    const c = seen.find((e) => e.tagName === 'CANVAS'); if (!c || seen.some((e) => e !== c && !e.contains(c))) return null
    for (let e = c; e; e = e.parentElement) { // anything CSS does to the canvas itself is not in its pixels
      const s = getComputedStyle(e), drawn = (p) => !['none', 'normal'].includes(getComputedStyle(e, p).content)
      if (s.opacity !== '1' || !['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(s.transform) || s.mixBlendMode !== 'normal' || [s.filter, s.clipPath, s.maskImage].some((x) => x !== 'none') || drawn('::before') || drawn('::after')) return null
    }
    const r = c.getBoundingClientRect()
    return c.width === flat.canvas.width && c.height === flat.canvas.height && r.x === 0 && r.y === 0 && r.width === film.width && r.height === film.height ? c : null
  }
  const send = () => { const body = new Blob(chunks); chunks = []; return sending = Promise.resolve(sending).then(() => real.fetch('/?picture', { method: 'POST', body })) }

  window.__pagefilm = {
    async fast(width, height) {
      const config = { codec: 'avc1.640034', width, height, framerate: film.fps, bitrate: Math.round(Math.min(width * height * film.fps * 0.4, width * height > 4e6 ? 50e6 : 25e6)), hardwareAcceleration: 'prefer-hardware', avc: { format: 'annexb' } }
      if (width % 2 || height % 2 || !window.VideoEncoder || !(await VideoEncoder.isConfigSupported(config).catch(() => null))?.supported) return false
      flat = new OffscreenCanvas(width, height).getContext('2d', { alpha: false })
      encoder = new VideoEncoder({ output(c) { const d = new Uint8Array(c.byteLength); c.copyTo(d); chunks.push(d) }, error(e) { console.error(`encoder: ${e.message}`) } })
      encoder.configure(config)
      return true
    },
    async encode(from, to) {
      let clean = true
      for (let f = from; f < to && clean; f++) {
        grab = () => {
          const c = alone(); if (!c) { clean = false; return }
          const back = [document.body, document.documentElement].map((e) => getComputedStyle(e).backgroundColor).find((x) => x !== 'rgba(0, 0, 0, 0)')
          flat.fillStyle = back ?? '#fff'; flat.fillRect(0, 0, c.width, c.height); flat.drawImage(c, 0, 0)
          const v = new VideoFrame(flat.canvas, { timestamp: Math.round(f * 1e6 / film.fps) }); encoder.encode(v, { keyFrame: (f - from) % 60 === 0 }); v.close()
        }
        await this.step(f * 1000 / film.fps, f === to - 1)
        while (encoder.encodeQueueSize > 4) await new Promise((ok) => encoder.addEventListener('dequeue', ok, { once: true }))
      }
      grab = null; send()
      return clean
    },
    // does the picture being encoded match what is really on the screen?
    async matches(jpg) {
      const small = (img) => { const c = new OffscreenCanvas(192, 108).getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0, 192, 108); return c.getImageData(0, 0, 192, 108).data }
      const a = small(flat.canvas), b = small(await createImageBitmap(await (await real.fetch(`data:image/jpeg;base64,${jpg}`)).blob()))
      let far = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 24) far++
      return far < a.length * 0.002
    },
    async done() { await encoder.flush(); await send() },
    async begin() {
      started = true; window.gsap?.ticker.lagSmoothing(0)
      await Promise.all([...document.fonts].map((f) => f.load().catch(() => {}))) // a canvas can't ask for a font that isn't in yet
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}) }))
      for (const el of document.querySelectorAll('audio[autoplay], video[autoplay]')) { el.autoplay = false; halt.call(el); if (!run(el)) { seek.call(el, 0); start(el, 0) } }
    },
    async step(t, shown = true) {
      for (;;) {
        let key, due
        for (const [k, x] of timers) if (x.at <= t && (!due || x.at < due.at)) { due = x; key = k }
        if (!due) break
        now = Math.max(now, due.at)
        if (due.every) due.at += due.every; else timers.delete(key)
        least = 1; call(due.fn, ...due.args); for (let i = 0; i < 20; i++) await null // let code waiting on this timer go on before the next one
      }
      least = 0; now = t
      for (let i = 0; i < frames.length; i++) try { await frames[i].__pagefilm.step(t, false) } catch {} // the page's own iframes; other sites' can't be reached
      animate()
      await play()
      const queue = [...rafs.values()]; rafs.clear(); for (const fn of queue) call(fn, now)
      animate()
      grab?.() // before anything can clear a WebGL canvas
      for (const [el] of media) run(el)?.volume.push([sec(), el.muted ? 0 : el.volume])
      if (shown || finished) { finished = false; await new Promise(real.raf) } else await turn() // a real frame is only needed to be seen, or to send animation events
    },
    async run(from, to) { for (let f = from; f < to; f++) await this.step(f * 1000 / film.fps, f === to - 1 || f % 30 === 0) },
    async sound() {
      now = 0
      const mix = new Offline(2, length, 48000), buffers = []
      for (const [el, { runs, out }] of media) {
        const ctx = out?.context ?? mix
        for (const r of runs) {
          if (!r.src) continue
          let buffer; try { buffer = await ctx.decodeAudioData(await (await real.fetch(r.src)).arrayBuffer()) } catch { if (el.tagName === 'AUDIO') console.error(`This sound could not be read: ${r.src}`); continue }
          const s = new AudioBufferSourceNode(ctx, { buffer, loop: el.loop, playbackRate: el.playbackRate }), g = new GainNode(ctx)
          r.volume.forEach(([t, v], i, all) => { if (!i) g.gain.setValueAtTime(v, t); else if (v !== all[i - 1][1]) { g.gain.setValueAtTime(all[i - 1][1], all[i - 1][0]); g.gain.linearRampToValueAtTime(v, t) } })
          s.connect(g).connect(out ?? mix.destination); s.start(r.at, r.from); if (r.end !== undefined) s.stop(r.end)
        }
        buffers.push(null)
      }
      for (const c of contexts) buffers.push(await c.startRendering())
      if (!buffers.length) return false
      for (const buffer of buffers) if (buffer) { const s = new AudioBufferSourceNode(mix, { buffer }); s.connect(mix.destination); s.start() }
      const done = await mix.startRendering(), [l, r] = [0, 1].map((n) => done.getChannelData(n)), pcm = new Float32Array(length * 2)
      for (let i = 0; i < length; i++) { pcm[2 * i] = l[i]; pcm[2 * i + 1] = r[i] }
      await real.fetch('/?sound', { method: 'POST', body: new Blob([pcm]) })
      return true
    },
  }
}

// ---- one headless browser, driven over a pipe
const problems = new Set()
async function browser() {
  const k = spawn(chromePath, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${mkdtempSync(join(tmp, 'c-'))}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb', '--enable-unsafe-swiftshader', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] })
  kids.add(k)
  let n = 0, parts = [], dead; const waiting = new Map(), hear = new Set()
  k.stdio[3].on('error', () => {})
  k.on('exit', () => { dead = true; for (const w of waiting.values()) w.no(new Error('Chrome closed. If an agent sandbox blocks it, allow Chrome to run.')) })
  k.stdio[4].setEncoding('utf8').on('data', (d) => {
    let cut
    while ((cut = d.indexOf('\0')) >= 0) {
      const m = JSON.parse(parts.join('') + d.slice(0, cut)); parts = []; d = d.slice(cut + 1)
      if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result) } else for (const h of hear) h(m)
    }
    if (d) parts.push(d)
  })
  let session
  const send = (method, params = {}) => new Promise((ok, no) => { if (dead) return no(new Error('Chrome closed.')); waiting.set(++n, { ok, no }); k.stdio[3].write(JSON.stringify({ id: n, method, params, ...(session && { sessionId: session }) }) + '\0') })
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  session = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value }
  const size = (width, height, deviceScaleFactor = 1) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false })
  const shot = async (o) => Buffer.from((await send('Page.captureScreenshot', { optimizeForSpeed: true, ...o })).data, 'base64')
  return { send, run, size, shot, hear, close: () => { kids.delete(k); k.kill() } }
}

async function open() {
  const b = await browser(), asked = new Map()
  b.hear.add((m) => {
    if (m.method === 'Runtime.exceptionThrown') problems.add(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.add(m.params.args.map((a) => a.value ?? a.description).join(' '))
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && !m.params.response.url.endsWith('/favicon.ico')) problems.add(`Missing (${m.params.response.status}): ${m.params.response.url}`)
    if (m.method === 'Network.requestWillBeSent') asked.set(m.params.requestId, m.params.request.url)
    if (m.method === 'Network.loadingFailed' && !m.params.canceled) problems.add(`Could not load (${m.params.errorText}): ${asked.get(m.params.requestId)}`)
  })
  await b.size(film.width, film.height, scale)
  for (const d of ['Page', 'Runtime', 'Network']) await b.send(`${d}.enable`)
  await b.send('Page.setLifecycleEventsEnabled', { enabled: true })
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${clock})(${JSON.stringify(film)})` })
  let quiet; const idle = new Promise((ok) => { quiet = ok; setTimeout(ok, 30000) }), seen = new Set()
  b.hear.add((m) => { if (m.method === 'Page.lifecycleEvent' && m.params.name === 'networkIdle') { seen.add(m.params.loaderId); if (m.params.loaderId === b.loader) quiet() } })
  b.loader = (await b.send('Page.navigate', { url })).loaderId
  if (!seen.has(b.loader)) await idle
  await b.run('__pagefilm.begin()')
  b.frame = 0
  b.to = async (f, jump = opt.jump) => {
    if (jump && !b.frame) await b.run('__pagefilm.run(0, 1)') // pages often count time from the first frame they draw
    await b.run(`__pagefilm.run(${jump ? f : b.frame}, ${f + 1})`); b.frame = f + 1
  }
  return b
}
const report = () => { if (problems.size) console.error(`\nThe page reported:\n${[...problems].slice(0, 8).map((p) => '  ' + p.split('\n').slice(0, 3).join('\n  ')).join('\n')}`) }

// ---- look
if (command === 'look') {
  const spread = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * (n > 1 ? i / (n - 1) : 0))
  const asked = times.length ? times.flatMap((t) => { const m = t.match(/^([\d.]+)-([\d.]+)(?::(\d+))?$/); return m ? spread(+m[1], +m[2], +(m[3] ?? 12)) : [+t] }) : spread(0, film.duration - 1 / film.fps, 12)
  if (asked.some(Number.isNaN)) die(`Times are seconds, such as 0 2.5 8 or 3-5: ${times.join(' ')}`)
  const at = [...new Set(asked.map((t) => Math.min(frames - 1, Math.max(0, Math.round(t * film.fps)))))].sort((a, b) => a - b)
  const b = await open(), cols = at.length < 2 ? 1 : at.length < 5 ? 2 : at.length < 13 ? 3 : 4
  const wide = Math.min(film.width, Math.floor(1920 / cols)), cells = []
  for (const f of at) {
    await b.to(f)
    const jpg = await b.shot({ format: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: film.width, height: film.height, scale: wide / film.width / scale } })
    cells.push(`<figure><img src="data:image/jpeg;base64,${jpg.toString('base64')}"><figcaption>${(f / film.fps).toFixed(2)} s</figcaption></figure>`)
  }
  b.close(); report()
  const s = await browser(), rows = Math.ceil(at.length / cols), high = Math.round(wide * film.height / film.width) + 26
  await s.size(wide * cols, high * rows)
  const { frameTree } = await s.send('Page.getFrameTree')
  await s.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: `<style>*{margin:0}body{background:#111;display:grid;grid-template-columns:repeat(${cols},${wide}px)}img{display:block;width:${wide}px}figcaption{font:15px/26px system-ui;color:#ddd;padding-left:8px}</style>${cells.join('')}` })
  await s.run('Promise.all([...document.images].map((i) => i.decode()))')
  const out = resolve(opt.o ?? 'look.jpg')
  writeFileSync(out, await s.shot({ format: 'jpeg', quality: 90 }))
  s.close(); console.log(out); process.exit(0)
}

// ---- render: straight from the canvas when possible; otherwise several browsers each film a stretch, and one more listens
const first = Math.round((opt.from ?? 0) * film.fps), last = Math.min(frames, Math.round((opt.to ?? film.duration) * film.fps)), total = last - first
if (!(total > 0)) die('Nothing to render between --from and --to.')
const out = resolve(opt.o ?? file.replace(/\.html?$/i, '') + '.mp4'), started = Date.now()
const n = Math.max(1, Math.min(+(opt.workers ?? Math.min(4, Math.ceil(availableParallelism() / 2))), Math.ceil(total / film.fps)))
let filmed = 0, heard = 'silent'
const ff = (args, input) => { const p = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: [input ? 'pipe' : 'ignore', 'pipe', 'inherit'] }); kids.add(p); p.done = new Promise((ok, no) => p.on('exit', (c) => { kids.delete(p); c ? no(new Error(`ffmpeg stopped (${c})`)) : ok() })); return p }
const stopIfBroken = (f) => { if (problems.size && !opt.anyway) { report(); die(`\nStopped at ${(f / film.fps).toFixed(2)} s. Fix the page and render again.`) } }
let spoke = started
const progress = (done) => { if (process.stderr.isTTY) process.stderr.write(`\r${done}/${total} frames`); else if (Date.now() - spoke > 15000) { spoke = Date.now(); console.error(`${done}/${total} frames`) } }
const stretch = async (w) => {
  const a = first + Math.floor(total * w / n), z = first + Math.floor(total * (w + 1) / n), b = await open(), part = join(tmp, `part${w}.mp4`)
  if (a) await b.to(a - 1)
  await b.shot({ format: 'jpeg' }) // the first picture out of a new browser can differ slightly
  const p = ff(['-f', 'image2pipe', '-framerate', String(film.fps), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2:in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-bf', '0', ...(film.width * film.height * scale ** 2 > 4e6 ? ['-maxrate', '50M', '-bufsize', '100M'] : ['-maxrate', '25M', '-bufsize', '50M']), part], true)
  for (let f = a; f < z; f++) {
    await b.to(f)
    stopIfBroken(f)
    const jpg = await b.shot({ format: 'jpeg', quality: 98 })
    if (!p.stdin.write(jpg)) await new Promise((ok) => p.stdin.once('drain', ok))
    if (++filmed % 30 === 0) progress(filmed)
  }
  p.stdin.end(); await p.done; b.close(); return part
}
const listen = async (b, jump = false) => {
  if (!b) { b = await open(); await b.to(last - 1, jump); stopIfBroken(last) }
  let pcm; post.sound = (d) => { pcm = join(tmp, 'sound.f32'); writeFileSync(pcm, d) }
  await b.run('__pagefilm.sound()'); b.close(); return pcm
}
const direct = async () => {
  const b = await open(), raw = join(tmp, 'film.h264'), into = createWriteStream(raw); post.picture = (d) => into.write(d)
  if (first) await b.to(first - 1)
  let ok = await b.run(`__pagefilm.fast(${film.width * scale}, ${film.height * scale})`)
  for (let f = first, n = 0; ok && f < last; f = b.frame, n++) {
    b.frame = Math.min(last, f + 30)
    ok = await b.run(`__pagefilm.encode(${f}, ${b.frame})`)
    stopIfBroken(b.frame)
    if (ok && (n % 10 === 0 || b.frame === last)) ok = await b.run(`__pagefilm.matches('${(await b.shot({ format: 'jpeg', quality: 92 })).toString('base64')}')`)
    progress(b.frame - first)
  }
  if (!ok) { b.close(); return null }
  await b.run('__pagefilm.done()'); await new Promise((end) => into.end(end))
  return { b, raw }
}
try {
  const only = /\.wav$/i.test(out), quick = opt.workers || only ? null : await direct()
  let pcm, picture = []
  if (only) pcm = await listen(null, opt.jump) ?? die('The page plays no sound.')
  else if (quick) { pcm = await listen(quick.b); picture = ['-f', 'h264', '-i', quick.raw] }
  else {
    const [heardPcm, ...parts] = await Promise.all([listen(), ...Array.from({ length: n }, (_, w) => stretch(w))]); pcm = heardPcm
    writeFileSync(join(tmp, 'parts.txt'), parts.map((p) => `file '${p}'`).join('\n')); picture = ['-f', 'concat', '-safe', '0', '-i', join(tmp, 'parts.txt')]
  }
  const sound = pcm ? ['-ss', String(first / film.fps), '-t', String(total / film.fps), '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', pcm] : []
  let level = ''
  if (pcm) { // turn the whole film up or down to about -14 LUFS, and catch the peaks. No loudnorm: it rides the volume and flattens the film
    const said = spawnSync(ffmpeg, ['-hide_banner', '-nostats', ...sound, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr
    const m = JSON.parse(said.slice(said.lastIndexOf('{'), said.lastIndexOf('}') + 1))
    const gain = Math.min(-14 - m.input_i, 3.5 - m.input_tp) // at most 6 dB off the highest peak
    if (+m.input_i > -60) level = `volume=${gain.toFixed(2)}dB,apad=pad_len=240,aresample=192000,alimiter=limit=0.75:level=false,atrim=start=0.005,asetpts=PTS-STARTPTS`
    heard = level ? `sound at about ${(+m.input_i + gain).toFixed(0)} LUFS${+m.input_i + gain < -15 ? ', held down by a few sharp peaks: soften those in the page to reach -14' : ''}` : 'sound, but almost nothing in it'
  }
  // YouTube and Instagram ask for no edit list, so the 1024 samples an AAC file starts with are taken off here instead
  const tune = [level, pcm && !only ? `atrim=start=${1024 / 48000}` : ''].filter(Boolean).join()
  await ff([...picture, ...sound, ...(tune ? ['-af', tune] : []), ...(only ? ['-ar', '48000', out] : [...(pcm ? ['-c:a', 'aac', '-b:a', '320k', '-ar', '48000'] : []), '-c:v', 'copy', ...(quick ? ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-bsf:v', `h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1,setts=ts=N/(${film.fps}*TB):duration=1/(${film.fps}*TB)`] : []), '-movflags', '+faststart', '-use_editlist', '0', out])]).done
  report()
  console.log(only ? `${out}\n${(total / film.fps).toFixed(2)} s, ${heard}` : `${out}\n${(total / film.fps).toFixed(2)} s, ${film.width * scale}x${film.height * scale}, ${film.fps} fps, ${heard}, made in ${Math.round((Date.now() - started) / 1000)} s${quick ? '' : ' (picture by picture; a film on one full-size canvas renders far faster)'}`)
  process.exit(0)
} catch (e) { report(); die(`\n${e.message}`) }
