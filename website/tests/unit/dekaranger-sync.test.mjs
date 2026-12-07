import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { installDekarangerSync } from '../../public/dekaranger-sync.js'

// These tests exercise clock/event behavior, not browser rendering or CSS layout.
class Events {
  listeners = new Map()
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set())
    this.listeners.get(type).add(fn)
  }
  removeEventListener(type, fn) { this.listeners.get(type)?.delete(fn) }
  emit(type, props = {}) { for (const fn of this.listeners.get(type) || []) fn({ type, ...props }) }
}

function fixture() {
  const doc = new Events(), win = new Events(), reduced = new Events(), observers = new Set()
  const notify = record => { for (const observer of observers) observer.callback([record]) }
  class Element extends Events {
    nodeType = 1
    ownerDocument = doc
    children = []
    attributes = new Map()
    dataset = {}
    isConnected = true
    constructor(tag = 'span', classes = '') {
      super()
      this.tag = tag
      this.classes = new Set(classes.split(/\s+/).filter(Boolean))
      this.classList = { contains: value => this.classes.has(value), [Symbol.iterator]: () => this.classes.values() }
    }
    matches(selector) {
      return selector.split(',').some(s => {
        s = s.trim()
        if (s.startsWith('.')) return this.classes.has(s.slice(1))
        if (s === 'link[rel~="stylesheet"]') return this.tag === 'link' && this.rel === 'stylesheet'
        if (s === 'link[data-community-css]') return this.tag === 'link' && this.attributes.has('data-community-css')
        return s === this.tag
      })
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null }
    querySelectorAll(selector) { return this.children.flatMap(child => [child, ...child.querySelectorAll(selector)]).filter(child => child.matches(selector)) }
    contains(node) { return node === this || this.children.some(child => child.contains(node)) }
    closest(selector) {
      if (selector.includes('[hidden]') && this.hasAttribute('hidden')) return this
      return this.parentElement?.closest(selector) || null
    }
    append(...children) {
      for (const child of children) child.parentElement = this
      this.children.push(...children)
      notify({ type: 'childList', target: this, addedNodes: children, removedNodes: [] })
    }
    remove() {
      this.isConnected = false
      this.parentElement.children = this.parentElement.children.filter(child => child !== this)
      notify({ type: 'childList', target: this.parentElement, addedNodes: [], removedNodes: [this] })
    }
    setAttribute(name, value) { this.attributes.set(name, value) }
    hasAttribute(name) { return this.attributes.has(name) }
    getAttribute(name) { return name === 'href' ? this.href : this.attributes.get(name) }
  }
  doc.nodeType = 9
  doc.hidden = false
  doc.timeline = { currentTime: 100 }
  doc.defaultView = win
  doc.documentElement = new Element('html')
  doc.head = new Element('head')
  doc.body = new Element('body')
  doc.documentElement.children.push(doc.head, doc.body)
  doc.createElement = tag => new Element(tag)
  doc.querySelectorAll = selector => doc.documentElement.querySelectorAll(selector)
  doc.getElementById = id => doc.documentElement.querySelectorAll('style').find(el => el.id === id)
  const animations = []
  doc.getAnimations = () => animations.filter(a => (a.effect.target.element || a.effect.target).isConnected)
  reduced.matches = false
  win.matchMedia = () => reduced
  win.queueMicrotask = queueMicrotask
  win.MutationObserver = class {
    constructor(callback) { this.callback = callback }
    observe() { observers.add(this) }
    disconnect() { observers.delete(this) }
  }
  class Animation {
    playbackRate = 1
    playState = 'running'
    plays = 0
    pauses = 0
    constructor(kind, { id = 'dekaranger-oath', targetId = id, pseudo = false, parent = doc.body } = {}) {
      const el = new Element('span', `cskin-${kind} cskin-${kind}-${targetId}`)
      parent.append(el)
      this.element = el
      this.effect = { target: pseudo ? { element: el } : el }
      this.animationName = `skin-${id}-${kind}-palette`
      this.startTime = doc.timeline.currentTime
      this.hold = 0
      this.ready = Promise.resolve(this)
      animations.push(this)
    }
    get currentTime() { return this.playState === 'paused' ? this.hold : (doc.timeline.currentTime - this.startTime) * this.playbackRate }
    set currentTime(value) { this.hold = value; if (this.playState === 'running') this.startTime = doc.timeline.currentTime - value }
    play() { const time = this.currentTime; this.playState = 'running'; this.startTime = doc.timeline.currentTime - time; this.plays++ }
    pause() { this.hold = this.currentTime; this.playState = 'paused'; this.pauses++ }
  }
  const advance = ms => { doc.timeline.currentTime += ms }
  const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve() }
  const flag = (key, value) => {
    doc.documentElement.dataset[key] = value
    notify({ type: 'attributes', target: doc.documentElement, addedNodes: [], removedNodes: [] })
  }
  return { doc, win, reduced, observers, Animation, animations, Element, advance, flush, flag, notify }
}

