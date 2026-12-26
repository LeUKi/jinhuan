// SPDX-License-Identifier: GPL-3.0-only
// 群聊牌局的背景音乐。曲子是给这里写的，全部用代码现算，没有录音，也没有取自任何游戏或唱片。
import { blank, drum, level, mix, pluck, rate, sweep } from '/chat-duel-sound.js'

const beat = 60 / 72
const bars = 24
export const musicLong = bars * 4 * beat
const pitch = (note) => 440 * 2 ** ((note - 69) / 12)
// 五声羽调（A C D E G）。每小节一行：[第几拍, 音高, 轻重]，音高 57 是中央 C 下面的 A。
// 旋律放在中央 C 上下，像古琴的中低弦，不去高处，免得尖。
const zither = [
  [[0, 57, 1], [1.5, 55, 0.6], [2, 52, 0.8]],
  [[0, 55, 0.8], [1, 57, 0.7], [2, 50, 0.8]],
  [[0, 52, 1], [1.5, 50, 0.6], [2, 48, 0.7], [3, 50, 0.6]],
  [[0, 57, 0.9], [1, 52, 0.4], [2, 57, 0.4]],
  [[0, 57, 1], [1, 60, 0.7], [2, 62, 0.9], [3.5, 60, 0.5]],
  [[0, 57, 0.9], [1.5, 55, 0.6], [2, 57, 0.7]],
  [[0, 55, 0.9], [1, 52, 0.7], [2, 50, 0.8], [3, 48, 0.6]],
  [[0, 50, 0.8], [2, 52, 0.8], [3, 57, 0.5]],
  [[0, 57, 0.5], [0.5, 52, 0.4], [1, 57, 0.4], [2, 60, 0.4], [3, 57, 0.3]],
  [[0, 55, 0.5], [0.5, 50, 0.4], [1, 55, 0.4], [2, 62, 0.4], [3, 55, 0.3]],
  [[0, 57, 0.5], [0.5, 52, 0.4], [1, 57, 0.4], [2, 64, 0.4], [3, 60, 0.3]],
  [[0, 50, 0.5], [0.5, 57, 0.4], [1, 62, 0.4], [2, 57, 0.4], [3, 50, 0.3]],
  [[0, 57, 0.5], [0.5, 52, 0.4], [1, 60, 0.4], [2, 57, 0.4], [3, 52, 0.3]],
  [[0, 55, 0.5], [0.5, 50, 0.4], [1, 55, 0.4], [2, 60, 0.4], [3, 55, 0.3]],
  [[0, 52, 0.5], [0.5, 59, 0.3], [1, 64, 0.4], [2, 55, 0.4], [3, 52, 0.3]],
  [[0, 57, 0.6], [2, 52, 0.4], [3, 55, 0.4]],
  [[0, 64, 1], [1.5, 62, 0.6], [2, 60, 0.8], [3, 62, 0.5]],
  [[0, 57, 0.9], [2, 60, 0.6], [2.5, 62, 0.6], [3, 64, 0.7]],
  [[0, 67, 0.9], [1.5, 64, 0.6], [2, 62, 0.8]],
  [[0, 64, 0.8], [1, 60, 0.6], [2, 57, 0.8]],
  [[0, 60, 0.9], [1.5, 57, 0.6], [2, 55, 0.8], [3, 52, 0.6]],
  [[0, 50, 0.8], [1, 52, 0.6], [2, 55, 0.8]],
  [[0, 52, 0.8], [1.5, 50, 0.5], [2, 48, 0.6], [3, 50, 0.5]],
  [[0, 57, 0.9], [2, 52, 0.4]],
]
const bass = [45, 43, 48, 45, 45, 45, 48, 50, 45, 43, 45, 38, 45, 43, 40, 45, 45, 45, 48, 45, 45, 50, 40, 45]
// 中段的箫：[从第几拍起, 音高, 几拍]。
const flute = [
  [32, 76, 3], [35, 74, 1], [36, 74, 2.5], [38.5, 72, 1.5], [40, 69, 3], [43, 72, 1], [44, 74, 3.5],
  [48, 76, 2], [50, 79, 2], [52, 74, 3], [55, 72, 1], [56, 67, 2.5], [58.5, 69, 1.5], [60, 69, 3.5],
]
// 拨弦的环只能是整数格，高音会偏；按差多少重新取样，把音调准。
export function tuned(freq, long, soft) {
  const size = Math.round(rate / freq)
  const step = (freq * (size - 0.5)) / rate
  const raw = pluck(freq, long * step + 0.01, soft)
  const out = blank(long)
  for (let i = 0; i < out.length; i++) {
    const at = i * step
    const k = Math.floor(at)
    out[i] = (raw[k] || 0) + ((raw[k + 1] || 0) - (raw[k] || 0)) * (at - k)
  }
  return out
}
// 丝弦：滤掉刺耳的高频，起音用十几毫秒推起来，像指肚拨的，不像指甲。
export function silk(freq, long, soft) {
  const out = tuned(freq, long, soft)
  const pass = 1 - Math.exp((-2 * Math.PI * Math.min(1100, 420 + freq * 2)) / rate)
  const rise = rate * 0.016
  let a = 0
  let b = 0
  for (let i = 0; i < out.length; i++) {
    a += pass * (out[i] - a)
    b += pass * (a - b)
    out[i] = b * (i < rise ? 0.5 - 0.5 * Math.cos((Math.PI * i) / rise) : 1)
  }
  return level(out, 0.6)
}
// 箫：基音带一点气声，起音慢，拖长后微微颤。
function breath(freq, long) {
  const out = blank(long)
  let turn = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    const shake = 1 + 0.005 * Math.sin(2 * Math.PI * 4.8 * t) * Math.min(1, Math.max(0, t - 0.5) * 2)
    turn += (2 * Math.PI * freq * shake) / rate
    const swell = Math.min(1, t / 0.14) * Math.min(1, (long - t) / 0.3)
    out[i] = (Math.sin(turn) + 0.22 * Math.sin(2 * turn) + 0.08 * Math.sin(3 * turn)) * swell
  }
  return mix(level(out, 0.6), sweep(Math.min(long, 0.4), freq * 2, freq * 2, 0.3, 0.3), 0, 0.06)
}
// 算完要零点几秒，分成一小段一小段，中间让页面先忙别的。尾音绕回开头，循环时听不出接缝。
export async function renderMusic(rest = () => {}) {
  const size = Math.round(rate * musicLong)
  const out = new Float32Array(size)
  const strings = new Map()
  const put = (part, at, volume) => {
    const from = Math.round(at * rate)
    for (let i = 0; i < part.length; i++) out[(from + i) % size] += part[i] * volume
  }
  const string = (note, long, soft) => {
    const key = note + '/' + long
    if (!strings.has(key)) strings.set(key, silk(pitch(note), long, soft))
    return strings.get(key)
  }
  for (let bar = 0; bar < bars; bar++) {
    const at = bar * 4 * beat
    put(string(bass[bar], 3.2, 1.2), at, 0.34)
    for (const [when, note, force] of zither[bar]) {
      put(string(note, 2.6, 1), at + when * beat, 0.4 * force)
      // 重音稍晚一点点再带一个更低的音，像轮指。E 往下五度，其余往下四度，都落在五声里。
      if (force === 1) put(string(note - (note % 12 === 4 ? 7 : 5), 2.6, 1), at + when * beat + 0.04, 0.12)
      await rest()
    }
    if (bar % 4 === 0) put(drum(92, 46, 0.9), at, 0.22)
    if (bar >= 16 && bar % 2) put(drum(110, 60, 0.4), at + 2 * beat, 0.12)
  }
  for (const [when, note, long] of flute) {
    put(breath(pitch(note), long * beat + 0.15), when * beat, 0.07)
    await rest()
  }
  // 两次很淡的回声，像在空屋子里。
  const dry = out.slice()
  for (const [late, volume] of [[0.31, 0.2], [0.53, 0.12]]) {
    const shift = Math.round(late * rate)
    for (let i = 0; i < size; i++) out[(i + shift) % size] += dry[i] * volume
    await rest()
  }
  let peak = 0
  for (const v of out) peak = Math.max(peak, Math.abs(v))
  for (let i = 0; i < size; i++) out[i] *= 0.7 / peak
  return out
}
