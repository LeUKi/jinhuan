// SPDX-License-Identifier: GPL-3.0-only
import { standard } from '/chat-duel-standard.js'

const { rules, names, deck, color } = standard
const help = {
  wugu: '按座次依次从亮出的牌中挑选一张。',
  lebu: '放入对方判定区，回合开始时判定，非红桃跳过出牌。',
  shandian: '放入自己判定区。黑桃 2 至 9 受到 3 点伤害，否则传给下家。',
  chitu: '进攻坐骑 · 你到其他人的距离减一。',
  dawan: '进攻坐骑 · 你到其他人的距离减一。',
  zixin: '进攻坐骑 · 你到其他人的距离减一。',
  jueying: '防御坐骑 · 其他人到你的距离加一。',
  dilu: '防御坐骑 · 其他人到你的距离加一。',
  zhuahuang: '防御坐骑 · 其他人到你的距离加一。',
  bingliang: '放入对方判定区，回合开始时判定，非梅花跳过摸牌。',
  sha: '指定一人出闪，否则扣 1 点体力。每回合限一次。',
  shan: '响应杀或万箭齐发，抵消伤害。',
  tao: '橘（桃） · 自己回复 1 点体力，濒危时自动使用。',
  juedou: '目标先出杀，交替出杀，先停下的人失去 1 点体力。',
  nanman: '其他人分别出杀，否则扣 1 点体力。',
  wanjian: '其他人分别出闪，否则扣 1 点体力。',
  taoyuan: '场上每位受伤的玩家回复 1 点体力。',
  wuzhong: '从牌堆摸两张牌。',
  shunshou: '获得目标一张牌，距离限 1，可选装备、判定牌或背面手牌。',
  guohe: '弃掉目标一张牌，可选装备、判定牌或背面手牌。',
  wuxie: '抵消一张针对自己的锦囊对自己的效果。',
  renwang: '防具 · 黑色杀无效。',
  bagua: '防具 · 需要闪时自动判定，红色视为出闪。',
  zhuge: '武器 · 本回合出杀不限次数。',
  qinggang: '武器 · 出杀时无视目标防具。',
}
const equipmentSlots = ['weapon', 'armor', 'offense', 'defense']
function equipment(p) {
  return equipmentSlots.map((k) => p[k]).filter(Boolean)
}
const slots = {
  chitu: 'offense',
  dawan: 'offense',
  zixin: 'offense',
  jueying: 'defense',
  dilu: 'defense',
  zhuahuang: 'defense',
  bagua: 'armor',
  renwang: 'armor',
  zhuge: 'weapon',
  qinggang: 'weapon',
}
const suits = { spade: '♠', heart: '♥', diamond: '♦', club: '♣' }
const heroes = {
  孙尚香: {
    sex: 'female',
    hp: 3,
    skills: [
      { name: '枭姬', info: '当你失去装备区的牌后，摸两张牌。' },
      { name: '结姻', info: '出牌阶段限一次，弃两张手牌并选择一名已受伤的男性角色，你与其各回复 1 点体力。' },
    ],
  },
  赵云: {
    sex: 'male',
    hp: 4,
    skills: [
      { name: '龙胆', info: '你可以将【杀】当【闪】、【闪】当【杀】使用或打出。' },
    ],
  },
  周瑜: {
    sex: 'male',
    hp: 3,
    skills: [
      { name: '英姿', info: '摸牌阶段，你可以多摸一张牌。' },
      { name: '反间', info: '出牌阶段限一次，令一名其他角色猜花色后获得你一张手牌，猜错则受到 1 点伤害。' },
    ],
  },
  黄忠: {
    sex: 'male',
    hp: 4,
    skills: [
      { name: '烈弓', info: '你使用【杀】的距离可为此【杀】的点数。目标手牌数不大于你时不可响应，体力不小于你时伤害 +1。' },
    ],
  },
  徐晃: {
    sex: 'male',
    hp: 4,
    skills: [
      { name: '断粮', info: '你可将一张黑色基本牌或装备牌当【兵粮寸断】使用；目标手牌数不小于你时无距离限制。' },
      { name: '截辎', info: '锁定技，其他角色跳过摸牌阶段后，你摸一张牌。' },
    ],
  },
}
const skillNames = {
  jieyin: '结姻',
  fanjian: '反间',
  duanliang: '断粮',
}
const multi = ['wugu', 'taoyuan', 'nanman', 'wanjian']
const targeted = ['lebu', 'sha', 'juedou', 'shunshou', 'guohe', 'bingliang', 'jieyin', 'fanjian']