test('all five components, pseudo-elements and late messages share one current phase', async () => {
  const f = fixture()
  const initial = ['bubble', 'title', 'badge', 'reply', 'frame'].map(kind => new f.Animation(kind, { pseudo: kind === 'badge' }))
  const sync = installDekarangerSync({ root: f.doc })
  assert.equal(installDekarangerSync({ root: f.doc }), sync)
  f.advance(5800)
  const late = new f.Animation('bubble')
  await f.flush()
  for (const a of [...initial, late]) assert.equal(a.currentTime, 5800)
  assert.equal(sync.now(), 5800)
  sync.destroy()
})

test('pause and seek stay frozen through late insertion, ready, style load and long elapsed time', async () => {
  const f = fixture(), existing = new f.Animation('bubble')
  const sync = installDekarangerSync({ root: f.doc })
  sync.pause()
  sync.seek(5800)
  f.advance(40000)
  const late = new f.Animation('title', { pseudo: true })
  await f.flush()
  const link = new f.Element('link'); link.rel = 'stylesheet'
  f.doc.emit('load', { target: link })
  f.doc.emit('animationstart', { animationName: late.animationName })
  await f.flush()
  f.advance(40000)
  for (const a of [existing, late]) { assert.equal(a.currentTime, 5800); assert.equal(a.playState, 'paused') }
  assert.equal(sync.now(), 5800)
  sync.resume()
  f.advance(200)
  for (const a of [existing, late]) assert.equal(a.currentTime, 6000)
  sync.destroy()
})

test('host pause preferences cover badge, frame and reply as well as bubble/title', async () => {
  const f = fixture(), animations = ['bubble', 'title', 'badge', 'reply', 'frame'].map(kind => new f.Animation(kind))
  const sync = installDekarangerSync({ root: f.doc })
  f.advance(4800)
  f.flag('bubbleMotion', 'pause')
  await f.flush()
  f.advance(18000)
  for (const a of animations) assert.equal(a.currentTime, 4800)
  f.flag('bubbleMotion', 'play')
  await f.flush()
  f.advance(200)
  for (const a of animations) assert.equal(a.currentTime, 5000)
  sync.destroy()
})

test('reduced motion uses the first frame and resumes the logical frozen phase', async () => {
  const f = fixture(), a = new f.Animation('frame')
  const sync = installDekarangerSync({ root: f.doc })
  f.advance(9300)
  f.reduced.matches = true; f.reduced.emit('change')
  f.advance(20000)
  assert.equal(a.currentTime, 0)
  assert.equal(a.playState, 'paused')
  assert.equal(sync.now(), 9300)
  f.reduced.matches = false; f.reduced.emit('change')
  await f.flush()
  f.advance(100)
  assert.equal(a.currentTime, 9400)
  sync.destroy()
})

test('visibility and pagehide/page show exclude hidden elapsed time', () => {
  const f = fixture(), a = new f.Animation('bubble')
  const sync = installDekarangerSync({ root: f.doc })
  f.advance(400)
  f.doc.hidden = true; f.doc.emit('visibilitychange')
  f.advance(5000)
  f.doc.hidden = false; f.doc.emit('visibilitychange')
  assert.equal(a.currentTime, 400)
  f.advance(100)
  f.win.emit('pagehide'); f.advance(10000); f.win.emit('pageshow')
  assert.equal(a.currentTime, 500)
  sync.destroy()
})

test('unrelated skins, mismatched classes and elements outside the chosen root are untouched', async () => {
  const f = fixture(), root = new f.Element('section')
  f.doc.body.append(root)
  const own = new f.Animation('bubble', { parent: root })
  const others = [new f.Animation('bubble', { id: 'other-skin', parent: root }), new f.Animation('badge', { targetId: 'other-skin', parent: root }), new f.Animation('bubble')]
  const sync = installDekarangerSync({ root })
  sync.pause(); sync.seek(7000)
  await f.flush()
  assert.equal(own.currentTime, 7000)
  for (const a of others) { assert.equal(a.plays, 0); assert.equal(a.pauses, 0) }
  sync.destroy()
})

