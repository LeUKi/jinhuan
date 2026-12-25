import assert from 'node:assert/strict'
import test from 'node:test'
import { rate, render, soundNames } from '../../public/chat-duel-sound.js'

test('牌局音效都算得出来，不破音、不拖沓，头尾不会“啪”一声', () => {
  assert.deepEqual(soundNames, ['card', 'draw', 'sha', 'shan', 'trick', 'hurt', 'heal', 'ask', 'turn', 'fall', 'win', 'lose'])
  for (const name of soundNames) {
    const wave = render(name)
    const peak = wave.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
    assert.ok(wave.every(Number.isFinite), name)
    assert.ok(peak > 0.6 && peak <= 0.7001, name + ' ' + peak)
    assert.ok(wave.length / rate <= 3, name)
    assert.ok(Math.abs(wave[0]) < 0.02 && Math.abs(wave.at(-1)) < 0.02, name)
    assert.deepEqual(render(name), wave, name)
  }
})