export function createDuelPanel({
  pane,
  chat,
  scroller,
  opener,
  toolsBtn,
  group,
  me,
  avatar,
  h,
  icon: glyph,
  sendOnEnter,
}) {
  const seats = [
    [me.name || me.username, '孙尚香'],
    ['阿七', '赵云'],
    ['青团', '周瑜'],
    ['阿鹿', '黄忠'],
    ['云雀', '徐晃'],
  ]
  const panel = h('section', {
    class: 'cm-duel',
    hidden: true,
    'aria-label': '群聊牌局',
  })
  // Only static markup here. Names and messages are always inserted as text.
  panel.innerHTML = `
 <div class="duel-head">
   <strong data-part="title"></strong>
   <button type="button" data-part="skills">技能</button>
   <button type="button" data-part="library"></button>
   <button type="button" data-part="back" class="cm-ibtn" aria-label="返回群聊" title="返回群聊"></button>
 </div>
 <div data-part="rooms" aria-label="本地模拟牌桌"></div>
 <div data-part="roster"></div>
 <div class="cm-scroll" data-part="feed" role="log" aria-label="牌局消息"></div>
 <div class="duel-row">
   <small data-part="hint" aria-live="polite"></small>
   <button type="button" data-part="send">出牌</button>
   <button type="button" data-part="pass"></button>
 </div>
 <div data-part="timer" role="timer" hidden>
   <span><i data-part="remaining"></i></span><b data-part="seconds"></b>
 </div>
 <div data-part="hand" aria-label="我的手牌"></div>
 <div data-part="targets"></div>
 <form class="cm-compose" data-part="chat">
   <textarea data-part="draft" rows="1" aria-label="牌桌发言" maxlength="300" placeholder="在模拟牌桌发言…"></textarea>
   <div class="cm-bar">
     <button type="button" class="cm-ibtn" data-part="at" aria-label="选择群友"></button>
     <span class="grow"></span><button type="submit" class="cm-ibtn" data-part="chatSend" aria-label="发送到模拟牌桌"></button>
   </div>
 </form>
<dialog data-part="talents">
<form method="dialog"><h3>本桌武将技能</h3><button>关闭</button></form>
<p>当前座位沿用标准包与风林火山原版技能。完整武将池与军争牌后续继续接入。</p>
<div data-part="abilities"></div>
</dialog>
<dialog data-part="roles">
<form method="dialog"><h3>五人身份场</h3><button style="margin-left:auto">取消</button></form>
<p>一主、一忠、两反、一内。选择自己的身份，其他座位随机分配，由模拟群友参与。</p>
<div data-part="rolesList"></div>
</dialog>
<dialog data-part="choice" aria-label="选择卡牌">
<h3 data-part="prompt"></h3><div data-part="pool"></div>
<button data-part="confirm" class="primary" disabled>确认</button>
</dialog>
<dialog data-part="guide">
<button data-part="close">关闭</button>
<h3>群聊牌局 · 24 种牌</h3>
<div data-part="samples">
<img src="/chat-duel/art/sha.png" alt="杀">
<img src="/chat-duel/art/ju.png" alt="橘（桃）">
<img src="/chat-duel/art/huogong.png" alt="火攻">
<img src="/chat-duel/art/shan.png" alt="闪">
</div>
<small>杀、闪、橘（桃）已入牌库。火攻为卡面预览。</small>
<p data-part="counts"></p>
<div data-part="catalog"></div>
<p data-part="detail"></p>
<p>首桌为三人练习，另开房间可选五人身份场。主公与忠臣消灭反贼和内奸获胜。主公阵亡时，若内奸是唯一幸存者则内奸获胜，否则反贼获胜。当前座位已接入对应原版技能。体力归零时有桃自动自救。</p>
<small>适配自 <a href="https://github.com/libnoname/noname/tree/9fae6c85849ceecbce4716f1a101d38a8370964d/apps/core/card/standard.js">无名杀标准包</a> · <a href="/chat-duel/GPL.txt">GPL-3.0</a> · <a href="/chat-duel-standard.js">规则源码</a> · <a href="/chat-duel.js">群聊源码</a><br>其余牌面图标来自 <a href="https://openmoji.org/">OpenMoji</a> 15.1 · <a href="/chat-duel/CC-BY-SA.txt">CC BY-SA 4.0</a></small>
</dialog>
`
  const parts = Object.fromEntries(
    [...panel.querySelectorAll('[data-part]')].map((item) => [
      item.dataset.part,
      item,
    ]),
  )
  const el = (key) => parts[key]
  el('chatSend').append(glyph('send'))
  el('at').append(glyph('at'))
  el('back').append(glyph('close'))
  el('back').onclick = () => close(true)
  sendOnEnter(el('draft'), () => el('chat').requestSubmit())
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.querySelector('dialog[open]')) {
      e.preventDefault()
      e.stopPropagation()
      close(true)
    }
  })
  pane.append(panel)
  let savedScroll = null
  let destroyed = false
  function layout() {
    if (panel.hidden) return
    const wide = pane.clientWidth >= 720
    if (!wide && savedScroll === null) savedScroll = scroller.scrollTop
    pane.classList.add('gr-open')
    pane.classList.toggle('gr-wide', wide)
    pane.style.setProperty(
      '--guess-w',
      Math.min(510, Math.round(pane.clientWidth * 0.47)) + 'px',
    )
    chat.inert = !wide
    if (wide) restoreScroll()
  }
  function restoreScroll() {
    if (savedScroll !== null) scroller.scrollTop = savedScroll
    savedScroll = null
  }
  const observer = new ResizeObserver(layout)
  function open() {
    if (destroyed || !panel.hidden) return
    panel.hidden = false
    opener.setAttribute('aria-expanded', 'true')
    layout()
    observer.observe(pane)
    if (!rooms.length) openRoom()
    else render()
    if (showChoice && !el('choice').open) el('choice').showModal()
    else el('back').focus({ preventScroll: true })
  }
  function close(focus = false) {
    if (panel.hidden) return
    stopTimer()
    observer.disconnect()
    for (const dialog of panel.querySelectorAll('dialog[open]')) dialog.close()
    panel.hidden = true
    chat.inert = false
    pane.classList.remove('gr-open', 'gr-wide')
    pane.style.removeProperty('--guess-w')
    restoreScroll()
    opener.setAttribute('aria-expanded', 'false')
    if (focus)
      (opener.getClientRects().length ? opener : toolsBtn).focus({
        preventScroll: true,
      })
  }
  function destroy() {
    destroyed = true
    close()
    if (room) room.ended = true
    panel.remove()
  }
  let showChoice = false
  const rooms = []
  let room
  function shuffle(cards) {
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[cards[i], cards[j]] = [cards[j], cards[i]]
    }
    return cards
  }
  function pull() {
    if (!room.pile.length) {
      room.pile = shuffle(room.discard.splice(0))
      note('弃牌堆重新洗入牌库')
    }
    return room.pile.pop()
  }
  function note(text) {
    room.messages.push({ text })
  }
  function playLog(from, card, targets) {
    room.messages.push({ from, card, targets })
  }
  function remove(player, card) {
    const index = player.hand.indexOf(card)
    if (index < 0) throw Error('牌已离手')
    player.hand.splice(index, 1)
  }
  function discard(player, card) {
    remove(player, card)
    room.discard.push(card)
  }
  function createPlayer([name, role], playerid) {
    const hero = heroes[role]
    return {
      name,
      role,
      playerid,
      sex: hero.sex,
      hp: hero.hp,
      maxHp: hero.hp,
      judge: [],
      identity: '',
      hand: [],
      weapon: null,
      armor: null,
      attacks: 0,
      usedSkill: {},
      isDamaged() {
        return this.hp < this.maxHp
      },
      isHealthy() {
        return this.hp === this.maxHp
      },
      draw(count) {
        for (let i = 0; i < count; i++) this.hand.push(pull())
      },
      recover() {
        if (this.hp < this.maxHp) {
          this.hp++
          note(this.name + ' 回复 1 点体力 · ' + this.hp + '/' + this.maxHp)
        }
      },
      damage(killer = room.source) {
        this.hp--
        note(this.name + ' 受到 1 点伤害 · ' + this.hp + '/' + this.maxHp)
        if (this.hp) return
        const peach = this.hand.find((c) => c.name === 'tao')
        if (peach) {
          discard(this, peach)
          playLog(this, peach, [this])
          this.recover()
          return
        }
        clearCards(this)
        note(this.name + ' 已离场 ' + this.identity)
        settle(this, killer)
      },
      respond(type, source) {
        return request(this, type, source)
      },
    }
  }
  function hero() {
    return room.players[0]
  }
  function alive() {
    return room.players.filter((p) => p.hp)
  }
  function clearCards(player) {
    room.discard.push(
      ...player.hand.splice(0),
      ...equipment(player),
      ...player.judge.splice(0),
    )
    for (const slot of equipmentSlots) player[slot] = null
  }
  function settle(dead, killer) {
    if (!room.identity) {
      if (!hero().hp || alive().length === 1) {
        room.ended = true
        note(hero().hp ? '你获胜了！' : '你已离场，本局结束')
      }
      return
    }
    const living = alive()
    let winner
    if (dead.identity === '主公')
      winner =
        living.length === 1 && living[0].identity === '内奸' ? '内奸' : '反贼'
    else if (living.every((p) => ['主公', '忠臣'].includes(p.identity)))
      winner = '主忠'
    if (winner) {
      room.ended = true
      note(
        winner +
          '获胜 · ' +
          room.players.map((p) => p.name + '是' + p.identity).join('，'),
      )
    } else if (killer?.hp && dead.identity === '反贼') {
      killer.draw(3)
      note(killer.name + ' 击败反贼，摸三张牌')
    } else if (killer?.identity === '主公' && dead.identity === '忠臣') {
      room.discard.push(...killer.hand.splice(0), ...equipment(killer))
      for (const slot of equipmentSlots) killer[slot] = null
      note('主公误伤忠臣，弃掉全部手牌和装备')
    }
  }
  function openRoom(identity = false, role = '随机') {
    if (room?.busy) return
    const demo = !rooms.length && !identity
    room = {
      name:
        (identity ? '五人身份' : group) + ' · ' + (rooms.length + 1) + ' 桌',
      identity,
      players: seats.slice(0, identity ? 5 : 3).map(createPlayer),
      pile: shuffle(deck.map(([suit, rank, name]) => ({ suit, rank, name }))),
      discard: [],
      messages: [],
      round: 1,
      turn: 0,
      playPhase: false,
      ended: false,
      busy: false,
      pending: null,
      draft: '',
      selected: null,
      target: null,
      picking: false,
      inspect: null,
    }
    rooms.push(room)
    if (identity) {
      const roles = shuffle(['主公', '忠臣', '反贼', '反贼', '内奸'])
      if (role !== '随机')
        roles.unshift(roles.splice(roles.indexOf(role), 1)[0])
      room.players.forEach((p, i) => {
        p.identity = roles[i]
      })
      const lord = room.players.find((p) => p.identity === '主公')
      lord.maxHp = lord.hp = lord.maxHp + 1
      room.turn = lord.playerid
      const goal = {
        主公: '消灭反贼和内奸',
        忠臣: '保护主公，消灭反贼和内奸',
        反贼: '击败主公',
        内奸: '成为唯一幸存者',
      }
      note(
        '你是' +
          hero().identity +
          ' · ' +
          goal[hero().identity] +
          ' · 主公 ' +
          lord.name +
          ' 先手',
      )
    }
    if (demo) {
      const hands = [
        [
          'sha',
          'shan',
          'tao',
          'guohe',
          'shunshou',
          'wuzhong',
          'juedou',
          'wugu',
        ],
        ['shan', 'sha', 'tao', 'sha'],
        ['sha', 'sha', 'guohe', 'wanjian'],
      ]
      const deal = (name) =>
        room.pile.splice(
          room.pile.findIndex((c) => c.name === name),
          1,
        )[0]
      room.players[1].weapon = deal('zhuge')
      room.players[1].armor = deal('bagua')
      room.players[1].judge.push(deal('lebu'))
      hands.forEach((hand, id) => {
        for (const name of hand) {
          const index = room.pile.findIndex((c) => c.name === name)
          room.players[id].hand.push(room.pile.splice(index, 1)[0])
        }
      })
    } else {
      for (const p of room.players) p.draw(4)
      if (!room.turn) hero().draw(2)
    }
    note(
      (identity ? '四' : '两') +
        '位模拟群友已入座 · ' +
        (demo ? '预设起手牌' : '随机发牌'),
    )
    if (demo)
      room.messages.push({
        from: room.players[1],
        text: '试试对我出过河拆桥，装备、判定牌和手牌都能选。',
      })
    if (room.turn) {
      run(() => advance(room.turn))
      return
    }
    room.lordStarted = true
    room.playPhase = true
    note('第 1 轮 · 你先出牌')
    render()
  }
  function viewed(card, asName) {
    return { ...card, name: asName, viewedAs: asName }
  }
  function shaLimit(player) {
    return player.weapon?.name === 'zhuge' ? Infinity : rules.sha.usable
  }
  function canSha(player, card) {
    return (
      player.attacks < shaLimit(player) &&
      alive().some((p) => canTarget(player, card, p))
    )
  }
  function nativeUse(player, card) {
    if (!card || !player.hp || room.ended) return false
    switch (card.name) {
      case 'shan':
      case 'wuxie':
        return false
      case 'sha':
        return canSha(player, card)
      case 'tao':
        return rules.tao.enable(card, player)
      case 'taoyuan':
        return alive().some((p) => p.isDamaged())
      case 'shandian':
        return !player.judge.some((c) => c.name === 'shandian')
      case 'lebu':
      case 'bingliang':
      case 'shunshou':
      case 'guohe':
        return alive().some((p) => canTarget(player, card, p))
      default:
        return true
    }
  }
  function canUse(player, card) {
    if (nativeUse(player, card)) return true
    if (player.role === '赵云' && card.name === 'shan')
      return canSha(player, viewed(card, 'sha'))
    return (
      canDuanliang(player, card) &&
      alive().some((p) => canTarget(player, viewed(card, 'bingliang'), p))
    )
  }
  function canDuanliang(player, card) {
    return (
      player.role === '徐晃' &&
      color(card) === 'black' &&
      (card.name === 'sha' ||
        card.name === 'shan' ||
        card.name === 'tao' ||
        slots[card.name])
    )
  }
  function canSkill(player, skill, target) {
    if (!player.hp || player.usedSkill[skill]) return false
    if (skill === 'jieyin') {
      if (player.role !== '孙尚香' || player.hand.length < 2) return false
      if (!target)
        return alive().some((p) => canSkill(player, skill, p))
      return (
        target.hp &&
        target !== player &&
        target.sex === 'male' &&
        target.isDamaged()
      )
    }
    if (skill === 'fanjian') {
      if (player.role !== '周瑜' || !player.hand.length) return false
      if (!target)
        return alive().some((p) => canSkill(player, skill, p))
      return target.hp && target !== player
    }
    return false
  }
  function distanceTo(player, target) {
    const circle = alive()
    const gap = Math.abs(circle.indexOf(player) - circle.indexOf(target))
    return Math.max(
      1,
      Math.min(gap, circle.length - gap) +
        Number(!!target.defense) -
        Number(!!player.offense),
    )
  }
  function canTarget(player, card, target) {
    if (!target.hp || player === target) return false
    if (card.name === 'jieyin' || card.name === 'fanjian')
      return canSkill(player, card.name, target)
    if (card.name === 'lebu')
      return !target.judge.some((c) => c.name === 'lebu')
    if (card.name === 'bingliang') {
      if (target.judge.some((c) => c.name === 'bingliang')) return false
      const distance = distanceTo(player, target)
      return distance <= 1 || target.hand.length >= player.hand.length
    }
    const distance = distanceTo(player, target)
    if (card.name === 'sha') {
      const range = player.weapon?.name === 'qinggang' ? 2 : 1
      if (distance <= range) return true
      return player.role === '黄忠' && distance <= card.rank
    }
    if (card.name === 'shunshou' && distance > 1) return false
    if (['shunshou', 'guohe'].includes(card.name))
      return Boolean(
        target.hand.length || equipment(target).length || target.judge.length,
      )
    return rules[card.name].filterTarget(card, player, target)
  }
  function ask(label, choices, skip) {
    return new Promise((resolve) => {
      room.pending = { label, choices, skip, resolve }
      render()
    })
  }
  function answer(card) {
    const pending = room.pending
    if (!pending || (card && !pending.choices.includes(card))) return
    room.pending = null
    stopTimer()
    pending.resolve(card)
  }
  async function request(player, type, source) {
    if (type === 'shan' && player.armor?.name === 'bagua' && !room.piercing) {
      const judge = pull()
      room.discard.push(judge)
      const success = rules.bagua.judge(judge) > 0
      note(
        player.name +
          ' 八卦阵判定 ' +
          face(judge) +
          ' · ' +
          (success ? '视为出闪' : '未生效'),
      )
      if (success) return { bool: true, result: 'shaned' }
    }
    const choices = player.hand.filter(
      (c) =>
        c.name === type ||
        (player.role === '赵云' &&
          ((type === 'shan' && c.name === 'sha') ||
            (type === 'sha' && c.name === 'shan'))),
    )
    if (!choices.length) return { bool: false }
    const card =
      player === hero()
        ? await ask(
            source.name + ' 出牌 · 请打出' + names[type],
            choices,
            '放弃',
          )
        : choices.find((c) => c.name === type) || choices[0]
    if (!card) return { bool: false }
    const converted = card.name !== type
    discard(player, card)
    playLog(player, converted ? viewed(card, type) : card, [source])
    if (converted) note(player.name + ' 发动「龙胆」，将【' + names[card.name] + '】当【' + names[type] + '】打出')
    return { bool: true, result: type === 'shan' ? 'shaned' : 'sha' }
  }
  function pickCard(prompt, groups, verb) {
    return new Promise((resolve) => {
      render()
      const dialog = el('choice')
      const pool = el('pool')
      const confirm = el('confirm')
      el('prompt').textContent = prompt
      pool.replaceChildren()
      confirm.disabled = true
      confirm.textContent = '请选择一张牌'
      dialog.oncancel = (e) => e.preventDefault()
      for (const [zone, cards, hidden] of groups) {
        if (!cards.length) continue
        pool.append(node('h4', zone + ' · ' + cards.length + ' 张'))
        cards.forEach((card, i) => {
          const label = hidden ? '手牌 ' + (i + 1) : names[card.name]
          const option = button('', () => {
            pool.querySelector('.picked')?.classList.remove('picked')
            option.classList.add('picked')
            confirm.disabled = false
            confirm.textContent = verb + '「' + label + '」'
            confirm.onclick = () => {
              confirm.disabled = true
              showChoice = false
              dialog.close()
              resolve(card)
            }
          })
          if (hidden) {
            option.className = 'back'
            option.textContent = label
          } else option.append(stamp(card))
          pool.append(option)
        })
      }
      showChoice = true
      if (!panel.hidden) dialog.showModal()
    })
  }
  async function takeCard(player, target, steal) {
    const hand = shuffle(target.hand.slice())
    const gear = equipment(target)
    const verb = steal ? '拿走' : '拆掉'
    const card =
      player === hero()
        ? await pickCard(
            names[steal ? 'shunshou' : 'guohe'] + ' · @' + target.name,
            [
              ['装备区', gear],
              ['判定区', target.judge],
              ['手牌 · 暗选', hand, true],
            ],
            verb,
          )
        : gear[0] || hand[0] || target.judge[0]
    const hidden = target.hand.includes(card)
    if (hidden) remove(target, card)
    else if (target.judge.includes(card))
      target.judge.splice(target.judge.indexOf(card), 1)
    else {
      target[slots[card.name]] = null
      xiaoji(target)
    }
    if (steal) player.hand.push(card)
    else room.discard.push(card)
    const label =
      steal && hidden
        ? '一张手牌'
        : '【' + face(card) + ' ' + names[card.viewedAs || card.name] + '】'
    note(player.name + ' ' + verb + '了 ' + target.name + ' 的' + label)
  }
  function orderedAfter(player) {
    const i = player.playerid
    return room.players
      .slice(i + 1)
      .concat(room.players.slice(0, i))
      .filter((p) => p.hp)
  }
  async function harvest(player) {
    const order = [player, ...orderedAfter(player)]
    const table = order.map(() => pull())
    for (const p of order) {
      if (p !== player && (await request(p, 'wuxie', player)).bool) continue
      const card =
        p === hero()
          ? await pickCard('五谷丰登', [['亮出的牌', table]], '获得')
          : table[0]
      table.splice(table.indexOf(card), 1)
      p.hand.push(card)
      note(p.name + ' 获得【' + names[card.name] + '】')
    }
    room.discard.push(...table)
  }
  async function judgment(player) {
    const skip = { play: false, draw: false }
    room.source = null
    for (const delayed of player.judge.slice().reverse()) {
      player.judge.splice(player.judge.indexOf(delayed), 1)
      const kind = delayed.viewedAs || delayed.name
      const lightning = kind === 'shandian'
      const supply = kind === 'bingliang'
      delete delayed.viewedAs
      const cancel = (await request(player, 'wuxie', player)).bool
      let pass = cancel
      if (!cancel) {
        const result = pull()
        room.discard.push(result)
        const hit =
          result.suit === 'spade' && result.rank >= 2 && result.rank <= 9
        pass = lightning
          ? !hit
          : supply
            ? result.suit === 'club'
            : result.suit === 'heart'
        const fail = lightning
          ? '受到 3 点伤害'
          : supply
            ? '跳过摸牌'
            : '跳过出牌'
        note(
          player.name +
            ' ' +
            names[kind] +
            ' 判定 ' +
            face(result) +
            ' · ' +
            (pass ? '未生效' : fail),
        )
      }
      const next =
        lightning &&
        pass &&
        orderedAfter(player).find(
          (p) => !p.judge.some((c) => c.name === 'shandian'),
        )
      if (next) {
        next.judge.push(delayed)
        note('闪电移至 ' + next.name)
      } else room.discard.push(delayed)
      if (!pass && lightning) {
        for (let n = 0; n < 3 && player.hp; n++) player.damage()
        if (!player.hp || room.ended) break
      } else if (!pass) {
        if (supply) skip.draw = true
        else skip.play = true
      }
    }
    if (skip.draw) {
      for (const other of alive()) {
        if (other.role === '徐晃' && other !== player) {
          other.draw(1)
          note(other.name + ' 发动「截辎」，摸一张牌')
        }
      }
    }
    return skip
  }
  async function use(player, card, target, asName) {
    const played = asName && asName !== card.name ? viewed(card, asName) : card
    await resolveCard(player, played, target, card)
  }
  function xiaoji(player) {
    if (player.role === '孙尚香' && player.hp) {
      player.draw(2)
      note(player.name + ' 发动「枭姬」，摸两张牌')
    }
  }
  async function resolveCard(player, card, target, raw = card) {
    room.source = player
    const key = card.name
    const targets = multi.includes(key)
      ? alive().filter(
          (p) => key === 'taoyuan' || key === 'wugu' || p !== player,
        )
      : [target || player]
    remove(player, raw)
    playLog(player, card, targets)
    if (card.viewedAs) note(player.name + ' 发动「' + (key === 'bingliang' ? '断粮' : '龙胆') + '」，将【' + names[raw.name] + '】当【' + names[key] + '】使用')
    if (key === 'wugu') {
      await harvest(player)
      room.discard.push(raw)
      return
    }
    if (key === 'lebu' || key === 'shandian' || key === 'bingliang') {
      if (raw.name !== key) raw.viewedAs = key
      targets[0].judge.push(raw)
      return
    }
    const slot = slots[key]
    if (slot) {
      if (player[slot]) {
        room.discard.push(player[slot])
        xiaoji(player)
      }
      player[slot] = raw
      return
    }
    if (key === 'sha') player.attacks++
    room.piercing = key === 'sha' && player.weapon?.name === 'qinggang'
    for (const victim of targets) {
      if (room.ended) break
      if (!victim.hp) continue
      if (
        key === 'sha' &&
        !room.piercing &&
        victim.armor?.name === 'renwang' &&
        rules.renwang.filter({ card })
      ) {
        note(victim.name + ' 的仁王盾挡下了黑杀')
        continue
      }
      if (victim !== player && key !== 'sha' && key !== 'taoyuan') {
        const counter = await request(victim, 'wuxie', player)
        if (counter.bool) continue
      }
      if (key === 'guohe' || key === 'shunshou')
        await takeCard(player, victim, key === 'shunshou')
      else {
        const event = { card, target: victim, extraDamage: 0 }
        if (key === 'sha' && player.role === '黄忠') {
          if (victim.hand.length <= player.hand.length + 1) event.directHit = true
          if (victim.hp >= player.hp) event.extraDamage = 1
          const extras = []
          if (event.directHit) extras.push('不可响应')
          if (event.extraDamage) extras.push('伤害+1')
          if (extras.length) note(player.name + ' 发动「烈弓」· ' + extras.join('、'))
        }
        if (event.directHit) {
          const hits = 1 + event.extraDamage
          for (let n = 0; n < hits && victim.hp; n++) victim.damage(player)
        } else {
          await rules[key].content(event, null, player)
          if (key === 'sha' && event.extraDamage && event.result?.bool) {
            for (let n = 0; n < event.extraDamage && victim.hp; n++)
              victim.damage(player)
          }
        }
      }
    }
    room.piercing = false
    room.discard.push(raw)
  }
  async function trim(player) {
    const count = player.hand.length - player.hp
    for (let i = 0; i < count; i++) {
      const card =
        player === hero()
          ? await ask(
              '弃牌阶段 · 还需弃 ' + (count - i) + ' 张',
              player.hand.slice(),
              '自动弃牌',
            )
          : null
      discard(player, card || player.hand.at(-1))
    }
    if (count > 0) note(player.name + ' 弃置 ' + count + ' 张牌')
  }
  async function botTurn(player) {
    room.turn = player.playerid
    player.attacks = 0
    player.usedSkill = {}
    const skip = await judgment(player)
    if (!player.hp || room.ended) return
    if (!skip.draw) {
      const extra = player.role === '周瑜' ? 1 : 0
      player.draw(2 + extra)
      note(
        player.name +
          ' 摸了' +
          (2 + extra) +
          '张牌' +
          (extra ? ' · 英姿' : ''),
      )
    } else note(player.name + ' 跳过摸牌')
    if (skip.play) return trim(player)
    const preferred = [
      'wugu',
      'lebu',
      'bingliang',
      'chitu',
      'zixin',
      'dawan',
      'dilu',
      'jueying',
      'zhuahuang',
      'shandian',
      'tao',
      'wuzhong',
      'zhuge',
      'qinggang',
      'bagua',
      'renwang',
      'sha',
      'shan',
      'nanman',
      'wanjian',
      'juedou',
      'shunshou',
      'guohe',
    ]
    for (let i = 0; i < 3 && !room.ended && player.hp; i++) {
      const card = preferred
        .map((name) =>
          player.hand.find((c) => c.name === name && canUse(player, c)),
        )
        .find(Boolean)
      if (!card) break
      let target = null
      if (targeted.includes(card.name)) {
        const options = alive().filter((p) => canTarget(player, card, p))
        if (room.identity) {
          const enemy = options.filter((p) => {
            if (player.identity === '反贼')
              return p.identity === '主公' || p.identity === '忠臣'
            if (player.identity === '忠臣' || player.identity === '主公')
              return ['反贼', '内奸'].includes(p.identity)
            return p.identity !== '主公' || alive().length === 2
          })
          target = enemy.find((p) => p.identity === '主公') || enemy[0]
          if (!target) break
        } else
          target =
            options.find((p) => p.playerid === (player.playerid + 1) % 3) ||
            options[0]
      }
      const asName =
        card.name === 'shan' && player.role === '赵云'
          ? 'sha'
          : canDuanliang(player, card) && card.name !== 'bingliang'
            ? 'bingliang'
            : null
      await use(player, card, target, asName)
      render()
      await new Promise((resolve) => setTimeout(resolve, 350))
    }
    await botSkills(player)
    if (!room.ended && player.hp) await trim(player)
  }
  async function botSkills(player) {
    if (!player.hp || room.ended) return
    if (canSkill(player, 'jieyin')) {
      const mate = alive().find((p) => canSkill(player, 'jieyin', p))
      if (mate) await jieyin(player, mate)
    }
    if (canSkill(player, 'fanjian')) {
      const options = alive().filter((p) => canSkill(player, 'fanjian', p))
      let target = options[0]
      if (room.identity) {
        target =
          options.find((p) =>
            player.identity === '反贼'
              ? p.identity === '主公' || p.identity === '忠臣'
              : player.identity === '内奸'
                ? p.identity !== '主公' || alive().length === 2
                : ['反贼', '内奸'].includes(p.identity),
          ) || target
      }
      if (target) await fanjian(player, target)
    }
  }
  async function jieyin(player, target) {
    for (let i = 0; i < 2; i++) {
      const card =
        player === hero()
          ? await ask(
              '结姻 · 弃置第 ' + (i + 1) + ' 张手牌',
              player.hand.slice(),
              '自动弃牌',
            )
          : player.hand[0]
      if (!player.hand.length) return
      discard(player, card || player.hand.at(-1))
    }
    player.usedSkill.jieyin = true
    note(player.name + ' 对 @' + target.name + ' 发动「结姻」')
    player.recover()
    target.recover()
  }
  async function fanjian(player, target) {
    const guess =
      target === hero()
        ? await ask(
            '反间 · 选择 ' + player.name + ' 手牌的花色',
            ['spade', 'heart', 'club', 'diamond'].map((suit) => ({
              name: 'fanjian',
              suit,
              rank: 0,
            })),
            '随机花色',
          )
        : null
    const suit = guess?.suit || ['spade', 'heart', 'club', 'diamond'][0]
    const card = player.hand[0]
    remove(player, card)
    target.hand.push(card)
    player.usedSkill.fanjian = true
    note(
      player.name +
        ' 对 @' +
        target.name +
        ' 发动「反间」· 猜 ' +
        suits[suit] +
        (card.suit === suit ? ' 猜对' : ' 猜错'),
    )
    if (card.suit !== suit) target.damage(player)
  }
  async function finishTurn() {
    await trim(hero())
    await advance(1)
  }
  async function advance(start) {
    const lord = room.players.find((p) => p.identity === '主公') || hero()
    let index = start
    while (!room.ended) {
      const current = room.players[index]
      if (current.hp) {
        if (current === lord) {
          if (room.lordStarted) room.round++
          room.lordStarted = true
        }
        room.turn = index
        if (current === hero()) {
          current.attacks = 0
          current.usedSkill = {}
          const skip = await judgment(current)
          if (room.ended) return
          if (current.hp) {
            if (!skip.draw) {
              const extra = current.role === '周瑜' ? 1 : 0
              current.draw(2 + extra)
              note(
                '第 ' +
                  room.round +
                  ' 轮 · 你摸了' +
                  (2 + extra) +
                  '张牌' +
                  (extra ? ' · 英姿' : ''),
              )
            } else note('第 ' + room.round + ' 轮 · 你跳过摸牌')
            if (!skip.play) {
              room.playPhase = true
              return
            }
            await trim(current)
          }
        } else {
          await botTurn(current)
          if (!hero().hp && !room.ended && index === room.players.length - 1) {
            render()
            await new Promise((resolve) => setTimeout(resolve, 400))
          }
        }
      }
      index = (index + 1) % room.players.length
    }
  }
  function identityRoom() {
    const dialog = el('roles')
    const options = el('rolesList')
    options.replaceChildren()
    for (const role of ['随机', '主公', '忠臣', '反贼', '内奸']) {
      options.append(
        button(role, () => {
          dialog.close()
          openRoom(true, role)
        }),
      )
    }
    dialog.showModal()
  }
  function resetChoice() {
    room.selected = room.target = room.inspect = room.rawCard = null
    room.picking = false
  }
  async function run(action) {
    if (destroyed || room.busy || room.ended) return
    room.busy = true
    resetChoice()
    render()
    try {
      await action()
    } finally {
      room.busy = false
      render()
    }
  }
  function node(tag, text = '', className = '') {
    const item = pane.ownerDocument.createElement(tag)
    item.textContent = text
    item.className = className
    return item
  }
  function button(label, action) {
    const item = node('button', label)
    item.type = 'button'
    item.onclick = action
    return item
  }
  function face(card) {
    return (
      suits[card.suit] +
      ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[card.rank] || card.rank)
    )
  }
  const illustrated = { sha: 'sha', shan: 'shan', tao: 'ju' }
  function icon(name) {
    const img = node('img')
    img.alt = ''
    img.src = illustrated[name]
      ? '/chat-duel/art/' + illustrated[name] + '.png'
      : '/chat-duel/icons/' + name + '.png'
    return img
  }
  function stamp(card) {
    const shown = card.viewedAs || card.name
    const item = node(
      'span',
      '',
      illustrated[shown] ? 'stamp illustrated' : 'stamp',
    )
    item.append(
      node('small', face(card), color(card)),
      icon(shown),
      node('b', names[shown]),
    )
    return item
  }
  function hearts(p) {
    return '♥'.repeat(p.hp) + '♡'.repeat(p.maxHp - p.hp)
  }
  function messageView(msg) {
    if (!msg.from) return node('div', msg.text, 'duel-note')
    const player = msg.from
    const mine = player === hero()
    const face = avatar(mine ? me.avatar : null, player.name, 34)
    const name = button(player.name, () => choose(player))
    name.className = 'cm-name'
    name.title = '@' + player.name
    const body = node(
      'div',
      msg.text || '',
      msg.card ? 'cm-text stk-only' : 'cm-text',
    )
    if (msg.card) {
      body.append(stamp(msg.card))
      const targets = msg.targets.filter((target) => target !== player)
      if (targets.length)
        body.append(
          node(
            'div',
            targets.map((target) => '@' + target.name).join(' '),
            'duel-aim',
          ),
        )
    }
    return h(
      'div',
      { class: 'cm-msg' + (mine ? ' mine' : '') },
      h('div', { class: 'cm-side' }, face),
      h(
        'div',
        { class: 'cm-main' },
        h(
          'div',
          { class: 'cm-head' },
          name,
          node('span', player.role, 'duel-general'),
          node('span', hearts(player), 'duel-hp'),
        ),
        body,
      ),
    )
  }
  function select(card) {
    if (room.pending) return answer(card)
    if (room.busy || room.ended) return
    const previous = room.inspect
    resetChoice()
    if (previous !== card) {
      room.inspect = card
      if (canUse(hero(), card)) {
        const asName = nativeUse(hero(), card)
          ? card.name
          : hero().role === '赵云' && card.name === 'shan'
            ? 'sha'
            : 'bingliang'
        room.selected = asName === card.name ? card : viewed(card, asName)
        room.rawCard = card
        room.picking = targeted.includes(room.selected.name)
      }
    }
    render()
  }
  function choose(p) {
    if (room.selected) {
      if (room.selected.name === 'jieyin' || room.selected.name === 'fanjian') {
        if (!canSkill(hero(), room.selected.name, p)) return
        room.target = p
        render()
        return
      }
      if (
        !targeted.includes(room.selected.name) &&
        room.selected.name !== 'jieyin' &&
        room.selected.name !== 'fanjian'
      )
        return
      if (
        targeted.includes(room.selected.name) &&
        !canTarget(hero(), room.selected, p)
      )
        return
      room.target = p
    } else room.draft += '@' + p.name + ' '
    room.picking = false
    render()
  }
  function render() {
    if (destroyed || panel.hidden) return
    panel.classList.toggle('my-turn', room.playPhase && hero().hp > 0 && !room.ended)
    const open = button('＋ 三人桌', () => openRoom())
    const identity = button('＋ 五人身份场', identityRoom)
    identity.disabled = room.busy
    open.disabled = room.busy
    el('rooms').replaceChildren(node('small', '模拟桌'), open, identity)
    for (const entry of rooms) {
      const tab = button(entry.name, () => {
        if (!room.busy) {
          room = entry
          render()
        }
      })
      tab.disabled = room.busy
      tab.setAttribute('aria-current', entry === room)
      el('rooms').append(tab)
      if (entry === room)
        el('rooms').scrollLeft =
          tab.offsetLeft + tab.offsetWidth - el('rooms').clientWidth
    }
    el('title').textContent = room.identity
      ? '第 ' + room.round + ' 轮 · 我是' + hero().identity
      : room.name
    el('library').textContent =
      '牌库 ' + room.pile.length + ' · 弃牌 ' + room.discard.length
    el('roster').replaceChildren()
    for (const p of room.players) {
      const seat = button('', () => choose(p))
      const lord = p.identity === '主公'
      const revealed = p === hero() || lord || !p.hp || room.ended
      const distance = p !== hero() && hero().hp && p.hp ? '距 ' + distanceTo(hero(), p) : ''
      const marker = p === hero() ? '自己' : distance
      const info = node('span', '', 'seat-info')
      if (lord) info.append(node('b', '♛ 主公', 'lord-badge'))
      else if (revealed && p.identity) info.append(node('b', p.identity))
      info.append(p.hp ? marker : '离场')
      seat.append(
        info,
        node('span', p.name),
        node('span', p.role, 'duel-general'),
        node('span', hearts(p), 'duel-hp'),
      )
      seat.append(node('em', heroes[p.role].skills.map((skill) => skill.name).join(' ')))
      const visible = [...equipment(p), ...p.judge]
        .filter(Boolean)
        .map((c) => names[c.viewedAs || c.name])
      seat.append(node('em', [p.hand.length + ' 张', ...visible].join(' · ')))
      if (p.playerid === room.turn && !room.ended) seat.className = 'active'
      if (room.selected)
        seat.disabled =
          room.selected.name === 'jieyin' || room.selected.name === 'fanjian'
            ? !canSkill(hero(), room.selected.name, p)
            : !targeted.includes(room.selected.name) ||
              !canTarget(hero(), room.selected, p)
      el('roster').append(seat)
    }
    const feed = el('feed')
    feed.replaceChildren(...room.messages.map(messageView))
    feed.scrollTop = feed.scrollHeight
    if (el('draft').value !== room.draft) el('draft').value = room.draft
    controls()
  }
  const actionSeconds = 30
  let timerId
  let timedAction
  function stopTimer() {
    clearInterval(timerId)
    timedAction = null
    el('timer').hidden = true
  }
  function updateTimer() {
    const action = room.pending || (room.playPhase && !room.busy && room)
    if (!action || room.ended || !hero().hp) return stopTimer()
    if (action === timedAction) return
    stopTimer()
    timedAction = action
    const timer = el('timer')
    timer.hidden = false
    timer.title = '超时自动' + el('pass').textContent
    let remaining = actionSeconds * 1000
    let last = performance.now()
    function tick() {
      const now = performance.now()
      if (!panel.querySelector('dialog[open]')) remaining -= now - last
      last = now
      if (remaining <= 0) {
        stopTimer()
        el('pass').click()
        return
      }
      const seconds = Math.ceil(remaining / 1000)
      timer.classList.toggle('urgent', seconds <= 5)
      el('seconds').textContent = seconds + ' 秒'
      el('remaining').style.transform = 'scaleX(' + remaining / (actionSeconds * 1000) + ')'
    }
    timerId = setInterval(tick, 200)
    tick()
  }
  function controls() {
    const { selected, target, pending, inspect } = room
    let hint =
      '第 ' + room.round + ' 轮 · 轮到你出牌 · 手牌 ' + hero().hand.length + ' 张'
    if (room.ended) hint = '本桌已结束'
    else if (pending) hint = pending.label
    else if (!hero().hp) hint = '已离场 · 观战中'
    else if (room.busy) hint = room.players[room.turn].name + ' 的回合 · 结算中'
    else if (inspect) {
      hint = help[inspect.name]
      if (inspect.name === 'sha' && !selected)
        hint =
          hero().attacks && hero().weapon?.name !== 'zhuge'
            ? '本轮已出杀，装备诸葛连弩可继续。'
            : '攻击范围内没有目标。'
      if (inspect.name === 'tao' && !selected)
        hint = '体力已满，橘（桃）可留作自救。'
      if (inspect.name === 'shan' && selected?.name === 'sha')
        hint = '龙胆 · 将【闪】当【杀】使用'
      if (selected?.name === 'bingliang' && inspect && inspect.name !== 'bingliang')
        hint = '断粮 · 将【' + names[inspect.name] + '】当【兵粮寸断】使用'
      if (!selected && !['shan', 'wuxie', 'sha', 'tao'].includes(inspect.name))
        hint = '暂无可用目标 · ' + hint
      if (target) hint = '@' + target.name + ' · ' + hint
    }
    el('hint').textContent = hint
    const pass = el('pass')
    pass.disabled = room.busy && !pending
    pass.textContent = room.ended ? '再开一桌' : pending?.skip || '结束出牌'
    updateTimer()
    el('hand').replaceChildren()
    if (pending?.choices?.[0]?.name === 'fanjian') {
      for (const choice of pending.choices) {
        const item = button(suits[choice.suit], () => answer(choice))
        el('hand').append(item)
      }
    } else {
      for (const card of hero().hand) {
        const item = button('', () => select(card))
        item.append(stamp(card))
        item.title = help[card.name]
        item.disabled =
          room.ended || (pending ? !pending.choices.includes(card) : room.busy)
        item.setAttribute('aria-pressed', card === inspect)
        el('hand').append(item)
      }
    }
    el('targets').replaceChildren()
    if (
      !pending &&
      !room.busy &&
      !room.ended &&
      room.playPhase &&
      inspect &&
      nativeUse(hero(), inspect) &&
      canDuanliang(hero(), inspect)
    ) {
      el('targets').append(
        button('当兵粮寸断', () => {
          room.selected = viewed(inspect, 'bingliang')
          room.rawCard = inspect
          room.picking = true
          controls()
        }),
      )
    }
    if (!pending && !room.busy && !room.ended && room.playPhase) {
      if (canSkill(hero(), 'jieyin'))
        el('targets').append(
          button('结姻', () => {
            room.selected = { name: 'jieyin' }
            room.picking = true
            room.inspect = null
            controls()
          }),
        )
      if (canSkill(hero(), 'fanjian'))
        el('targets').append(
          button('反间', () => {
            room.selected = { name: 'fanjian' }
            room.picking = true
            room.inspect = null
            controls()
          }),
        )
    }
    if (room.picking) {
      for (const p of room.players) {
        const option = button('@' + p.name + ' ' + p.hp + '/' + p.maxHp, () =>
          choose(p),
        )
        option.disabled = selected
          ? selected.name === 'jieyin' || selected.name === 'fanjian'
            ? !canSkill(hero(), selected.name, p)
            : !canTarget(hero(), selected, p)
          : false
        el('targets').append(option)
      }
    }
    const aimed =
      selected &&
      (targeted.includes(selected.name) ||
        selected.name === 'jieyin' ||
        selected.name === 'fanjian')
    el('at').hidden = !!selected && !aimed
    el('send').disabled = !selected || (aimed && !target)
    el('send').title = selected
      ? skillNames[selected.name] || '打出' + names[selected.name]
      : '请先选择手牌'
  }
  el('pass').onclick = () => {
    if (room.pending) return answer(null)
    if (room.ended) return room.identity ? identityRoom() : openRoom()
    room.playPhase = false
    run(finishTurn)
  }
  el('at').onclick = () => {
    room.picking = !room.picking
    controls()
  }
  el('draft').oninput = (event) => {
    room.draft = event.target.value
  }
  el('chat').onsubmit = (event) => {
    event.preventDefault()
    if (!room.draft.trim()) return
    room.messages.push({ from: hero(), text: room.draft.trim() })
    room.draft = ''
    render()
  }
  el('send').onclick = () => {
    const { selected, target, rawCard } = room
    if (selected?.name === 'jieyin' || selected?.name === 'fanjian') {
      if (!canSkill(hero(), selected.name, target)) return
      run(() =>
        selected.name === 'jieyin'
          ? jieyin(hero(), target)
          : fanjian(hero(), target),
      )
      return
    }
    const actual = rawCard || selected
    if (!canUse(hero(), actual)) return
    if (
      targeted.includes(selected.name) &&
      (!target || !canTarget(hero(), selected, target))
    )
      return
    run(() => use(hero(), actual, target, selected.name))
  }
  el('skills').onclick = () => {
    el('abilities').replaceChildren()
    for (const player of room.players) {
      for (const skill of heroes[player.role].skills) {
        el('abilities').append(
          node('p', player.role + ' · ' + skill.name + '：' + skill.info),
        )
      }
    }
    el('talents').showModal()
  }
  el('library').onclick = () => {
    const catalog = el('catalog')
    catalog.replaceChildren()
    el('counts').textContent =
      '共 ' +
      deck.length +
      ' 张 · 待摸 ' +
      room.pile.length +
      ' · 弃牌 ' +
      room.discard.length +
      ' · 以下为初始牌数'
    for (const [key, name] of Object.entries(names)) {
      const item = button(
        name + ' ×' + deck.filter((c) => c[2] === key).length,
        () => {
          el('detail').textContent = name + ' · ' + help[key]
          for (const other of catalog.children)
            other.setAttribute('aria-pressed', item === other)
        },
      )
      item.prepend(icon(key))
      catalog.append(item)
    }
    catalog.firstChild.click()
    el('guide').showModal()
  }
  el('close').onclick = () => el('guide').close()
  return { open, close, destroy }
}
