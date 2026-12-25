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
  cixiong: '武器 · 攻击范围 2。杀异性目标时，其弃一张手牌，否则你摸一张。',
  qinglong: '武器 · 攻击范围 3。杀被闪后可再出一张杀。',
  zhangba: '武器 · 攻击范围 3。可将两张手牌当杀使用或打出。',
  guanshi: '武器 · 攻击范围 3。杀被闪后可弃两张牌令此杀仍造成伤害。',
  fangtian: '武器 · 攻击范围 4。若此杀使用了全部手牌，可额外指定至多两名目标。',
  qilin: '武器 · 攻击范围 5。杀造成伤害时可弃置目标一张坐骑。',
  hanbing: '武器 · 攻击范围 2。杀造成伤害时可改为弃置目标两张牌。',
  jiedao: '令一名有武器的角色对另一名其攻击范围内的角色出杀，否则你获得其武器。',
  jiu: '本回合下一张杀伤害 +1。濒死时可当桃对自己使用。',
  huogong: '目标展示一张手牌，你可弃同花色手牌，对其造成 1 点火焰伤害。',
  tiesuo: '横置或解除横置至多两名角色。可重铸。',
  guding: '武器 · 攻击范围 2。杀无手牌角色时伤害 +1。',
  zhuque: '武器 · 攻击范围 4。普通杀可改为火杀。',
  tengjia: '防具 · 南蛮、万箭和普通杀无效，火焰伤害 +1。',
  baiyin: '防具 · 伤害大于 1 时改为 1 点。失去后回复 1 点体力。',
  hualiu: '防御坐骑 · 其他人到你的距离加一。',
  huosha: '火杀 · 造成火焰伤害，可传导给横置角色。',
  leisha: '雷杀 · 造成雷电伤害，可传导给横置角色。',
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
const weaponRange = {
  zhuge: 1,
  qinggang: 2,
  cixiong: 2,
  hanbing: 2,
  guding: 2,
  qinglong: 3,
  zhangba: 3,
  guanshi: 3,
  zhuque: 4,
  fangtian: 4,
  qilin: 5,
}
const shaNames = ['sha', 'huosha', 'leisha']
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
  cixiong: 'weapon',
  qinglong: 'weapon',
  zhangba: 'weapon',
  guanshi: 'weapon',
  fangtian: 'weapon',
  qilin: 'weapon',
  hanbing: 'weapon',
  guding: 'weapon',
  zhuque: 'weapon',
  tengjia: 'armor',
  baiyin: 'armor',
  hualiu: 'defense',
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
const atlas = [
  {name:"曹操",pack:"标准",group:"魏",sex:"男",hp:4,lord:true,skills:[{name:"奸雄",info:"当你受到伤害后，你可以获得对你造成伤害的牌。"},{name:"护驾",info:"主公技，当你需要使用或打出一张【闪】时，你可以令其他魏势力角色选择是否打出一张【闪】。若有角色响应，则你视为使用或打出了一张【闪】。"}]},
  {name:"司马懿",pack:"标准",group:"魏",sex:"男",hp:3,lord:false,skills:[{name:"反馈",info:"当你受到伤害后，你可以获得伤害来源的一张牌。"},{name:"鬼才",info:"一名角色的判定牌生效前，你可以打出一张手牌代替之。"}]},
  {name:"夏侯惇",pack:"标准",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"刚烈",info:"当你受到伤害后，你可以判定。若结果不为红桃，则伤害来源须弃置两张手牌，否则其受到来自你的1点伤害。"}]},
  {name:"张辽",pack:"标准",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"突袭",info:"摸牌阶段，你可以改为获得至多两名其他角色的各一张手牌。"}]},
  {name:"许褚",pack:"标准",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"裸衣",info:"摸牌阶段，你可以少摸一张牌。若如此做，当你本回合内使用【杀】或【决斗】造成伤害时，此伤害+1。"}]},
  {name:"郭嘉",pack:"标准",group:"魏",sex:"男",hp:3,lord:false,skills:[{name:"天妒",info:"当你的判定牌生效后，你可以获得之。"},{name:"遗计",info:"当你受到1点伤害后，你可以观看牌堆顶的两张牌，然后将其分配给任意角色。"}]},
  {name:"甄宓",pack:"标准",group:"魏",sex:"女",hp:3,lord:false,skills:[{name:"洛神",info:"准备阶段，你可以判定。若结果为黑色，你获得判定牌。你可重复此流程，直到出现红色的判定结果。"},{name:"倾国",info:"你可以将一张黑色手牌当做【闪】使用或打出。"}]},
  {name:"刘备",pack:"标准",group:"蜀",sex:"男",hp:4,lord:true,skills:[{name:"仁德",info:"出牌阶段，你可以将任意张手牌交给其他角色。当你以此法于一回合内给出第二张牌时，你回复1点体力。"},{name:"激将",info:"主公技，当你需要使用或打出【杀】时，你可以令其他蜀势力角色依次选择是否打出一张【杀】。若有角色响应，则你视为使用或打出了此【杀】。"}]},
  {name:"关羽",pack:"标准",group:"蜀",sex:"男",hp:4,lord:false,skills:[{name:"武圣",info:"你可以将一张红色牌当做【杀】使用或打出。"}]},
  {name:"张飞",pack:"标准",group:"蜀",sex:"男",hp:4,lord:false,skills:[{name:"咆哮",info:"锁定技，出牌阶段，你使用【杀】没有数量限制。"}]},
  {name:"诸葛亮",pack:"标准",group:"蜀",sex:"男",hp:3,lord:false,skills:[{name:"观星",info:"准备阶段，你可以观看牌堆顶的X张牌，并将其以任意顺序置于牌堆顶或牌堆底（X为存活角色数且至多为5）。"},{name:"空城",info:"锁定技，当你没有手牌时，你不能成为【杀】或【决斗】的目标。"}]},
  {name:"赵云",pack:"标准",group:"蜀",sex:"男",hp:4,lord:false,skills:[{name:"龙胆",info:"你可以将【杀】当做【闪】，或将【闪】当做【杀】使用或打出。"}]},
  {name:"马超",pack:"标准",group:"蜀",sex:"男",hp:4,lord:false,skills:[{name:"马术",info:"锁定技，你计算与其他角色的距离时-1。"},{name:"铁骑",info:"当你使用【杀】指定目标后，你可以进行判定。若结果为红色，则此【杀】不可被闪避。"}]},
  {name:"黄月英",pack:"标准",group:"蜀",sex:"女",hp:3,lord:false,skills:[{name:"集智",info:"当你使用普通锦囊牌时，你可以摸一张牌。"},{name:"奇才",info:"锁定技，你使用锦囊牌无距离限制。"}]},
  {name:"孙权",pack:"标准",group:"吴",sex:"男",hp:4,lord:true,skills:[{name:"制衡",info:"出牌阶段限一次，你可以弃置任意张牌，然后摸等量的牌。"},{name:"救援",info:"主公技，锁定技，其他吴势力角色对你使用的【桃】的回复值+1。"}]},
  {name:"甘宁",pack:"标准",group:"吴",sex:"男",hp:4,lord:false,skills:[{name:"奇袭",info:"你可以将一张黑色牌当做【过河拆桥】使用。"}]},
  {name:"吕蒙",pack:"标准",group:"吴",sex:"男",hp:4,lord:false,skills:[{name:"克己",info:"弃牌阶段开始时，若你于本回合的出牌阶段内没有使用或打出过【杀】，则你可以跳过此阶段。"}]},
  {name:"黄盖",pack:"标准",group:"吴",sex:"男",hp:4,lord:false,skills:[{name:"苦肉",info:"出牌阶段，你可以失去1点体力，然后摸两张牌。"}]},
  {name:"周瑜",pack:"标准",group:"吴",sex:"男",hp:3,lord:false,skills:[{name:"英姿",info:"摸牌阶段，你可以多摸一张牌。"},{name:"反间",info:"出牌阶段限一次。你可以令一名角色选择一种花色，然后其获得你的一张手牌。若其以此法选择的花色与其得到的牌花色不同，则你对其造成1点伤害。"}]},
  {name:"大乔",pack:"标准",group:"吴",sex:"女",hp:3,lord:false,skills:[{name:"国色",info:"你可以将一张方片牌当做【乐不思蜀】使用。"},{name:"流离",info:"当你成为【杀】的目标时，你可以弃置一张牌并将此【杀】转移给攻击范围内的一名其他角色（不能是此【杀】的使用者）。"}]},
  {name:"陆逊",pack:"标准",group:"吴",sex:"男",hp:3,lord:false,skills:[{name:"谦逊",info:"锁定技，你不能成为【顺手牵羊】和【乐不思蜀】的目标。"},{name:"连营",info:"当你失去最后的手牌时，你可以摸一张牌。"}]},
  {name:"孙尚香",pack:"标准",group:"吴",sex:"女",hp:3,lord:false,skills:[{name:"枭姬",info:"当你失去一张装备区内的牌后，你可以摸两张牌。"},{name:"结姻",info:"出牌阶段限一次，你可以弃置两张手牌并选择一名已经受伤的男性角色。你与其各回复1点体力。"}]},
  {name:"华佗",pack:"标准",group:"群",sex:"男",hp:3,lord:false,skills:[{name:"青囊",info:"出牌阶段限一次，你可以弃置一张手牌并令一名角色回复1点体力。"},{name:"急救",info:"你的回合外，你可以将一张红色牌当做【桃】使用。"}]},
  {name:"吕布",pack:"标准",group:"群",sex:"男",hp:4,lord:false,skills:[{name:"无双",info:"锁定技，①当你使用【杀】指定一名角色为目标后，其需使用两张【闪】才能抵消；②当你使用【决斗】指定其他角色为目标后，或成为其他角色使用【决斗】的目标后，其每次响应需打出两张【杀】。"}]},
  {name:"貂蝉",pack:"标准",group:"群",sex:"女",hp:3,lord:false,skills:[{name:"离间",info:"出牌阶段限一次，你可以弃置一张牌，视为一名男性角色对另一名男性角色使用一张【决斗】（不可被【无懈可击】响应）。"},{name:"闭月",info:"结束阶段，你可以摸一张牌。"}]},
  {name:"黄忠",pack:"风林火山",group:"蜀",sex:"男",hp:4,lord:false,skills:[{name:"烈弓",info:"①你使用【杀】可以选择你距离不大于此【杀】点数的角色为目标。②当你使用【杀】指定一个目标后，你可以根据下列条件执行相应的效果：1.其手牌数小于等于你的手牌数，此【杀】不可被响应，2.其体力值大于等于你的体力值，此【杀】伤害+1。"}]},
  {name:"周泰",pack:"风林火山",group:"吴",sex:"男",hp:4,lord:false,skills:[{name:"不屈",info:"①当你扣减1点体力时，若你的体力值小于1，你可以将牌堆顶的一张牌置于你的武将牌上，称为“创”。②当你回复1点体力时，你移去一张“创”。③若你有“创”且点数均不相同，则你不结算濒死流程。"}]},
  {name:"曹仁",pack:"风林火山",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"据守",info:"结束阶段，你可以摸三张牌并翻面。"}]},
  {name:"徐晃",pack:"风林火山",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"断粮",info:"你可以将一张黑色基本牌或装备牌当做【兵粮寸断】使用；若一名角色的手牌数大于或等于你的手牌数，则你对其使用【兵粮寸断】没有距离限制。"},{name:"截辎",info:"锁定技，其他角色跳过摸牌阶段后，你摸一张牌。"}]},
  {name:"庞德",pack:"风林火山",group:"群",sex:"男",hp:4,lord:false,skills:[{name:"马术",info:"锁定技，你计算与其他角色的距离时-1。"},{name:"鞬出",info:"当你使用【杀】指定一名角色为目标后，你可以弃置其一张牌，若以此法弃置的牌为装备牌，此【杀】不可被【闪】响应，若不为装备牌，该角色获得此【杀】。"}]},
  {name:"夏侯渊",pack:"风林火山",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"神速",info:"你可以选择一至三项：1. 跳过判定阶段和摸牌阶段；2. 跳过出牌阶段并弃置一张装备牌；3. 跳过弃牌阶段并将你的武将牌翻面。你每选择一项，视为你对一名其他角色使用一张没有距离限制的【杀】。"}]},
  {name:"魏延",pack:"风林火山",group:"蜀",sex:"男",hp:4,lord:false,skills:[{name:"狂骨",info:"当你造成1点伤害后，若受伤角色受到此伤害时你与其的距离不大于1，则你可以回复1点体力或摸一张牌。"},{name:"奇谋",info:"限定技，出牌阶段，你可以失去任意点体力，然后直到回合结束，你计算与其他角色的距离时-X，且你可以多使用X张【杀】（X为你失去的体力值）。"}]},
  {name:"小乔",pack:"风林火山",group:"吴",sex:"女",hp:3,lord:false,skills:[{name:"天香",info:"当你受到伤害时，你可以弃置一张红桃手牌，防止此次伤害并选择一名其他角色，然后你选择一项：1.令其受到伤害来源对其造成的1点伤害，然后摸X张牌（X为其已损失体力值且至多为5）；2.令其失去1点体力，然后获得你弃置的牌。"},{name:"红颜",info:"锁定技，你区域内的黑桃牌和黑桃判定牌均视为红桃。"}]},
  {name:"张角",pack:"风林火山",group:"群",sex:"男",hp:3,lord:true,skills:[{name:"雷击",info:"当你使用或打出一张【闪】时，你可令一名其他角色进行一次判定：若结果为梅花，你回复1点体力，并对其造成1点雷电伤害；若结果为黑桃，你对其造成2点雷电伤害。"},{name:"鬼道",info:"一名角色的判定牌生效前，你可以打出一张黑色牌替换之。"},{name:"黄天",info:"主公技，其他群势力角色的出牌阶段限一次，其可以交给你一张【闪】或【闪电】。"}]},
  {name:"于吉",pack:"风林火山",group:"群",sex:"男",hp:3,lord:false,skills:[{name:"蛊惑",info:"每回合限一次。你可以扣置一张手牌当做一张基本牌或普通锦囊牌使用或打出，其他角色依次选择是否质疑。当有角色质疑时，你终止质疑流程并展示此牌：若为假，此牌作废；若为真，该角色获得【chanyuan】。"}]},
  {name:"卧龙",pack:"风林火山",group:"蜀",sex:"男",hp:3,lord:false,skills:[{name:"八阵",info:"锁定技，若你的防具栏内没有牌且没有被废除，则你视为装备着【八卦阵】。"},{name:"火计",info:"你可以将一张红色手牌当作【火攻】使用。"},{name:"看破",info:"你可以将你的任意一张黑色手牌当做【无懈可击】使用。"}]},
  {name:"庞统",pack:"风林火山",group:"蜀",sex:"男",hp:3,lord:false,skills:[{name:"连环",info:"你可以将♣手牌当作【铁索连环】使用或重铸。"},{name:"涅槃",info:"限定技，当你处于濒死状态时，你可以弃置你区域内的所有牌并复原你的武将牌，然后摸三张牌并将体力回复至3点。"}]},
  {name:"荀彧",pack:"风林火山",group:"魏",sex:"男",hp:3,lord:false,skills:[{name:"驱虎",info:"出牌阶段限一次，你可以与一名体力值大于你的角色拼点，若你赢，则该角色对其攻击范围内另一名由你指定的角色造成1点伤害。若你没赢，该角色对你造成1点伤害。"},{name:"节命",info:"当你受到1点伤害后，你可令一名角色将手牌摸至X张（X为其体力上限且至多为5）。"}]},
  {name:"典韦",pack:"风林火山",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"强袭",info:"出牌阶段限两次，你可以失去1点体力或弃置一张武器牌，然后对一名本阶段内未成为过此技能的目标的其他角色造成1点伤害。"}]},
  {name:"太史慈",pack:"风林火山",group:"吴",sex:"男",hp:4,lord:false,skills:[{name:"天义",info:"出牌阶段限一次，你可以和一名其他角色拼点。若你赢，你获得以下技能效果直到回合结束：你使用【杀】没有距离限制；可额外使用一张【杀】；使用【杀】时可额外指定一个目标。若你没赢，你不能使用【杀】直到回合结束。"}]},
  {name:"颜良文丑",pack:"风林火山",group:"群",sex:"男",hp:4,lord:false,skills:[{name:"双雄",info:"摸牌阶段，你可以改为进行一次判定：你获得此判定牌，且你可以于此回合内将任意一张与此判定牌不同颜色的手牌当做【决斗】使用。"}]},
  {name:"袁绍",pack:"风林火山",group:"群",sex:"男",hp:4,lord:true,skills:[{name:"乱击",info:"出牌阶段，你可以将任意两张相同花色的手牌当做【万箭齐发】使用。"},{name:"血裔",info:"主公技，锁定技，场上每有一名其他群雄角色存活，你的手牌上限便+2。"}]},
  {name:"孟获",pack:"风林火山",group:"蜀",sex:"男",hp:4,lord:true,skills:[{name:"祸首",info:"锁定技，【南蛮入侵】对你无效；你视为所有【南蛮入侵】的伤害来源。"},{name:"再起",info:"摸牌阶段，若你已受伤，则你可以改为亮出牌堆顶的X张牌（X为你已损失的体力值+1），并回复X点体力（X为其中♥牌的数目）。然后你将这些♥牌置入弃牌堆，并获得其余的牌。"}]},
  {name:"祝融",pack:"风林火山",group:"蜀",sex:"女",hp:4,lord:false,skills:[{name:"巨象",info:"锁定技。①【南蛮入侵】对你无效。②其他角色使用的【南蛮入侵】结算结束后，你获得此牌对应的所有实体牌。"},{name:"烈刃",info:"当你使用【杀】造成伤害后，可与受到该伤害的角色进行拼点；若你赢，你获得对方的一张牌。"}]},
  {name:"曹丕",pack:"风林火山",group:"魏",sex:"男",hp:3,lord:true,skills:[{name:"行殇",info:"当有角色死亡后，你可以获得该角色的所有牌。"},{name:"放逐",info:"当你受到伤害后，你可令一名其他角色摸X张牌（X为你已损失的体力值），然后该角色将武将牌翻面。"},{name:"颂威",info:"主公技，其他魏势力的角色的判定牌结果为黑色且生效后，其可以令你摸一张牌。"}]},
  {name:"鲁肃",pack:"风林火山",group:"吴",sex:"男",hp:3,lord:false,skills:[{name:"好施",info:"摸牌阶段，你可以额外摸两张牌。若此时你的手牌数多于五张，你须将一半(向下取整)的手牌交给场上除你外手牌数最少的一名角色。"},{name:"缔盟",info:"出牌阶段限一次，你可以选择其他两名角色，你弃置等同于这两名角色手牌数量之差的牌，然后交换他们的手牌。"}]},
  {name:"孙坚",pack:"风林火山",group:"吴",sex:"男",hp:4,lord:false,skills:[{name:"英魂",info:"准备阶段开始时，若你已受伤，你可令一名其他角色执行一项：摸X张牌，然后弃置一张牌；或摸一张牌，然后弃置X张牌（X为你已损失的体力值）。"}]},
  {name:"董卓",pack:"风林火山",group:"群",sex:"男",hp:8,lord:true,skills:[{name:"酒池",info:"你可以将一张♠手牌当作【酒】使用。"},{name:"肉林",info:"锁定技，你对女性角色、女性角色对你使用【杀】时，都需连续使用两张【闪】才能抵消。"},{name:"崩坏",info:"锁定技，结束阶段，若你的体力不为全场最少，你失去1点体力或减1点体力上限。"},{name:"暴虐",info:"主公技，其他群雄角色造成伤害后，可进行一次判定，若为♠，你回复1点体力。"}]},
  {name:"贾诩",pack:"风林火山",group:"群",sex:"男",hp:3,lord:false,skills:[{name:"乱武",info:"限定技，出牌阶段，你可令除你外的所有角色依次对与其距离最近的另一名角色使用一张【杀】，否则失去1点体力。"},{name:"完杀",info:"锁定技，你的回合内，除你以外，不处于濒死状态的角色不能使用【桃】。"},{name:"帷幕",info:"锁定技，你不能成为黑色锦囊牌的目标。"}]},
  {name:"姜维",pack:"风林火山",group:"蜀",sex:"男",hp:4,lord:false,skills:[{name:"挑衅",info:"出牌阶段限一次，你可以指定一名攻击范围内包含你的角色，该角色需对你使用一张【杀】，否则你弃置其一张牌。"},{name:"志继",info:"觉醒技，准备阶段，若你没有手牌，你须回复1点体力或摸两张牌，然后减1点体力上限，并获得技能【reguanxing】。"}]},
  {name:"刘禅",pack:"风林火山",group:"蜀",sex:"男",hp:3,lord:true,skills:[{name:"享乐",info:"锁定技，当你成为一名角色使用【杀】的目标后，该角色需弃置一张基本牌，否则此【杀】对你无效。"},{name:"放权",info:"你可跳过你的出牌阶段，若如此做，回合结束时，你可以弃置一张手牌并令一名其他角色进行一个额外的回合。"},{name:"若愚",info:"主公技，觉醒技，准备阶段，若你的体力是全场最少的(或之一)，你须增加1点体力上限并回复1点体力，然后获得技能【rejijiang】。"}]},
  {name:"张郃",pack:"风林火山",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"巧变",info:"你可以弃置一张手牌并跳过自己的一个阶段（准备阶段和结束阶段除外）。若你以此法跳过了摸牌阶段，则你可以获得至多两名其他角色的各一张手牌；若你以此法跳过了出牌阶段，则你可以移动场上的一张牌。"}]},
  {name:"邓艾",pack:"风林火山",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"屯田",info:"①当你于回合外失去牌后，你可以判定。若判定结果不为♥，则你将此牌置于你的武将牌上，称为“田”。②你计算与其他角色的距离时-X（X为你武将牌上“田”的数目）。"},{name:"凿险",info:"觉醒技，准备阶段，若你武将牌上至少拥有三张“田”，则你减1点体力上限，并获得技能【jixi】。"}]},
  {name:"孙策",pack:"风林火山",group:"吴",sex:"男",hp:4,lord:true,skills:[{name:"激昂",info:"每当你使用（指定目标后）或被使用（成为目标后）一张【决斗】或红色的【杀】时，你可以摸一张牌。"},{name:"魂姿",info:"觉醒技，准备阶段，若你的体力值为1，你减1点体力上限，并获得技能【reyingzi】和【gzyinghun】。"},{name:"制霸",info:"主公技，其他吴势力角色的出牌阶段限一次，其可与你进行一次拼点。若该角色没赢，你可以获得双方拼点的牌。若你已发动过【hunzi】，你可以拒绝此拼点。"}]},
  {name:"张昭张纮",pack:"风林火山",group:"吴",sex:"男",hp:3,lord:false,skills:[{name:"直谏",info:"出牌阶段，你可以将手牌中的一张装备牌置于一名其他角色装备区里（不得替换原装备），然后摸一张牌。"},{name:"固政",info:"其他角色的弃牌阶段结束时，你可以令其获得本阶段内进入弃牌堆的牌中的一张，然后你获得其余的牌。"}]},
  {name:"蔡琰",pack:"风林火山",group:"群",sex:"女",hp:3,lord:false,skills:[{name:"悲歌",info:"当有角色受到【杀】造成的伤害后，你可以弃一张牌，并令其进行一次判定，若判定结果为：♥该角色回复1点体力；♦︎该角色摸两张牌；♣伤害来源弃两张牌；♠伤害来源将其武将牌翻面。"},{name:"断肠",info:"锁定技，杀死你的角色失去当前的所有技能。"}]},
  {name:"左慈",pack:"风林火山",group:"群",sex:"男",hp:3,lord:false,skills:[{name:"化身",info:"①游戏开始时，你随机将武将牌堆中的两张牌扣置于武将牌上（均称为“化身牌”），选择并亮出一张“化身牌”并声明该武将牌上的一个技能，你拥有该技能且同时将性别和势力属性变成与该武将相同直到该化身被替换（你不可声明限定技、觉醒技、隐匿技、使命技、主公技等特殊技能）。②回合开始时或回合结束时，你重新可以选择一张“化身牌”并声明该武将牌上的一个技能。"},{name:"新生",info:"当你受到1点伤害后，你可以获得一张“化身牌”。"}]}
]
const multi = ['wugu', 'taoyuan', 'nanman', 'wanjian']
const targeted = ['lebu', 'sha', 'huosha', 'leisha', 'juedou', 'shunshou', 'guohe', 'bingliang', 'huogong', 'jiedao', 'jieyin', 'fanjian']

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
<div data-part="tabs">
<button type="button" data-tab="cards">牌库图鉴</button>
<button type="button" data-tab="heroes">武将图鉴</button>
</div>
<p data-part="counts"></p>
<div data-part="catalog"></div>
<p data-part="detail"></p>
<small>适配自 <a href="https://github.com/libnoname/noname/tree/9fae6c85849ceecbce4716f1a101d38a8370964d/apps/core">无名杀标准包 / 神华 / 军争</a> · <a href="/chat-duel/GPL.txt">GPL-3.0</a> · <a href="/chat-duel-standard.js">规则源码</a> · <a href="/chat-duel.js">群聊源码</a><br>其余牌面图标来自 <a href="https://openmoji.org/">OpenMoji</a> 15.1 · <a href="/chat-duel/CC-BY-SA.txt">CC BY-SA 4.0</a></small>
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
      linked: false,
      drunk: false,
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
      damage(killer = room.source, nature = '', extra = 0) {
        let num = 1 + extra
        if (this.armor?.name === 'tengjia' && nature === 'fire' && !room.piercing) num++
        if (this.armor?.name === 'baiyin' && num > 1 && !room.piercing) num = 1
        const linked = Boolean(this.linked) && nature && !room.chaining
        this.hp = Math.max(0, this.hp - num)
        note(
          this.name +
            ' 受到 ' +
            num +
            ' 点' +
            (nature === 'fire' ? '火焰' : nature === 'thunder' ? '雷电' : '') +
            '伤害 · ' +
            this.hp +
            '/' +
            this.maxHp,
        )
        if (!this.hp) {
          const peach =
            this.hand.find((c) => c.name === 'tao') ||
            (this.hand.find((c) => c.name === 'jiu') && this)
          const save = this.hand.find((c) => c.name === 'tao' || c.name === 'jiu')
          if (save) {
            discard(this, save)
            playLog(this, save, [this])
            this.recover()
          } else {
            clearCards(this)
            note(this.name + ' 已离场 ' + this.identity)
            settle(this, killer)
          }
        }
        if (linked && this.hp) {
          room.chaining = true
          for (const other of alive()) {
            if (other !== this && other.linked) other.damage(killer, nature)
          }
          room.chaining = false
        }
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
      case 'huosha':
      case 'leisha':
        return canSha(player, card)
      case 'tao':
        return rules.tao.enable(card, player)
      case 'jiu':
        return !player.drunk
      case 'taoyuan':
        return alive().some((p) => p.isDamaged())
      case 'shandian':
        return !player.judge.some((c) => c.name === 'shandian')
      case 'lebu':
      case 'bingliang':
      case 'shunshou':
      case 'guohe':
      case 'huogong':
      case 'jiedao':
        return alive().some((p) => canTarget(player, card, p))
      case 'tiesuo':
        return alive().length > 0
      default:
        return true
    }
  }
  function canZhangba(player) {
    return player.weapon?.name === 'zhangba' && player.hand.length >= 2
  }
  function canUse(player, card) {
    if (nativeUse(player, card)) return true
    if (player.role === '赵云' && card.name === 'shan')
      return canSha(player, viewed(card, 'sha'))
    if (
      canDuanliang(player, card) &&
      alive().some((p) => canTarget(player, viewed(card, 'bingliang'), p))
    )
      return true
    return false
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
    if (shaNames.includes(card.name)) {
      const range = weaponRange[player.weapon?.name] || 1
      if (distance <= range) return true
      return player.role === '黄忠' && distance <= card.rank
    }
    if (card.name === 'huogong') return target.hand.length > 0
    if (card.name === 'jiedao')
      return (
        target.weapon &&
        alive().some(
          (p) =>
            p !== target &&
            distanceTo(target, p) <= (weaponRange[target.weapon.name] || 1),
        )
      )
    if (card.name === 'tiesuo') return true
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
        (type === 'sha' && shaNames.includes(c.name)) ||
        (player.role === '赵云' &&
          ((type === 'shan' && shaNames.includes(c.name)) ||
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
  function attackRange(player) {
    return weaponRange[player.weapon?.name] || 1
  }
  async function slash(player, target, card, nature) {
    let extra = player.drunk ? 1 : 0
    if (player.drunk) {
      player.drunk = false
      note(player.name + ' 的【酒】使此杀伤害 +1')
    }
    if (player.weapon?.name === 'guding' && !target.hand.length) extra++
    let locked = false
    if (player.role === '黄忠') {
      if (target.hand.length <= player.hand.length + 1) {
        locked = true
        extra += target.hp >= player.hp ? 1 : 0
        note(player.name + ' 发动「烈弓」· 不可响应' + (extra ? '、伤害+1' : ''))
      } else if (target.hp >= player.hp) extra++
    }
    if (player.weapon?.name === 'cixiong' && player.sex !== target.sex) {
      const discardCard =
        target === hero()
          ? await ask('雌雄双股剑 · 弃一张手牌，否则对方摸牌', target.hand.slice(), '不弃')
          : target.hand[0]
      if (discardCard) discard(target, discardCard)
      else {
        player.draw(1)
        note(player.name + ' 发动「雌雄双股剑」，摸一张牌')
      }
    }
    if (!locked) {
      const blocked = await request(target, 'shan', player)
      if (blocked.bool) {
        if (player.weapon?.name === 'qinglong') {
          const follow = player.hand.find((c) => shaNames.includes(c.name) && canUse(player, c))
          if (follow) {
            note(player.name + ' 发动「青龙偃月刀」，继续出杀')
            player.attacks--
            await use(player, follow, target)
            return
          }
        }
        if (player.weapon?.name === 'guanshi') {
          const pile = player.hand.concat(equipment(player)).filter((c) => c.name !== 'guanshi')
          if (pile.length >= 2) {
            for (const choice of pile.slice(-2)) {
              if (player.hand.includes(choice)) discard(player, choice)
              else {
                player[slots[choice.name]] = null
                room.discard.push(choice)
                xiaoji(player)
              }
            }
            note(player.name + ' 发动「贯石斧」，此杀仍造成伤害')
            await hitSha(player, target, nature, extra)
          }
        }
        return
      }
    }
    await hitSha(player, target, nature, extra)
  }
  async function hitSha(player, target, nature, extra) {
    if (player.weapon?.name === 'hanbing' && (target.hand.length || equipment(target).length)) {
      note(player.name + ' 发动「寒冰剑」，改为弃牌')
      for (let i = 0; i < 2; i++) {
        if (!target.hp) break
        const card = equipment(target)[0] || target.hand[0]
        if (!card) break
        if (target.hand.includes(card)) discard(target, card)
        else {
          target[slots[card.name]] = null
          room.discard.push(card)
          xiaoji(target)
        }
      }
      return
    }
    if (player.weapon?.name === 'qilin') {
      const horse = target.offense || target.defense
      if (horse) {
        target[slots[horse.name]] = null
        room.discard.push(horse)
        xiaoji(target)
        note(player.name + ' 发动「麒麟弓」，弃置坐骑')
      }
    }
    target.damage(player, nature, extra)
  }
  async function fireAttack(player, target) {
    const shown =
      target === hero()
        ? await ask('火攻 · 展示一张手牌', target.hand.slice(), '展示第一张')
        : target.hand[0]
    if (!shown) return
    note(target.name + ' 展示 ' + face(shown) + names[shown.name])
    const match = player.hand.find((c) => c.suit === shown.suit)
    const dumped =
      player === hero()
        ? await ask('火攻 · 弃置同花色手牌', player.hand.filter((c) => c.suit === shown.suit), '放弃')
        : match
    if (!dumped) return
    discard(player, dumped)
    target.damage(player, 'fire')
  }
  async function borrowedBlade(player, holder) {
    const options = alive().filter(
      (p) =>
        p !== holder &&
        distanceTo(holder, p) <= attackRange(holder),
    )
    const victim =
      player === hero()
        ? room.secondTarget || options[0]
        : options[0]
    if (!victim) return
    const sha = holder.hand.find((c) => shaNames.includes(c.name))
    const used =
      holder === hero()
        ? await ask('借刀杀人 · 对 ' + victim.name + ' 出杀', holder.hand.filter((c) => shaNames.includes(c.name)), '交出武器')
        : sha
    if (used) await use(holder, used, victim)
    else if (holder.weapon) {
      const weapon = holder.weapon
      holder.weapon = null
      player.hand.push(weapon)
      xiaoji(holder)
      note(player.name + ' 获得 ' + holder.name + ' 的【' + names[weapon.name] + '】')
    }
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
    if (room.zhangbaPair && player.hand.includes(room.zhangbaPair)) {
      discard(player, room.zhangbaPair)
      note(player.name + ' 发动「丈八蛇矛」，两张手牌当杀')
      room.zhangbaPair = null
    }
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
    if (shaNames.includes(key)) player.attacks++
    if (key === 'jiu') {
      player.drunk = true
      note(player.name + ' 使用【酒】，本回合下一张杀伤害 +1')
      room.discard.push(raw)
      return
    }
    if (key === 'tiesuo') {
      const marks = []
      if (target) marks.push(target)
      else marks.push(player)
      if (room.secondTarget && room.secondTarget !== marks[0]) marks.push(room.secondTarget)
      for (const victim of marks) {
        if (victim !== player) {
          const counter = await request(victim, 'wuxie', player)
          if (counter.bool) continue
        }
        victim.linked = !victim.linked
        note(victim.name + (victim.linked ? ' 横置' : ' 解除横置'))
      }
      room.secondTarget = null
      room.discard.push(raw)
      return
    }
    room.piercing = shaNames.includes(key) && player.weapon?.name === 'qinggang'
    if (key === 'sha' && player.weapon?.name === 'zhuque') {
      card = viewed(card, 'huosha')
      note(player.name + ' 发动「朱雀羽扇」，此杀视为火杀')
    }
    const strike = shaNames.includes(card.name) || shaNames.includes(key)
    for (const victim of targets) {
      if (room.ended) break
      if (!victim.hp) continue
      const nature =
        card.name === 'huosha' || key === 'huosha'
          ? 'fire'
          : card.name === 'leisha' || key === 'leisha'
            ? 'thunder'
            : ''
      if (
        strike &&
        !nature &&
        !room.piercing &&
        victim.armor?.name === 'tengjia'
      ) {
        note(victim.name + ' 的藤甲使普通杀无效')
        continue
      }
      if (
        (key === 'nanman' || key === 'wanjian') &&
        victim.armor?.name === 'tengjia' &&
        !room.piercing
      ) {
        note(victim.name + ' 的藤甲使【' + names[key] + '】无效')
        continue
      }
      if (
        strike &&
        !nature &&
        !room.piercing &&
        victim.armor?.name === 'renwang' &&
        color(card) === 'black'
      ) {
        note(victim.name + ' 的仁王盾挡下了黑杀')
        continue
      }
      if (victim !== player && !strike && key !== 'taoyuan') {
        const counter = await request(victim, 'wuxie', player)
        if (counter.bool) continue
      }
      if (key === 'guohe' || key === 'shunshou')
        await takeCard(player, victim, key === 'shunshou')
      else if (key === 'huogong') await fireAttack(player, victim)
      else if (key === 'jiedao') await borrowedBlade(player, victim)
      else if (strike) await slash(player, victim, card, nature)
      else await rules[key].content({ card, target: victim }, null, player)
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
    player.drunk = false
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
      'cixiong',
      'qinglong',
      'zhangba',
      'guanshi',
      'fangtian',
      'qilin',
      'hanbing',
      'guding',
      'zhuque',
      'bagua',
      'renwang',
      'tengjia',
      'baiyin',
      'hualiu',
      'jiu',
      'huosha',
      'leisha',
      'sha',
      'shan',
      'huogong',
      'tiesuo',
      'jiedao',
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
          current.drunk = false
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
    room.selected = room.target = room.inspect = room.rawCard = room.secondTarget = room.zhangbaPair = null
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
    const shown = name === 'huosha' || name === 'leisha' ? 'sha' : name
    const img = node('img')
    img.alt = names[name] || ''
    img.src = illustrated[shown]
      ? '/chat-duel/art/' + illustrated[shown] + '.png'
      : '/chat-duel/icons/' + shown + '.png'
    img.onerror = () => {
      img.replaceWith(node('b', (names[name] || name)[0], 'duel-fallback'))
    }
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
      if (room.selected.name === 'jiedao' && room.target && p !== room.target) {
        if (distanceTo(room.target, p) <= attackRange(room.target)) {
          room.secondTarget = p
          render()
        }
        return
      }
      if (room.selected.name === 'tiesuo' && room.target && p !== room.target) {
        room.secondTarget = p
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
      if (room.selected) {
        if (room.selected.name === 'jieyin' || room.selected.name === 'fanjian')
          seat.disabled = !canSkill(hero(), room.selected.name, p)
        else if (room.selected.name === 'jiedao' && room.target)
          seat.disabled =
            p === room.target ||
            distanceTo(room.target, p) > attackRange(room.target)
        else if (room.selected.name === 'tiesuo' && room.target)
          seat.disabled = false
        else
          seat.disabled =
            !targeted.includes(room.selected.name) ||
            !canTarget(hero(), room.selected, p)
      }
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
      hero().weapon?.name === 'zhangba' &&
      hero().hand.length >= 2 &&
      !shaNames.includes(inspect.name)
    ) {
      el('targets').append(
        button('丈八当杀', () => {
          const other = hero().hand.find((c) => c !== inspect)
          room.selected = viewed(inspect, 'sha')
          room.rawCard = inspect
          room.zhangbaPair = other
          room.picking = true
          controls()
        }),
      )
    }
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
  let atlasTab = 'cards'
  function showAtlas(tab) {
    atlasTab = tab
    const catalog = el('catalog')
    catalog.replaceChildren()
    el('detail').textContent = ''
    for (const btn of el('tabs').querySelectorAll('button'))
      btn.setAttribute('aria-pressed', btn.dataset.tab === tab)
    if (tab === 'cards') {
      el('counts').textContent =
        '牌库图鉴 · ' +
        Object.keys(names).length +
        ' 种 ' +
        deck.length +
        ' 张 · 待摸 ' +
        room.pile.length +
        ' · 弃牌 ' +
        room.discard.length
      for (const [key, name] of Object.entries(names)) {
        const item = button(
          name + ' ×' + deck.filter((c) => c[2] === key).length,
          () => {
            el('detail').textContent = name + ' · ' + (help[key] || '效果待接入')
            for (const other of catalog.children)
              other.setAttribute('aria-pressed', item === other)
          },
        )
        item.prepend(icon(key))
        catalog.append(item)
      }
    } else {
      const seated = new Set(room.players.map((p) => p.role))
      el('counts').textContent =
        '武将图鉴 · 标准包 ' +
        atlas.filter((h) => h.pack === '标准').length +
        ' · 风林火山 ' +
        atlas.filter((h) => h.pack === '风林火山').length +
        ' · 当前座位技能已接入'
      let current
      for (const hero of atlas) {
        const item = button(
          hero.name + ' ' + hero.skills.map((sk) => sk.name).join(' '),
          () => {
            current = item
            el('detail').textContent =
              hero.group +
              ' · ' +
              hero.sex +
              ' · ' +
              hero.hp +
              ' 血' +
              (hero.lord ? ' · 主公技' : '') +
              ' · ' +
              hero.pack +
              (seated.has(hero.name) ? ' · 本桌已接入' : ' · 图鉴') +
              '\n' +
              hero.skills.map((sk) => sk.name + '：' + sk.info).join('\n')
            for (const other of catalog.children)
              other.setAttribute('aria-pressed', item === other)
          },
        )
        item.prepend(node('b', hero.group, 'duel-group ' + hero.group))
        if (seated.has(hero.name)) item.setAttribute('data-seated', 'true')
        catalog.append(item)
      }
      const mine = [...catalog.children].find((item) => item.getAttribute('data-seated'))
      ;(mine || catalog.firstChild).click()
      return
    }
    catalog.firstChild?.click()
  }
  el('skills').onclick = () => {
    showAtlas('heroes')
    el('guide').showModal()
  }
  el('library').onclick = () => {
    showAtlas('cards')
    el('guide').showModal()
  }
  el('tabs').onclick = (event) => {
    const tab = event.target.dataset.tab
    if (tab) showAtlas(tab)
  }
  el('close').onclick = () => el('guide').close()
  return { open, close, destroy }
}
