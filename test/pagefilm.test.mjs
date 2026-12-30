// node --test test/pagefilm.test.mjs films two small pages and checks every frame, three kinds of animation and the beeps.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
const run = (cmd, ...args) => execFileSync(cmd, args, { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'inherit'] })
const size = 640 * 360

function filmed(page, check) {
  const dir = mkdtempSync(join(tmpdir(), 'pagefilm-test-')), mp4 = join(dir, 'film.mp4')
  try {
    const said = String(run('node', here('../skills/make-html-film/scripts/pagefilm.mjs'), 'render', here(page), '-o', mp4))
    const px = run('ffmpeg', '-v', 'error', '-i', mp4, '-pix_fmt', 'gray', '-f', 'rawvideo', '-')
    assert.equal(px.length / size, 120)
    for (let f = 0; f < 120; f++) {
      let code = 0; for (let i = 0; i < 8; i++) if (px[f * size + 10 * 640 + i * 40 + 20] > 128) code |= 1 << i
      assert.equal(code, f, `frame ${f} shows ${code}`)
    }
    check(px, mp4, said)
  } finally { rmSync(dir, { recursive: true, force: true }) }
}

test('CSS animation, element.animate, transitions and sound follow the clock', () => filmed('clock.html', (px, mp4) => {
  const left = (f, y) => { for (let x = 0; x < 640; x++) if (px[f * size + y * 640 + x] > 128) return x }
  for (let f = 0; f < 120; f++) for (const [y, want] of [[50, f * 5], [90, f * 5], [130, Math.min(300, Math.max(0, f - 30) * 5)]]) {
    assert.ok(Math.abs(left(f, y) - want) <= 1.5, `frame ${f}, row ${y}: ${left(f, y)}, not ${want}`)
  }
  const raw = run('ffmpeg', '-v', 'error', '-i', mp4, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-')
  const pcm = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), beeps = []
  for (let i = 0, quiet = 0; i < pcm.length; i++) { if (Math.abs(pcm[i]) > .05) { if (!beeps.length || quiet > 9600) beeps.push(i / 48000); quiet = 0 } else quiet++ }
  assert.deepEqual(beeps.map((b) => b.toFixed(2)), ['1.00', '2.00', '3.00'])
  assert.ok(!readFileSync(mp4).includes('elst'), 'the file has an edit list, which YouTube and Instagram ask not to get')
}))

test('a canvas film has every frame too', () => filmed('canvas.html', () => {}))

test('--jump shows the same picture as playing up to it, and a .wav holds only the sound', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pagefilm-test-')), pagefilm = (...a) => run('node', here('../skills/make-html-film/scripts/pagefilm.mjs'), ...a)
  try {
    const [a, b] = ['a.jpg', 'b.jpg'].map((n) => join(dir, n)), wav = join(dir, 'a.wav')
    pagefilm('look', here('canvas.html'), '1', '3.5', '-o', a); pagefilm('look', here('canvas.html'), '1', '3.5', '--jump', '-o', b)
    assert.ok(readFileSync(a).equals(readFileSync(b)))
    pagefilm('render', here('clock.html'), '-o', wav, '--jump')
    assert.equal(run('ffmpeg', '-v', 'error', '-i', wav, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-').length, 4 * 48000 * 4)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the render turns the sound up without riding its volume', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pagefilm-test-')), wav = join(dir, 'a.wav')
  try {
    run('node', here('../skills/make-html-film/scripts/pagefilm.mjs'), 'render', here('balance.html'), '-o', wav)
    const raw = run('ffmpeg', '-v', 'error', '-i', wav, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'), pcm = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
    const level = (s) => { let e = 0; for (let i = 4800; i < 19200; i++) e += pcm[s * 48000 + i] ** 2; return 10 * Math.log10(e / 14400) }
    assert.ok(Math.abs(level(1) - level(10)) < .5, `the same quiet sound is ${level(1).toFixed(1)} dB before the loud part and ${level(10).toFixed(1)} after it`)
    assert.ok(Math.abs(level(6) - level(1) - 9.54) < .5, `the loud part is ${(level(6) - level(1)).toFixed(1)} dB above the quiet one, not 9.5`)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
