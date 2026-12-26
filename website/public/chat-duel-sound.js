// SPDX-License-Identifier: GPL-3.0-only
// 群聊牌局的音效。全部用代码现算，没有录音，也没有取自任何游戏的素材。
const RATE = 32000
export const blank = (long) => new Float32Array(Math.ceil(RATE * long))
// 固定的噪声，同一个音效每次听起来都一样。
function noise(seed = 1) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 1073741823.5 - 1
}
export function mix(out, part, at = 0, volume = 1) {
  const from = Math.round(at * RATE)
  for (let i = 0; i < part.length && from + i < out.length; i++) out[from + i] += part[i] * volume
  return out
}
// 拨弦：一小段噪声在环里打转，像古琴、琵琶。soft 越大越闷。
export function pluck(freq, long, soft = 0.5) {
  const out = blank(long)
  const size = Math.round(RATE / freq)
  const rand = noise(Math.round(freq))
  const ring = Float32Array.from({ length: size }, rand)
  for (let k = 0; k < soft * 6; k++) for (let i = 0; i < size; i++) ring[i] = (ring[i] + ring[(i + 1) % size]) / 2
  // 去掉直流，否则余音里会有闷响。
  const mean = ring.reduce((sum, v) => sum + v, 0) / size
  for (let i = 0; i < size; i++) ring[i] -= mean
  const keep = Math.exp(Math.log(0.002) / (freq * long))
  for (let i = 0; i < out.length; i++) {
    const at = i % size
    out[i] = ring[at]
    ring[at] = keep * (ring[at] * 0.5 + ring[(at + 1) % size] * 0.5)
  }
  return level(out, 0.6)
}
// 掠过的风声：噪声过一个会移动的带通。
export function sweep(long, from, to, narrow = 0.5, peak = 0.5, seed = 7) {
  const out = blank(long)
  const rand = noise(seed)
  let low = 0
  let band = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / out.length
    const f = 2 * Math.sin((Math.PI * from * (to / from) ** t) / RATE)
    low += f * band
    band += f * (rand() - low - narrow * band)
    out[i] = band * (t < peak ? t / peak : ((1 - t) / (1 - peak)) ** 2)
  }
  return level(out, 0.6)
}
// 一组不成倍数的泛音，听起来是金属。
function metal(base, long, parts = [1, 1.51, 2.27, 2.93, 4.11]) {
  const out = blank(long)
  parts.forEach((ratio, k) => {
    for (let i = 0; i < out.length; i++) out[i] += (Math.sin((2 * Math.PI * base * ratio * i) / RATE) * Math.exp((-i / RATE) * (5 + k * 5) * (0.6 / long))) / (k + 1)
  })
  return level(out, 0.6)
}
export function drum(from, to, long) {
  const out = blank(long)
  let turn = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE
    turn += (2 * Math.PI * (to + (from - to) * Math.exp(-t * 28))) / RATE
    out[i] = Math.sin(turn) * Math.exp((-t * 5) / long)
  }
  return level(out, 0.8)
}
export function level(out, peak) {
  let max = 0
  for (const v of out) max = Math.max(max, Math.abs(v))
  // 头尾各留几毫秒渐变，免得“啪”一声。
  const edge = RATE * 0.003
  for (let i = 0; i < out.length; i++) out[i] *= (peak / (max || 1)) * Math.min(1, i / edge, (out.length - i) / (edge * 4))
  return out
}
const song = (notes, step, long, soft) => notes.reduce((out, freq, i) => mix(out, pluck(freq, long, soft), i * step, 0.6), blank(notes.length * step + long))
const recipes = {
  card: () => mix(mix(blank(0.16), sweep(0.09, 5200, 2400, 0.7, 0.15)), drum(210, 120, 0.09), 0.04, 0.35),
  draw: () => mix(mix(blank(0.3), sweep(0.1, 2600, 5200, 0.7, 0.6, 3)), sweep(0.1, 2900, 5600, 0.7, 0.6, 5), 0.12, 0.9),
  sha: () => mix(mix(mix(blank(0.65), sweep(0.17, 900, 5600, 0.45, 0.8)), metal(1480, 0.5), 0.12, 0.5), drum(190, 80, 0.16), 0.12, 0.6),
  shan: () => mix(mix(blank(0.42), sweep(0.26, 700, 3400, 0.35, 0.4, 11)), sweep(0.2, 3000, 900, 0.4, 0.2, 13), 0.17, 0.45),
  trick: () => mix(song([392, 587], 0.09, 0.7, 0.4), sweep(0.18, 3200, 6200, 0.6, 0.3), 0, 0.18),
  hurt: () => mix(mix(blank(0.4), drum(170, 52, 0.32)), sweep(0.13, 1500, 420, 0.8, 0.1), 0, 0.6),
  heal: () => song([587, 784, 1175], 0.1, 0.8, 0.9),
  ask: () => mix(mix(blank(0.3), metal(880, 0.09, [1, 2.7])), metal(1100, 0.09, [1, 2.7]), 0.12, 0.8),
  turn: () => song([294, 440, 587], 0.11, 1, 0.6),
  fall: () => mix(mix(mix(blank(1.5), drum(120, 42, 0.7)), drum(110, 40, 0.8), 0.28, 0.8), metal(196, 1.2, [1, 1.48, 2.1, 2.7]), 0.05, 0.3),
  win: () => mix(song([392, 440, 587, 659, 784, 1175], 0.13, 1.4, 0.5), drum(150, 60, 0.4), 0.65, 0.6),
  lose: () => song([440, 392, 330, 294, 220], 0.24, 1.5, 1),
}
export const soundNames = Object.keys(recipes)
export const rate = RATE
export const render = (name) => level(recipes[name](), 0.7)
