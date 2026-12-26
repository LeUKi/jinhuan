import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { rate } from '../../public/chat-duel-sound.js'

// 网页里按 /chat-duel-sound.js 引用，这里换成磁盘上的位置再载入。
const code = await readFile(new URL('../../public/chat-duel-music.js', import.meta.url), 'utf8')
const real = new URL('../../public/chat-duel-sound.js', import.meta.url).href
const { musicLong, renderMusic, silk, tuned } = await import('data:text/javascript,' + encodeURIComponent(code.replace('/chat-duel-sound.js', real)))

test('背景音乐长度对、不破音，循环接缝听不出来，每次算出来都一样', async () => {
  let rests = 0
  const wave = await renderMusic(() => { rests++ })
  assert.equal(wave.length, Math.round(musicLong * rate))
  assert.ok(wave.every(Number.isFinite))
  assert.ok(wave.reduce((max, v) => Math.max(max, Math.abs(v)), 0) <= 0.7001)
  assert.ok(Math.abs(wave[0] - wave.at(-1)) < 0.02)
  assert.ok(rests > 50)
  assert.deepEqual(await renderMusic(), wave)
})

test('拨弦的音高准', () => {
  for (const freq of [110, 220, 440, 659.26, 783.99]) {
    const wave = tuned(freq, 2.6, 1)
    const like = (lag) => {
      const k = Math.floor(lag)
      let sum = 0
      for (let i = 3200; i < 12000; i++) sum += wave[i] * (wave[i + k] * (1 - lag + k) + wave[i + k + 1] * (lag - k))
      return sum
    }
    const lag = (20 * rate) / freq
    // 往高或往低偏 6 音分，都不如正好的音高像。
    assert.ok(like(lag) > like(lag * 1.0035) && like(lag) > like(lag / 1.0035), String(freq))
  }
})

test('丝弦比原来的拨弦柔：高频少，起音慢', () => {
  // 相邻两点的落差占总能量的比例，高频越多越大。
  const edge = (wave) => wave.reduce((sum, v, i) => sum + (i ? (v - wave[i - 1]) ** 2 : 0), 0) / wave.reduce((sum, v) => sum + v * v, 0)
  for (const freq of [130.8, 220, 392]) {
    const [soft, bare] = [silk(freq, 2.6, 1), tuned(freq, 2.6, 1)]
    assert.ok(edge(soft) < edge(bare) * 0.5, String(freq))
    const start = (wave) => wave.slice(0, Math.round(rate * 0.004)).reduce((max, v) => Math.max(max, Math.abs(v)), 0)
    assert.ok(start(soft) < start(bare) * 0.5, String(freq))
  }
})