test('destroy unregisters observers and stops affecting new messages', async () => {
  const f = fixture()
  const sync = installDekarangerSync({ root: f.doc })
  sync.pause(); sync.seek(5800); sync.destroy()
  const late = new f.Animation('bubble')
  await f.flush()
  assert.equal(f.observers.size, 0)
  assert.equal(late.pauses, 0)
  assert.throws(() => installDekarangerSync({ root: {} }), /live Document/)
})

test('seek rejects invalid values and replay starts new preview elements at zero', async () => {
  const f = fixture(), a = new f.Animation('bubble')
  const sync = installDekarangerSync({ root: f.doc })
  for (const value of [-1, Infinity, NaN, '12']) assert.throws(() => sync.seek(value), TypeError)
  f.advance(14000)
  sync.seek(0)
  a.element.remove()
  const rebuilt = new f.Animation('bubble')
  await f.flush()
  assert.equal(rebuilt.currentTime, 0)
  f.advance(800)
  assert.equal(rebuilt.currentTime, 800)
  sync.destroy()
})

const skin = { id: 'dekaranger-oath', name: '刑事连者', components: { badge: { type: 'text/css', sha256: 'a'.repeat(64) } } }
const catalogResponse = () => ({ ok: true, json: async () => ({ entries: [skin] }) })

function loadStyles(fetch = async () => catalogResponse()) {
  const source = readFileSync(new URL('../../public/community-skins.js', import.meta.url), 'utf8')
    .replace(/^import .*\n/, '').replace(/^export /gm, '')
  const host = fixture()
  const context = vm.createContext({ installDekarangerSync, document: host.doc, location: { hostname: 'localhost' }, fetch, AbortSignal, console })
  vm.runInContext(source, context)
  return context
}

test('preview installs a reusable timeline, drops it when switching skin, and supports documents without WAAPI', async () => {
  const { installCommunitySkinStyles: install } = loadStyles()
  const f = fixture(), a = new f.Animation('badge')
  const sync = install(f.doc, [skin])
  assert.equal(install(f.doc, [skin]), sync)
  assert.equal(f.doc.querySelectorAll('link[data-community-css]').length, 1)
  sync.pause(); sync.seek(5800); f.advance(5000)
  assert.equal(a.currentTime, 5800)
  assert.equal(install(f.doc, [{ ...skin, id: 'other-skin' }]), null)
  assert.equal(f.observers.size, 0)
  f.doc.getAnimations = undefined
  assert.equal(install(f.doc, [skin]), null)
  assert.equal(f.doc.querySelectorAll('link[data-community-css]').length, 1)
  await f.flush()
})

test('popup sync starts only for visible published pieces, and ignores catalog results after close', async () => {
  for (const closeEarly of [false, true]) {
    let respond
    const request = new Promise(resolve => { respond = resolve })
    const loader = loadStyles(() => request)
    const f = fixture(), hidden = new f.Element()
    hidden.setAttribute('hidden', '')
    f.doc.body.append(hidden)
    new f.Animation('badge', { parent: hidden })
    const stop = loader.observeCommunitySkinDocument(f.doc)
    assert.equal(f.observers.size, 1)
    if (closeEarly) stop()
    respond(catalogResponse())
    await loader.loadCommunitySkins()
    assert.equal(f.doc.querySelectorAll('link[data-community-css]').length, 0)
    const first = new f.Animation('badge')
    await f.flush()
    f.advance(900)
    const late = new f.Animation('badge')
    await f.flush()
    assert.equal(late.currentTime, closeEarly ? 0 : first.currentTime)
    assert.equal(f.observers.size, closeEarly ? 0 : 2)
    stop(); stop()
    assert.equal(f.observers.size, 0)
  }
})

test('a new popup immediately synchronizes cached styles after a catalog refresh fails', async () => {
  let offline = false
  const loader = loadStyles(async () => {
    if (offline) throw Error('offline fixture')
    return catalogResponse()
  })
  await loader.loadCommunitySkins()
  offline = true
  await assert.rejects(loader.loadCommunitySkins(true), /offline fixture/)
  const f = fixture(), first = new f.Animation('badge')
  const stop = loader.observeCommunitySkinDocument(f.doc)
  f.advance(1000)
  const late = new f.Animation('badge')
  await f.flush()
  assert.equal(first.currentTime, 1000)
  assert.equal(late.currentTime, first.currentTime)
  assert.equal(f.doc.querySelectorAll('link[data-community-css]').length, 1)
  stop()
  assert.equal(f.observers.size, 0)
})
