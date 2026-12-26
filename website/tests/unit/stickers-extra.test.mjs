import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const at = (path) => new URL('../../' + path, import.meta.url)
const packs = JSON.parse(readFileSync(at('public/stickers/extra-packs.json'), 'utf8'))

test('随源码走的表情包：清单、图片和服务端名单一致', () => {
  const listed = readFileSync(at('src/stickers-extra.ts'), 'utf8').match(/"[a-z]+:[a-z0-9_]+"/g).map((one) => one.slice(1, -1)).sort()
  const tokens = []
  for (const pack of packs) {
    assert.match(pack.key, /^[a-z]+$/)
    for (const name of pack.items) {
      assert.match(name, /^[a-z0-9_]+$/)
      assert.ok(existsSync(at(`public/stickers/${pack.key}/${name}.${pack.ext}`)), `${pack.key}/${name} 缺图`)
      tokens.push(pack.key + ':' + name)
    }
  }
  assert.deepEqual(tokens.sort(), listed)
  assert.equal(new Set(tokens).size, tokens.length)
})
