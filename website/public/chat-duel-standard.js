// SPDX-License-Identifier: GPL-3.0-only
// Adapted 2026-12-25 from https://github.com/libnoname/noname/tree/9fae6c85849ceecbce4716f1a101d38a8370964d/apps/core
// card/standard.js, libnoname contributors.
// Chat subset: omit audio, AI, mode-specific branches and external event hooks.
// Route choices to the room's pending response and use plain JS player objects.
export const standard = (() => {
  const get = {
    color: (card) =>
      ['heart', 'diamond'].includes(card.suit) ? 'red' : 'black',
  }
  const rules = {
    sha: {
      type: 'basic',
      enable: true,
      usable: 1,
      filterTarget(card, player, target) {
        return player !== target
      },
      async content(event, trigger, player) {
        const { target } = event
        const damageTarget = async () => {
          await target.damage()
          event.result = { bool: true }
        }
        const setUnhurtResult = async () => {
          event.result = { bool: false }
        }
        const isShaned = (result) => result?.bool && result.result === 'shaned'
        const chooseShan = async () => {
          return target.respond('shan', player)
        }
        if (
          typeof event.shanRequired !== 'number' ||
          !event.shanRequired ||
          event.shanRequired < 0
        ) {
          event.shanRequired = 1
        }
        if (typeof event.baseDamage !== 'number') {
          event.baseDamage = 1
        }
        if (typeof event.extraDamage !== 'number') {
          event.extraDamage = 0
        }
        let result
        while (true) {
          result = await chooseShan()
          if (!isShaned(result)) {
            break
          }
          event.shanRequired--
          event.responded = result
          if (event.shanRequired > 0) {
            continue
          }
          break
        }
        if (!isShaned(result) && !event.unhurt) {
          await damageTarget()
          return
        }
        await setUnhurtResult()
      },
    },
    tao: {
      type: 'basic',
      cardcolor: 'red',
      toself: true,
      enable(card, player) {
        return player.isDamaged()
      },
      savable: true,
      selectTarget: -1,
      filterTarget(card, player, target) {
        return target === player && target.isDamaged()
      },
      modTarget(card, player, target) {
        return target.isDamaged()
      },
      async content(event, trigger, player) {
        await event.target.recover()
      },
    },
    taoyuan: {
      type: 'trick',
      enable: true,
      selectTarget: -1,
      cardcolor: 'red',
      reverseOrder: true,
      filterTarget(card, player, target) {
        return true
      },
      ignoreTarget(card, player, target) {
        return target.isHealthy()
      },
      async content(event, trigger, player) {
        event.target.recover()
      },
    },
    nanman: {
      type: 'trick',
      enable: true,
      selectTarget: -1,
      filterTarget(card, player, target) {
        return target !== player
      },
      reverseOrder: true,
      async content(event, trigger, player) {
        const target = event.target
        if (
          typeof event.shaRequired !== 'number' ||
          !event.shaRequired ||
          event.shaRequired < 0
        ) {
          event.shaRequired = 1
        }
        if (typeof event.baseDamage !== 'number') {
          event.baseDamage = 1
        }
        while (event.shaRequired > 0) {
          let result = { bool: false }
          if (!event.directHit) {
            result = await target.respond('sha', player)
          }
          if (!result?.bool) {
            await target.damage()
            break
          } else {
            event.shaRequired--
          }
        }
      },
    },
    wanjian: {
      type: 'trick',
      enable: true,
      selectTarget: -1,
      reverseOrder: true,
      filterTarget(card, player, target) {
        return target !== player
      },
      async content(event, trigger, player) {
        const target = event.target
        if (
          typeof event.shanRequired !== 'number' ||
          !event.shanRequired ||
          event.shanRequired < 0
        ) {
          event.shanRequired = 1
        }
        if (typeof event.baseDamage !== 'number') {
          event.baseDamage = 1
        }
        while (event.shanRequired > 0) {
          let result = { bool: false }
          if (!event.directHit) {
            result = await target.respond('shan', player)
          }
          if (!result?.bool) {
            await target.damage()
            break
          } else {
            event.shanRequired--
          }
        }
      },
    },
    wuzhong: {
      type: 'trick',
      enable: true,
      selectTarget: -1,
      cardcolor: 'red',
      toself: true,
      filterTarget(card, player, target) {
        return target === player
      },
      modTarget: true,
      async content(event, trigger, player) {
        const { target } = event
        await target.draw(2)
      },
    },
    juedou: {
      type: 'trick',
      enable: true,
      filterTarget(card, player, target) {
        return target !== player
      },
      async content(event, trigger, player) {
        const target = event.target
        if (event.turn === undefined) {
          event.turn = target
        }
        event.source = player
        if (typeof event.baseDamage !== 'number') {
          event.baseDamage = 1
        }
        if (typeof event.extraDamage !== 'number') {
          event.extraDamage = 0
        }
        if (!event.shaReq) {
          event.shaReq = {}
        }
        if (typeof event.shaReq[player.playerid] !== 'number') {
          event.shaReq[player.playerid] = 1
        }
        if (typeof event.shaReq[target.playerid] !== 'number') {
          event.shaReq[target.playerid] = 1
        }
        while (true) {
          event.shaRequired = event.shaReq[event.turn.playerid]
          let damaged = false
          while (event.shaRequired > 0) {
            let result = { bool: false }
            if (!event.directHit) {
              result = await event.turn.respond('sha', event.source)
            }
            if (result?.bool) {
              event.shaRequired--
            } else {
              await event.turn.damage(event.source)
              damaged = true
              break
            }
          }
          if (damaged) {
            break
          }
          ;[event.source, event.turn] = [event.turn, event.source]
        }
      },
    },
    renwang: {
      filter(event) {
        return event.card.name === 'sha' && get.color(event.card) === 'black'
      },
    },
    bagua: { judge: (card) => (get.color(card) === 'red' ? 1.5 : -0.5) },
    zhuge: {
      cardUsable(card) {
        if (card.name === 'sha') return Infinity
      },
    },
  }
  const names = {
    wugu: '五谷丰登',
    lebu: '乐不思蜀',
    bingliang: '兵粮寸断',
    shandian: '闪电',
    chitu: '赤兔',
    dawan: '大宛',
    zixin: '紫骍',
    jueying: '绝影',
    dilu: '的卢',
    zhuahuang: '爪黄飞电',

    sha: '杀',
    huosha: '火杀',
    leisha: '雷杀',
    shan: '闪',
    tao: '桃',
    bagua: '八卦阵',
    zhuge: '诸葛连弩',
    qinggang: '青釭剑',
    cixiong: '雌雄双股剑',
    qinglong: '青龙偃月刀',
    zhangba: '丈八蛇矛',
    guanshi: '贯石斧',
    fangtian: '方天画戟',
    qilin: '麒麟弓',
    hanbing: '寒冰剑',
    jiedao: '借刀杀人',
    jiu: '酒',
    huogong: '火攻',
    tiesuo: '铁索连环',
    guding: '古锭刀',
    zhuque: '朱雀羽扇',
    tengjia: '藤甲',
    baiyin: '白银狮子',
    hualiu: '骅骝',
    muniu: '木牛流马',
    taoyuan: '桃园结义',
    nanman: '南蛮入侵',
    wanjian: '万箭齐发',
    wuzhong: '无中生有',
    juedou: '决斗',
    shunshou: '顺手牵羊',
    guohe: '过河拆桥',
    wuxie: '无懈可击',
    renwang: '仁王盾',
  }
  const deck = [
    ['spade', 5, 'jueying'],
    ['club', 5, 'dilu'],
    ['heart', 13, 'zhuahuang'],
    ['heart', 5, 'chitu'],
    ['spade', 13, 'dawan'],
    ['diamond', 13, 'zixin'],
    ['heart', 3, 'wugu'],
    ['heart', 4, 'wugu'],
    ['spade', 10, 'bingliang'],
    ['club', 4, 'bingliang'],
    ['spade', 6, 'lebu'],
    ['club', 6, 'lebu'],
    ['heart', 6, 'lebu'],
    ['spade', 1, 'shandian'],
    ['heart', 12, 'shandian'],

    ['spade', 7, 'sha'],
    ['spade', 8, 'sha'],
    ['spade', 8, 'sha'],
    ['spade', 9, 'sha'],
    ['spade', 9, 'sha'],
    ['spade', 10, 'sha'],
    ['spade', 10, 'sha'],
    ['club', 2, 'sha'],
    ['club', 3, 'sha'],
    ['club', 4, 'sha'],
    ['club', 5, 'sha'],
    ['club', 6, 'sha'],
    ['club', 7, 'sha'],
    ['club', 8, 'sha'],
    ['club', 8, 'sha'],
    ['club', 9, 'sha'],
    ['club', 9, 'sha'],
    ['club', 10, 'sha'],
    ['club', 10, 'sha'],
    ['club', 11, 'sha'],
    ['club', 11, 'sha'],
    ['heart', 10, 'sha'],
    ['heart', 10, 'sha'],
    ['heart', 11, 'sha'],
    ['diamond', 6, 'sha'],
    ['diamond', 7, 'sha'],
    ['diamond', 8, 'sha'],
    ['diamond', 9, 'sha'],
    ['diamond', 10, 'sha'],
    ['diamond', 13, 'sha'],
    ['heart', 2, 'shan'],
    ['heart', 2, 'shan'],
    ['heart', 13, 'shan'],
    ['diamond', 2, 'shan'],
    ['diamond', 2, 'shan'],
    ['diamond', 3, 'shan'],
    ['diamond', 4, 'shan'],
    ['diamond', 5, 'shan'],
    ['diamond', 6, 'shan'],
    ['diamond', 7, 'shan'],
    ['diamond', 8, 'shan'],
    ['diamond', 9, 'shan'],
    ['diamond', 10, 'shan'],
    ['diamond', 11, 'shan'],
    ['diamond', 11, 'shan'],
    ['heart', 3, 'tao'],
    ['heart', 4, 'tao'],
    ['heart', 6, 'tao'],
    ['heart', 7, 'tao'],
    ['heart', 8, 'tao'],
    ['heart', 9, 'tao'],
    ['heart', 12, 'tao'],
    ['diamond', 12, 'tao'],
    ['spade', 2, 'bagua'],
    ['club', 2, 'bagua'],
    ['club', 1, 'zhuge'],
    ['diamond', 1, 'zhuge'],
    ['spade', 6, 'qinggang'],
    ['heart', 1, 'taoyuan'],
    ['spade', 7, 'nanman'],
    ['spade', 13, 'nanman'],
    ['club', 7, 'nanman'],
    ['heart', 1, 'wanjian'],
    ['spade', 1, 'juedou'],
    ['club', 1, 'juedou'],
    ['diamond', 1, 'juedou'],
    ['heart', 7, 'wuzhong'],
    ['heart', 8, 'wuzhong'],
    ['heart', 9, 'wuzhong'],
    ['heart', 11, 'wuzhong'],
    ['spade', 3, 'shunshou'],
    ['spade', 4, 'shunshou'],
    ['spade', 11, 'shunshou'],
    ['diamond', 3, 'shunshou'],
    ['diamond', 4, 'shunshou'],
    ['spade', 3, 'guohe'],
    ['spade', 4, 'guohe'],
    ['spade', 12, 'guohe'],
    ['club', 3, 'guohe'],
    ['club', 4, 'guohe'],
    ['heart', 12, 'guohe'],
    ['spade', 11, 'wuxie'],
    ['club', 12, 'wuxie'],
    ['club', 13, 'wuxie'],
    ['club', 2, 'renwang'],
    ['spade', 2, 'cixiong'],
    ['spade', 5, 'qinglong'],
    ['spade', 12, 'zhangba'],
    ['diamond', 5, 'guanshi'],
    ['diamond', 12, 'fangtian'],
    ['heart', 5, 'qilin'],
    ['spade', 2, 'hanbing'],
    ['club', 12, 'jiedao'],
    ['club', 13, 'jiedao'],
    ['diamond', 9, 'jiu'],
    ['spade', 3, 'jiu'],
    ['spade', 9, 'jiu'],
    ['club', 3, 'jiu'],
    ['club', 9, 'jiu'],
    ['heart', 4, 'huosha'],
    ['heart', 7, 'huosha'],
    ['heart', 10, 'huosha'],
    ['diamond', 4, 'huosha'],
    ['diamond', 5, 'huosha'],
    ['spade', 4, 'leisha'],
    ['spade', 5, 'leisha'],
    ['spade', 6, 'leisha'],
    ['spade', 7, 'leisha'],
    ['spade', 8, 'leisha'],
    ['club', 5, 'leisha'],
    ['club', 6, 'leisha'],
    ['club', 7, 'leisha'],
    ['club', 8, 'leisha'],
    ['heart', 8, 'shan'],
    ['heart', 9, 'shan'],
    ['heart', 11, 'shan'],
    ['heart', 12, 'shan'],
    ['diamond', 6, 'shan'],
    ['diamond', 7, 'shan'],
    ['diamond', 8, 'shan'],
    ['diamond', 10, 'shan'],
    ['diamond', 11, 'shan'],
    ['heart', 5, 'tao'],
    ['heart', 6, 'tao'],
    ['diamond', 2, 'tao'],
    ['diamond', 3, 'tao'],
    ['heart', 2, 'huogong'],
    ['heart', 3, 'huogong'],
    ['diamond', 12, 'huogong'],
    ['spade', 11, 'tiesuo'],
    ['spade', 12, 'tiesuo'],
    ['club', 10, 'tiesuo'],
    ['club', 11, 'tiesuo'],
    ['club', 12, 'tiesuo'],
    ['club', 13, 'tiesuo'],
    ['heart', 1, 'wuxie'],
    ['heart', 13, 'wuxie'],
    ['spade', 13, 'wuxie'],
    ['diamond', 13, 'hualiu'],
    ['club', 1, 'baiyin'],
    ['spade', 2, 'tengjia'],
    ['club', 2, 'tengjia'],
    ['spade', 1, 'guding'],
    ['diamond', 1, 'zhuque'],
    ['diamond', 12, 'wuxie'],
    ['diamond', 5, 'muniu'],
  ]
  return { rules, names, deck, color: get.color }
})()
