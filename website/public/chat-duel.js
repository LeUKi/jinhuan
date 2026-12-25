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
const targeted = ['lebu', 'sha', 'juedou', 'shunshou', 'guohe']
const talents = {
  孙尚香: { name: '巧弦', trigger: '两张不同颜色的牌', matches: (a, b) => color(a) !== color(b) },
  赵云: { name: '连锋', trigger: '两张点数递增的牌', matches: (a, b) => a.rank < b.rank },
  周瑜: { name: '和鸣', trigger: '两张相同颜色的牌', matches: (a, b) => color(a) === color(b) },
  黄忠: { name: '落雁', trigger: '两张点数递减的牌', matches: (a, b) => a.rank > b.rank },
  徐晃: { name: '列阵', trigger: '两张相同花色的牌', matches: (a, b) => a.suit === b.suit },
}
const multi = ['wugu', 'taoyuan', 'nanman', 'wanjian']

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
<form method="dialog"><h3>原创武将技能</h3><button>关闭</button></form>
<label><input type="checkbox" data-part="enabled"> 本桌启用原创技能</label>
<p>自己的出牌阶段连续使用符合条件的两张牌，自动摸一张。每人每回合限一次。A 最小，K 最大。</p>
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
<p>首桌为三人练习，另开房间可选五人身份场。主公与忠臣消灭反贼和内奸获胜。主公阵亡时，若内奸是唯一幸存者则内奸获胜，否则反贼获胜。每回合摸两张，回合结束按当前体力值留牌。体力归零时有桃自动自救。</p>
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
    return {
      name,
      role,
      playerid,
      hp: 4,
      maxHp: 4,
      judge: [],
      identity: '',
      hand: [],
      weapon: null,
      armor: null,
      attacks: 0,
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
      talentsEnabled: false,
      previousCard: null,
      talentUsed: false,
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
      lord.maxHp = lord.hp = 5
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
  function canUse(player, card) {
    if (!card || !player.hp || room.ended) return false
    switch (card.name) {
      case 'shan':
      case 'wuxie':
        return false
      case 'sha':
        return (
          alive().some((p) => canTarget(player, card, p)) &&
          player.attacks <
            (player.weapon?.name === 'zhuge'
              ? rules.zhuge.cardUsable(card)
              : rules.sha.usable)
        )
      case 'tao':
        return rules.tao.enable(card, player)
      case 'taoyuan':
        return alive().some((p) => p.isDamaged())
      case 'shandian':
        return !player.judge.some((c) => c.name === 'shandian')
      case 'lebu':
      case 'shunshou':
      case 'guohe':
        return alive().some((p) => canTarget(player, card, p))
      default:
        return true
    }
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
    if (card.name === 'lebu')
      return !target.judge.some((c) => c.name === 'lebu')
    const distance = distanceTo(player, target)
    if (card.name === 'sha')
      return distance <= (player.weapon?.name === 'qinggang' ? 2 : 1)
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
    const choices = player.hand.filter((c) => c.name === type)
    if (!choices.length) return { bool: false }
    const card =
      player === hero()
        ? await ask(
            source.name + ' 出牌 · 请打出' + names[type],
            choices,
            '放弃',
          )
        : choices[0]
    if (!card) return { bool: false }
    discard(player, card)
    playLog(player, card, [source])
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
    else target[slots[card.name]] = null
    if (steal) player.hand.push(card)
    else room.discard.push(card)
    const label =
      steal && hidden
        ? '一张手牌'
        : '【' + face(card) + ' ' + names[card.name] + '】'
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
    let skip = false
    room.source = null
    for (const delayed of player.judge.slice().reverse()) {
      player.judge.splice(player.judge.indexOf(delayed), 1)
      const lightning = delayed.name === 'shandian'
      const cancel = (await request(player, 'wuxie', player)).bool
      let pass = cancel
      if (!cancel) {
        const result = pull()
        room.discard.push(result)
        const hit =
          result.suit === 'spade' && result.rank >= 2 && result.rank <= 9
        pass = lightning ? !hit : result.suit === 'heart'
        note(
          player.name +
            ' ' +
            names[delayed.name] +
            ' 判定 ' +
            face(result) +
            ' · ' +
            (pass ? '未生效' : lightning ? '受到 3 点伤害' : '跳过出牌'),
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
      } else if (!pass) skip = true
    }
    return skip
  }
  async function use(player, card, target) {
    await resolveCard(player, card, target)
    if (!room.talentsEnabled || room.talentUsed || room.ended || !player.hp) return
    const talent = talents[player.role]
    if (room.previousCard && talent.matches(room.previousCard, card)) {
      room.talentUsed = true
      player.draw(1)
      note(player.name + ' 发动「' + talent.name + '」，摸一张牌')
    }
    room.previousCard = card
  }
  async function resolveCard(player, card, target) {
    room.source = player
    const key = card.name
    const targets = multi.includes(key)
      ? alive().filter(
          (p) => key === 'taoyuan' || key === 'wugu' || p !== player,
        )
      : [target || player]
    remove(player, card)
    playLog(player, card, targets)
    if (key === 'wugu') {
      await harvest(player)
      room.discard.push(card)
      return
    }
    if (key === 'lebu' || key === 'shandian') {
      targets[0].judge.push(card)
      return
    }
    const slot = slots[key]
    if (slot) {
      if (player[slot]) room.discard.push(player[slot])
      player[slot] = card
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
      else await rules[key].content({ card, target: victim }, null, player)
    }
    room.piercing = false
    room.discard.push(card)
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
    const skip = await judgment(player)
    if (!player.hp || room.ended) return
    player.draw(2)
    note(player.name + ' 摸了两张牌')
    if (skip) return trim(player)
    const preferred = [
      'wugu',
      'lebu',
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
      await use(player, card, target)
      render()
      await new Promise((resolve) => setTimeout(resolve, 350))
    }
    if (!room.ended && player.hp) await trim(player)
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
        room.previousCard = null
        room.talentUsed = false
        room.turn = index
        if (current === hero()) {
          current.attacks = 0
          const skip = await judgment(current)
          if (room.ended) return
          if (current.hp) {
            current.draw(2)
            note('第 ' + room.round + ' 轮 · 你摸了两张牌')
            if (!skip) {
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
    room.selected = room.target = room.inspect = null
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
    const item = node(
      'span',
      '',
      illustrated[card.name] ? 'stamp illustrated' : 'stamp',
    )
    item.append(
      node('small', face(card), color(card)),
      icon(card.name),
      node('b', names[card.name]),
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
        room.selected = card
        room.picking = targeted.includes(card.name)
      }
    }
    render()
  }
  function choose(p) {
    if (room.selected) {
      if (
        !targeted.includes(room.selected.name) ||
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
    el('skills').setAttribute('aria-pressed', room.talentsEnabled)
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
      if (room.talentsEnabled) seat.append(node('em', talents[p.role].name))
      const visible = [...equipment(p), ...p.judge]
        .filter(Boolean)
        .map((c) => names[c.name])
      seat.append(node('em', [p.hand.length + ' 张', ...visible].join(' · ')))
      if (p.playerid === room.turn && !room.ended) seat.className = 'active'
      if (room.selected)
        seat.disabled =
          !targeted.includes(room.selected.name) ||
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
    for (const card of hero().hand) {
      const item = button('', () => select(card))
      item.append(stamp(card))
      item.title = help[card.name]
      item.disabled =
        room.ended || (pending ? !pending.choices.includes(card) : room.busy)
      item.setAttribute('aria-pressed', card === inspect)
      el('hand').append(item)
    }
    el('targets').replaceChildren()
    if (room.picking) {
      for (const p of room.players) {
        const option = button('@' + p.name + ' ' + p.hp + '/' + p.maxHp, () =>
          choose(p),
        )
        option.disabled = selected && !canTarget(hero(), selected, p)
        el('targets').append(option)
      }
    }
    const aimed = selected && targeted.includes(selected.name)
    el('at').hidden = !!selected && !aimed
    el('send').disabled = !selected || (aimed && !target)
    el('send').title = selected ? '打出' + names[selected.name] : '请先选择手牌'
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
    const { selected, target } = room
    if (!canUse(hero(), selected)) return
    if (
      targeted.includes(selected.name) &&
      (!target || !canTarget(hero(), selected, target))
    )
      return
    run(() => use(hero(), selected, target))
  }
  el('skills').onclick = () => {
    el('enabled').checked = room.talentsEnabled
    el('enabled').disabled = room.busy || room.ended
    el('abilities').replaceChildren()
    for (const player of room.players) {
      const talent = talents[player.role]
      el('abilities').append(node('p', player.role + ' · ' + talent.name + '：' + talent.trigger))
    }
    el('talents').showModal()
  }
  el('enabled').onchange = () => {
    room.talentsEnabled = el('enabled').checked
    room.previousCard = null
    note('本桌已' + (room.talentsEnabled ? '开启' : '关闭') + '原创武将技能')
    render()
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
