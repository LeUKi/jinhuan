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
  muniu: '宝物 · 出牌阶段限一次，自动将第一张手牌扣于木牛下，可当手牌使用或打出。模拟桌暂不支持转移木牛。',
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
const equipmentSlots = ['weapon', 'armor', 'offense', 'defense', 'treasure']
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
  muniu: 'treasure',
}
const suits = { spade: '♠', heart: '♥', diamond: '♦', club: '♣' }
const skillNames = {
  jieyin: '结姻',
  fanjian: '反间',
  duanliang: '断粮',
  kurou: '苦肉',
  zhiheng: '制衡',
  qingnang: '青囊',
  rende: '仁德',
  lijian: '离间',
  qiangxi: '强袭',
  tiaoxin: '挑衅',
  luanwu: '乱武',
  tianyi: '天义',
  zhijian: '直谏',
  quhu: '驱虎',
  shensu: '神速',
  luanji: '乱击',
  muniu: '木牛',
}
function heroByName(name) {
  return atlas.find((h) => h.name === name)
}
function hasSkill(player, name) {
  return Boolean(player?.skills?.some((sk) => sk.name === name))
}
function suitOf(player, card) {
  if (hasSkill(player, '红颜') && card.suit === 'spade') return 'heart'
  return card.suit
}
function colorOf(player, card) {
  return ['heart', 'diamond'].includes(suitOf(player, card)) ? 'red' : 'black'
}
const basics = ['sha', 'huosha', 'leisha', 'shan', 'tao', 'jiu']
const tricks = [
  'wugu',
  'taoyuan',
  'nanman',
  'wanjian',
  'wuzhong',
  'juedou',
  'shunshou',
  'guohe',
  'wuxie',
  'huogong',
  'tiesuo',
  'jiedao',
]
const delayed = ['lebu', 'shandian', 'bingliang']
const playableSkills = new Set([
  '枭姬', '结姻', '龙胆', '英姿', '反间', '烈弓', '断粮', '截辎', '武圣', '咆哮',
  '马术', '空城', '谦逊', '奇才', '集智', '克己', '连营', '闭月', '苦肉', '制衡',
  '青囊', '仁德', '倾国', '急救', '奇袭', '国色', '奸雄', '护驾', '反馈', '鬼才',
  '刚烈', '突袭', '裸衣', '天妒', '遗计', '洛神', '观星', '铁骑', '流离', '无双',
  '离间', '激将', '救援', '八阵', '火计', '看破', '连环', '涅槃', '祸首', '巨象',
  '帷幕', '红颜', '酒池', '肉林', '享乐', '完杀', '据守', '节命', '行殇', '放逐',
  '激昂', '雷击', '鬼道', '双雄', '再起', '烈刃', '好施', '英魂', '狂骨', '强袭',
  '挑衅', '乱击', '天义', '直谏', '鞬出', '乱武', '驱虎', '天香', '悲歌', '神速',
  '血裔', '断肠', '崩坏',
])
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
const targeted = ['lebu', 'sha', 'huosha', 'leisha', 'juedou', 'shunshou', 'guohe', 'bingliang', 'huogong', 'jiedao', 'tiesuo', 'jieyin', 'fanjian', 'lijian', 'qiangxi', 'tiaoxin', 'tianyi', 'zhijian', 'quhu', 'rende', 'qingnang']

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
<dialog data-part="pickHero">
<form method="dialog"><h3>选择武将</h3><button>关闭</button></form>
<p data-part="pickHint">开局前可为每个座位选择标准包或风林火山武将。</p>
<div data-part="heroPacks"></div>
<div data-part="heroList"></div>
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
    if (index >= 0) {
      const last = player.hand.length === 1
      player.hand.splice(index, 1)
      if (last && hasSkill(player, '连营') && player.hp) {
        player.draw(1)
        note(player.name + ' 发动「连营」，摸一张牌')
      }
      return 'hand'
    }
    const cargo = player.cargo || []
    const j = cargo.indexOf(card)
    if (j >= 0) {
      cargo.splice(j, 1)
      return 'cargo'
    }
    throw Error('牌已离手')
  }
  function discard(player, card) {
    remove(player, card)
    room.discard.push(card)
  }
  function createPlayer([name, role], playerid) {
    const hero = heroByName(role) || atlas[0]
    return {
      name,
      role: hero.name,
      playerid,
      sex: hero.sex === '女' ? 'female' : 'male',
      group: hero.group,
      hp: hero.hp,
      maxHp: hero.hp,
      skills: hero.skills,
      judge: [],
      identity: '',
      hand: [],
      weapon: null,
      armor: null,
      attacks: 0,
      usedSkill: {},
      linked: false,
      drunk: false,
      cargo: [],
      treasure: null,
      facedown: false,
      limited: {},
      marks: [],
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
      async damage(killer = room.source, nature = '', extra = 0) {
        let num = 1 + extra
        if (this.armor?.name === 'tengjia' && nature === 'fire' && !room.piercing) num++
        if (this.armor?.name === 'baiyin' && num > 1 && !room.piercing) num = 1
        if (hasSkill(this, '天香') && this.hand.some((c) => suitOf(this, c) === 'heart') && killer) {
          const redirected = await tianxiang(this, killer, nature)
          if (redirected) return
        }
        const linked = Boolean(this.linked) && nature && !room.chaining
        const card = room.damageCard
        room.damageCard = null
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
        await afterDamage(this, killer, num, card, nature)
        if (!this.hp) await dying(this, killer)
        if (linked && this.hp) {
          room.chaining = true
          for (const other of alive()) {
            if (other !== this && other.linked) await other.damage(killer, nature)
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
    for (const card of player.judge) delete card.viewedAs
    room.discard.push(
      ...player.hand.splice(0),
      ...(player.cargo || []).splice(0),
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
    if (player.weapon?.name === 'zhuge' || hasSkill(player, '咆哮')) return Infinity
    let extra = 0
    if (player.tianyi) extra++
    if (player.qimou) extra += player.qimou
    return rules.sha.usable + extra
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
        if (player.tianyi?.blocked) return false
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
  function conversions(player, card) {
    const out = []
    if (hasSkill(player, '龙胆') && card.name === 'shan') out.push('sha')
    if (
      hasSkill(player, '武圣') &&
      colorOf(player, card) === 'red' &&
      !shaNames.includes(card.name)
    )
      out.push('sha')
    if (
      hasSkill(player, '奇袭') &&
      colorOf(player, card) === 'black' &&
      card.name !== 'guohe'
    )
      out.push('guohe')
    if (
      hasSkill(player, '国色') &&
      suitOf(player, card) === 'diamond' &&
      card.name !== 'lebu'
    )
      out.push('lebu')
    if (canDuanliang(player, card) && card.name !== 'bingliang') out.push('bingliang')
    if (
      hasSkill(player, '火计') &&
      colorOf(player, card) === 'red' &&
      card.name !== 'huogong'
    )
      out.push('huogong')
    if (
      hasSkill(player, '连环') &&
      suitOf(player, card) === 'club' &&
      card.name !== 'tiesuo'
    )
      out.push('tiesuo')
    if (
      hasSkill(player, '酒池') &&
      suitOf(player, card) === 'spade' &&
      card.name !== 'jiu'
    )
      out.push('jiu')
    if (
      hasSkill(player, '双雄') &&
      player.shuangxiong &&
      colorOf(player, card) !== player.shuangxiong &&
      card.name !== 'juedou'
    )
      out.push('juedou')
    return out
  }
  function convertName(player, card) {
    return conversions(player, card).find((name) => nativeUse(player, viewed(card, name))) || card.name
  }
  function canUse(player, card) {
    if (nativeUse(player, card)) return true
    return conversions(player, card).some((name) =>
      nativeUse(player, viewed(card, name)),
    )
  }
  function canDuanliang(player, card) {
    return (
      hasSkill(player, '断粮') &&
      colorOf(player, card) === 'black' &&
      (basics.includes(card.name) || slots[card.name])
    )
  }
  function onceSkill(player, skill) {
    if (skill === 'rende' || skill === 'kurou' || skill === 'luanji') return false
    if (skill === 'qiangxi') return (player.usedSkill.qiangxi || 0) >= 2
    return Boolean(player.usedSkill[skill])
  }
  function canSkill(player, skill, target) {
    if (!player.hp || onceSkill(player, skill)) return false
    if (skill === 'jieyin') {
      if (!hasSkill(player, '结姻') || player.hand.length < 2) return false
      if (!target) return alive().some((p) => canSkill(player, skill, p))
      return (
        target.hp &&
        target !== player &&
        target.sex === 'male' &&
        target.isDamaged()
      )
    }
    if (skill === 'fanjian') {
      if (!hasSkill(player, '反间') || !player.hand.length) return false
      if (!target) return alive().some((p) => canSkill(player, skill, p))
      return target.hp && target !== player
    }
    if (skill === 'kurou') return hasSkill(player, '苦肉')
    if (skill === 'zhiheng')
      return hasSkill(player, '制衡') && (player.hand.length || equipment(player).length)
    if (skill === 'qingnang') {
      if (!hasSkill(player, '青囊') || !player.hand.length) return false
      if (!target) return alive().some((p) => p.isDamaged())
      return target.hp && target.isDamaged()
    }
    if (skill === 'rende') {
      if (!hasSkill(player, '仁德') || player.hand.length === 0) return false
      if (!target) return alive().some((p) => p !== player)
      return target.hp && target !== player
    }
    if (skill === 'lijian') {
      if (!hasSkill(player, '离间') || !cardsOf(player).length) return false
      const males = alive().filter((p) => p !== player && p.sex === 'male')
      if (!target) return males.length >= 2
      return males.includes(target)
    }
    if (skill === 'qiangxi') {
      if (!hasSkill(player, '强袭')) return false
      if ((player.usedSkill.qiangxiList || []).includes(target)) return false
      if (!target) return alive().some((p) => p !== player)
      return target.hp && target !== player
    }
    if (skill === 'tiaoxin') {
      if (!hasSkill(player, '挑衅')) return false
      if (!target)
        return alive().some(
          (p) => p !== player && distanceTo(p, player) <= attackRange(p),
        )
      return (
        target.hp &&
        target !== player &&
        distanceTo(target, player) <= attackRange(target)
      )
    }
    if (skill === 'luanwu')
      return hasSkill(player, '乱武') && !player.limited?.luanwu
    if (skill === 'tianyi') {
      if (!hasSkill(player, '天义') || !player.hand.length) return false
      if (!target)
        return alive().some((p) => p !== player && p.hand.length)
      return target.hp && target !== player && target.hand.length
    }
    if (skill === 'zhijian') {
      if (!hasSkill(player, '直谏')) return false
      const gear = player.hand.filter((c) => slots[c.name] && slots[c.name] !== 'treasure')
      if (!gear.length) return false
      if (!target)
        return alive().some(
          (p) => p !== player && gear.some((c) => !p[slots[c.name]]),
        )
      return target.hp && target !== player && gear.some((c) => !target[slots[c.name]])
    }
    if (skill === 'quhu') {
      if (!hasSkill(player, '驱虎') || !player.hand.length) return false
      if (!target)
        return alive().some((p) => p !== player && p.hp > player.hp && p.hand.length)
      return target.hp > player.hp && target !== player && target.hand.length
    }
    if (skill === 'shensu') {
      if (!hasSkill(player, '神速')) return false
      if (!target) return alive().some((p) => p !== player)
      return target.hp && target !== player
    }
    if (skill === 'muniu')
      return player.weapon?.name !== 'muniu' && player.treasure?.name === 'muniu' && player.hand.length && !player.usedSkill.muniu
    return false
  }
  function distanceTo(player, target) {
    const circle = alive()
    const gap = Math.abs(circle.indexOf(player) - circle.indexOf(target))
    return Math.max(
      1,
      Math.min(gap, circle.length - gap) +
        Number(!!target.defense) -
        Number(!!player.offense) -
        Number(hasSkill(player, '马术')),
    )
  }
  function cardsOf(player) {
    return player.hand.concat(player.cargo || [])
  }
  function canTarget(player, card, target) {
    if (!target.hp || (player === target && card.name !== 'tiesuo')) return false
    if (hasSkill(target, '空城') && !target.hand.length && (shaNames.includes(card.name) || card.name === 'juedou'))
      return false
    if (hasSkill(target, '谦逊') && (card.name === 'shunshou' || card.name === 'lebu'))
      return false
    if (hasSkill(target, '帷幕') && tricks.concat(delayed).includes(card.name) && color(card) === 'black')
      return false
    if (card.name === 'jieyin' || card.name === 'fanjian' || skillNames[card.name])
      return canSkill(player, card.name, target)
    if (card.name === 'lebu')
      return !target.judge.some((c) => (c.viewedAs || c.name) === 'lebu')
    if (card.name === 'bingliang') {
      if (target.judge.some((c) => (c.viewedAs || c.name) === 'bingliang')) return false
      const distance = distanceTo(player, target)
      return distance <= 1 || (hasSkill(player, '断粮') && target.hand.length >= player.hand.length)
    }
    const distance = distanceTo(player, target)
    if (shaNames.includes(card.name)) {
      const range = weaponRange[player.weapon?.name] || 1
      if (distance <= range || (player.tianyi && !player.tianyi.blocked)) return true
      return hasSkill(player, '烈弓') && distance <= card.rank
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
    if (card.name === 'shunshou' && distance > 1 && !hasSkill(player, '奇才')) return false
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
  async function drawJudge(player, label) {
    let result = pull()
    for (const p of alive()) {
      if (hasSkill(p, '鬼才') && p.hand.length) {
        const card =
          p === hero()
            ? await ask('鬼才 · 代替' + player.name + '的判定', p.hand.slice(), '不改')
            : null
        if (card) {
          room.discard.push(result)
          remove(p, card)
          result = card
          note(p.name + ' 发动「鬼才」，打出 ' + face(card))
          break
        }
      }
      if (hasSkill(p, '鬼道')) {
        const blacks = cardsOf(p)
          .concat(equipment(p))
          .filter((c) => colorOf(p, c) === 'black')
        const card =
          p === hero()
            ? await ask('鬼道 · 代替' + player.name + '的判定', blacks, '不改')
            : null
        if (card) {
          room.discard.push(result)
          if (p.hand.includes(card) || (p.cargo || []).includes(card)) remove(p, card)
          else {
            p[slots[card.name]] = null
            xiaoji(p)
          }
          result = card
          note(p.name + ' 发动「鬼道」，打出 ' + face(card))
          break
        }
      }
    }
    if (hasSkill(player, '红颜') && result.suit === 'spade') {
      result = { ...result, suit: 'heart', reddened: true }
    }
    note(player.name + ' ' + label + ' 判定 ' + face(result))
    if (hasSkill(player, '天妒')) {
      if (room.discard.includes(result))
        room.discard.splice(room.discard.indexOf(result), 1)
      if (!player.hand.includes(result)) player.hand.push(result)
      note(player.name + ' 发动「天妒」，获得判定牌')
    } else if (!room.discard.includes(result)) room.discard.push(result)
    return result
  }
  async function dying(who, killer) {
    if (hasSkill(who, '涅槃') && !who.limited.niepan) {
      who.limited.niepan = true
      clearCards(who)
      who.hp = Math.min(3, who.maxHp)
      who.facedown = false
      who.linked = false
      who.draw(3)
      note(who.name + ' 发动「涅槃」，回复至 ' + who.hp + ' 点并摸三张牌')
      return
    }
    const actor = room.players[room.turn]
    const wansha = actor && hasSkill(actor, '完杀')
    const order = [who, ...alive().filter((p) => p !== who)]
    for (const savior of order) {
      if (who.hp) break
      if (wansha && savior !== who && savior !== actor) continue
      const res = await request(savior, 'tao', who)
      if (res.bool) {
        who.recover()
        if (
          hasSkill(who, '救援') &&
          who.identity === '主公' &&
          savior.group === '吴' &&
          savior !== who
        )
          who.recover()
      }
    }
    if (!who.hp) {
      if (hasSkill(who, '断肠') && killer && killer !== who) {
        killer.skills = []
        note(who.name + ' 发动「断肠」，' + killer.name + ' 失去所有技能')
      }
      const cards = [
        ...who.hand.splice(0),
        ...(who.cargo || []).splice(0),
        ...equipment(who),
        ...who.judge.splice(0),
      ]
      for (const slot of equipmentSlots) who[slot] = null
      for (const other of alive()) {
        if (hasSkill(other, '行殇') && other !== who) {
          other.hand.push(...cards)
          note(other.name + ' 发动「行殇」，获得 ' + who.name + ' 的牌')
          cards.length = 0
          break
        }
      }
      room.discard.push(...cards)
      note(who.name + ' 已离场 ' + who.identity)
      settle(who, killer)
    }
  }
  async function afterDamage(victim, killer, num, card, nature) {
    if (hasSkill(victim, '奸雄') && card && !room.jianxiongTaken) {
      const pile = room.discard.includes(card) ? room.discard : null
      if (pile) pile.splice(pile.indexOf(card), 1)
      victim.hand.push(card)
      room.jianxiongTaken = true
      note(victim.name + ' 发动「奸雄」，获得【' + names[card.name] + '】')
    }
    if (hasSkill(victim, '反馈') && killer && killer.hp && killer !== victim) {
      const taken = equipment(killer)[0] || killer.hand[0]
      if (taken) {
        if (killer.hand.includes(taken)) {
          remove(killer, taken)
          victim.hand.push(taken)
        } else {
          killer[slots[taken.name]] = null
          victim.hand.push(taken)
          xiaoji(killer)
        }
        note(victim.name + ' 发动「反馈」，获得 ' + killer.name + ' 的牌')
      }
    }
    if (hasSkill(victim, '刚烈') && killer && killer.hp && killer !== victim) {
      const result = await drawJudge(victim, '刚烈')
      if (result.suit !== 'heart') {
        let dumped = 0
        if (killer.hand.length >= 2) {
          if (killer === hero()) {
            for (let i = 0; i < 2; i++) {
              const card = await ask(
                '刚烈 · 弃置第 ' + (i + 1) + ' 张，否则受伤',
                killer.hand.slice(),
                '不弃受伤',
              )
              if (!card) {
                dumped = 0
                break
              }
              discard(killer, card)
              dumped++
            }
          } else {
            discard(killer, killer.hand[0])
            discard(killer, killer.hand[0])
            dumped = 2
          }
        }
        if (dumped < 2) await killer.damage(victim)
      }
    }
    if (hasSkill(victim, '遗计')) {
      for (let n = 0; n < num; n++) {
        const given = [pull(), pull()]
        if (victim === hero()) {
          for (const item of given) {
            const mates = alive()
            const pick =
              (await ask(
                '遗计 · 将【' + names[item.name] + '】交给谁',
                mates.map((p) => ({ name: 'yiji', suit: p.playerid, rank: 0, owner: p })),
                '自己获得',
              )) || { owner: victim }
            const dest = pick.owner || victim
            dest.hand.push(item)
            note(victim.name + ' 发动「遗计」，将牌交给 ' + dest.name)
          }
        } else {
          victim.hand.push(...given)
          note(victim.name + ' 发动「遗计」，获得两张牌')
        }
      }
    }
    if (hasSkill(victim, '节命')) {
      for (let n = 0; n < num; n++) {
        const dest =
          victim === hero()
            ? (
                (await ask(
                  '节命 · 令谁将手牌补至体力上限',
                  alive().map((p) => ({ name: 'jieming', suit: p.playerid, rank: 0, owner: p })),
                  '自己',
                )) || { owner: victim }
              ).owner
            : victim
        const need = Math.max(0, Math.min(5, dest.maxHp) - dest.hand.length)
        if (need) dest.draw(need)
        note(victim.name + ' 发动「节命」，' + dest.name + ' 将手牌补至 ' + dest.hand.length)
      }
    }
    if (hasSkill(victim, '放逐') && killer && killer !== victim) {
      const dest =
        victim === hero()
          ? (
              (await ask(
                '放逐 · 选择一名其他角色翻面',
                alive()
                  .filter((p) => p !== victim)
                  .map((p) => ({ name: 'fangzhu', suit: p.playerid, rank: 0, owner: p })),
                '跳过',
              )) || {}
            ).owner
          : alive().find((p) => p !== victim)
      if (dest) {
        dest.draw(victim.maxHp - victim.hp)
        dest.facedown = !dest.facedown
        note(victim.name + ' 发动「放逐」，' + dest.name + (dest.facedown ? ' 翻至背面' : ' 翻回正面'))
      }
    }
    if (hasSkill(killer, '狂骨') && killer && killer !== victim && distanceTo(killer, victim) <= 1) {
      for (let n = 0; n < num; n++) {
        if (killer.isDamaged()) killer.recover()
        else killer.draw(1)
        note(killer.name + ' 发动「狂骨」')
      }
    }
    if (hasSkill(victim, '悲歌') && nature === '' && card && shaNames.includes(card.name)) {
      /* handled in hitSha as 杀伤害后 */
    }
  }
  async function tianxiang(player, killer, nature) {
    const hearts = player.hand.filter((c) => suitOf(player, c) === 'heart')
    const card =
      player === hero()
        ? await ask('天香 · 弃一张红桃转移伤害', hearts, '不发动')
        : null
    if (!card) return false
    discard(player, card)
    const dest =
      player === hero()
        ? (
            (await ask(
              '天香 · 转移给谁',
              alive()
                .filter((p) => p !== player)
                .map((p) => ({ name: 'tianxiang', suit: p.playerid, rank: 0, owner: p })),
              '取消',
            )) || {}
          ).owner
        : alive().find((p) => p !== player)
    if (!dest) return false
    note(player.name + ' 发动「天香」，伤害转移给 ' + dest.name)
    await dest.damage(killer, nature)
    dest.draw(Math.min(5, dest.maxHp - dest.hp))
    return true
  }
  async function request(player, type, source) {
    const bagua =
      player.armor?.name === 'bagua' || (hasSkill(player, '八阵') && !player.armor)
    if (type === 'shan' && bagua && !room.piercing) {
      const judge = await drawJudge(player, '八卦阵')
      const success = color(judge) === 'red'
      note(player.name + ' 八卦阵 · ' + (success ? '视为出闪' : '未生效'))
      if (success) {
        await afterShan(player)
        return { bool: true, result: 'shaned' }
      }
    }
    if (
      type === 'shan' &&
      hasSkill(player, '护驾') &&
      player.identity === '主公' &&
      !room.askingHujia
    ) {
      room.askingHujia = true
      for (const other of alive()) {
        if (other === player || other.group !== '魏') continue
        const res = await request(other, 'shan', source)
        if (res.bool) {
          room.askingHujia = false
          note(player.name + ' 发动「护驾」，' + other.name + ' 打出闪')
          return res
        }
      }
      room.askingHujia = false
    }
    if (
      type === 'sha' &&
      hasSkill(player, '激将') &&
      player.identity === '主公' &&
      !room.askingJijiang
    ) {
      room.askingJijiang = true
      for (const other of alive()) {
        if (other === player || other.group !== '蜀') continue
        const res = await request(other, 'sha', source)
        if (res.bool) {
          room.askingJijiang = false
          note(player.name + ' 发动「激将」，' + other.name + ' 打出杀')
          return res
        }
      }
      room.askingJijiang = false
    }
    const pool = cardsOf(player)
    const choices = pool.filter((c) => {
      if (c.name === type || (type === 'sha' && shaNames.includes(c.name))) return true
      if (type === 'tao' && c.name === 'jiu' && player === source) return true
      if (hasSkill(player, '龙胆') && ((type === 'shan' && shaNames.includes(c.name)) || (type === 'sha' && c.name === 'shan'))) return true
      if (hasSkill(player, '倾国') && type === 'shan' && colorOf(player, c) === 'black') return true
      if (hasSkill(player, '武圣') && type === 'sha' && colorOf(player, c) === 'red') return true
      if (hasSkill(player, '急救') && type === 'tao' && colorOf(player, c) === 'red' && player !== room.players[room.turn]) return true
      if (hasSkill(player, '看破') && type === 'wuxie' && colorOf(player, c) === 'black') return true
      return false
    })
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
    const converted = card.name !== type && !(type === 'sha' && shaNames.includes(card.name))
    discard(player, card)
    playLog(player, converted ? viewed(card, type) : card, [source])
    if (converted)
      note(player.name + ' 将【' + names[card.name] + '】当【' + names[type] + '】打出')
    if (type === 'shan') await afterShan(player)
    return { bool: true, result: type === 'shan' ? 'shaned' : type === 'tao' ? 'tao' : 'sha' }
  }
  async function afterShan(player) {
    if (!hasSkill(player, '雷击')) return
    const dest =
      player === hero()
        ? (
            (await ask(
              '雷击 · 令谁判定',
              alive()
                .filter((p) => p !== player)
                .map((p) => ({ name: 'leiji', suit: p.playerid, rank: 0, owner: p })),
              '不发动',
            )) || {}
          ).owner
        : alive().find((p) => p !== player)
    if (!dest) return
    const result = await drawJudge(dest, '雷击')
    if (result.suit === 'club') {
      player.recover()
      await dest.damage(player, 'thunder')
    } else if (result.suit === 'spade') {
      await dest.damage(player, 'thunder', 1)
    }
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
      unequip(target, card)
    }
    if (steal) player.hand.push(card)
    else room.discard.push(card)
    const label =
      steal && hidden
        ? '一张手牌'
        : '【' + face(card) + ' ' + names[card.viewedAs || card.name] + '】'
    note(player.name + ' ' + verb + '了 ' + target.name + ' 的' + label)
    delete card.viewedAs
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
        const result = await drawJudge(player, names[kind])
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
        await player.damage(null, 'thunder', 2)
        if (!player.hp || room.ended) break
      } else if (!pass) {
        if (supply) skip.draw = true
        else skip.play = true
      }
    }
    if (skip.draw) {
      for (const other of alive()) {
        if (hasSkill(other, '截辎') && other !== player) {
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
    if (hasSkill(target, '流离') && cardsOf(target).concat(equipment(target)).length) {
      const moved = await liuli(target, player, card)
      if (moved) target = moved
    }
    if (hasSkill(target, '享乐')) {
      const basic = player.hand.find((c) => basics.includes(c.name))
      const dumped =
        player === hero()
          ? await ask('享乐 · 弃一张基本牌，否则杀无效', player.hand.filter((c) => basics.includes(c.name)), '不弃')
          : basic
      if (dumped) discard(player, dumped)
      else {
        note(target.name + ' 发动「享乐」，此杀无效')
        return
      }
    }
    if (
      (shaNames.includes(card.name) && color(card) === 'red') ||
      card.name === 'juedou'
    ) {
      for (const p of [player, target]) {
        if (hasSkill(p, '激昂')) {
          p.draw(1)
          note(p.name + ' 发动「激昂」，摸一张牌')
        }
      }
    }
    if (hasSkill(player, '鞬出') && (target.hand.length || equipment(target).length)) {
      const dumped = equipment(target)[0] || target.hand[0]
      if (target.hand.includes(dumped)) discard(target, dumped)
      else {
        target[slots[dumped.name]] = null
        room.discard.push(dumped)
        xiaoji(target)
      }
      note(player.name + ' 发动「鞬出」，弃置 ' + target.name + ' 的牌')
      if (slots[dumped.name]) {
        room.directHit = true
        note('此杀不可被闪响应')
      } else {
        target.hand.push(card)
        room.jianchuGive = true
      }
    }
    let extra = player.drunk ? 1 : 0
    if (player.drunk) {
      player.drunk = false
      note(player.name + ' 的【酒】使此杀伤害 +1')
    }
    if (player.luoyi) extra++
    if (player.weapon?.name === 'guding' && !target.hand.length) extra++
    let locked = Boolean(room.directHit)
    room.directHit = false
    if (hasSkill(player, '烈弓')) {
      if (target.hand.length <= player.hand.length + 1) {
        locked = true
        extra += target.hp >= player.hp ? 1 : 0
        note(player.name + ' 发动「烈弓」· 不可响应' + (extra ? '、伤害+1' : ''))
      } else if (target.hp >= player.hp) extra++
    }
    if (hasSkill(player, '铁骑') && !locked) {
      const result = await drawJudge(player, '铁骑')
      if (color(result) === 'red') {
        locked = true
        note(player.name + ' 发动「铁骑」，此杀不可被闪避')
      }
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
    let need = 1
    if (hasSkill(player, '无双')) need = 2
    if (hasSkill(player, '肉林') && target.sex === 'female') need = 2
    if (hasSkill(target, '肉林') && player.sex === 'female') need = 2
    if (player.tianyi && player.tianyi.extraTarget) {
      /* extra sha target handled separately */
    }
    if (!locked) {
      let shaned = 0
      while (shaned < need) {
        const blocked = await request(target, 'shan', player)
        if (!blocked.bool) break
        shaned++
      }
      if (shaned >= need) {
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
            await hitSha(player, target, nature, extra, card)
          }
        }
        return
      }
    }
    await hitSha(player, target, nature, extra, card)
  }
  async function liuli(target, attacker, card) {
    const options = alive().filter(
      (p) =>
        p !== target &&
        p !== attacker &&
        distanceTo(target, p) <= attackRange(target),
    )
    if (!options.length) return null
    const pay = cardsOf(target).concat(equipment(target))
    const dumped =
      target === hero()
        ? await ask('流离 · 弃一张牌转移杀', pay, '不发动')
        : null
    if (!dumped) return null
    if (target.hand.includes(dumped) || (target.cargo || []).includes(dumped))
      discard(target, dumped)
    else {
      target[slots[dumped.name]] = null
      room.discard.push(dumped)
      xiaoji(target)
    }
    const dest =
      target === hero()
        ? (
            (await ask(
              '流离 · 转移给谁',
              options.map((p) => ({ name: 'liuli', suit: p.playerid, rank: 0, owner: p })),
              options[0] && '自动',
            )) || { owner: options[0] }
          ).owner
        : options[0]
    if (!dest) return null
    note(target.name + ' 发动「流离」，将杀转移给 ' + dest.name)
    return dest
  }
  async function hitSha(player, target, nature, extra, card) {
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
    const before = target.hp
    await target.damage(player, nature, extra)
    if (before > target.hp) {
      if (hasSkill(player, '烈刃') && player.hand.length && target.hand.length) {
        const win = await pindian(player, target)
        if (win && (target.hand.length || equipment(target).length)) {
          const taken = equipment(target)[0] || target.hand[0]
          if (target.hand.includes(taken)) remove(target, taken)
          else {
            target[slots[taken.name]] = null
            xiaoji(target)
          }
          player.hand.push(taken)
          note(player.name + ' 发动「烈刃」，获得一张牌')
        }
      }
      if (hasSkill(player, '悲歌') || alive().some((p) => hasSkill(p, '悲歌'))) {
        for (const bard of alive().filter((p) => hasSkill(p, '悲歌'))) {
          const pay = cardsOf(bard).concat(equipment(bard))
          if (!pay.length) continue
          const dumped =
            bard === hero()
              ? await ask('悲歌 · 弃一张牌令 ' + target.name + ' 判定', pay, '不发动')
              : pay[0]
          if (!dumped) continue
          if (bard.hand.includes(dumped) || (bard.cargo || []).includes(dumped)) discard(bard, dumped)
          else {
            bard[slots[dumped.name]] = null
            room.discard.push(dumped)
            xiaoji(bard)
          }
          const result = await drawJudge(target, '悲歌')
          if (result.suit === 'heart') target.recover()
          else if (result.suit === 'diamond') target.draw(2)
          else if (result.suit === 'club' && player.hand.length) {
            discard(player, player.hand[0])
            if (player.hand.length) discard(player, player.hand[0])
          } else if (result.suit === 'spade') player.facedown = !player.facedown
        }
      }
    }
  }
  async function pindian(a, b) {
    if (!a.hand.length || !b.hand.length) return false
    const cardA =
      a === hero() ? await ask('拼点 · 你的牌', a.hand.slice(), '最小') : a.hand[0]
    const cardB =
      b === hero() ? await ask('拼点 · 你的牌', b.hand.slice(), '最小') : b.hand[0]
    if (!cardA || !cardB) return false
    discard(a, cardA)
    discard(b, cardB)
    note(
      a.name +
        ' 拼点 ' +
        face(cardA) +
        ' vs ' +
        b.name +
        ' ' +
        face(cardB) +
        (cardA.rank > cardB.rank ? ' · 赢' : ' · 没赢'),
    )
    return cardA.rank > cardB.rank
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
    await target.damage(player, 'fire')
  }
  async function borrowedBlade(player, holder, secondTarget) {
    const options = alive().filter(
      (p) =>
        p !== holder &&
        distanceTo(holder, p) <= attackRange(holder),
    )
    const victim = options.includes(secondTarget) ? secondTarget : options[0]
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
  async function use(player, card, target, asName, choice) {
    const played = asName && asName !== card.name ? viewed(card, asName) : card
    await resolveCard(player, played, target, card, choice)
  }
  function unequip(player, card) {
    if (card.name === 'muniu') room.discard.push(...(player.cargo || []).splice(0))
    player[slots[card.name]] = null
    if (card.name === 'baiyin' && player.hp) player.recover()
    xiaoji(player)
  }
  function xiaoji(player) {
    if (hasSkill(player, '枭姬') && player.hp) {
      player.draw(2)
      note(player.name + ' 发动「枭姬」，摸两张牌')
    }
  }
  async function resolveCard(player, card, target, raw = card, { secondTarget, zhangbaPair, extraTargets = [] } = {}) {
    room.source = player
    const key = card.name
    const extras = shaNames.includes(key) ? extraTargets : []
    const targets = multi.includes(key)
      ? alive().filter(
          (p) => key === 'taoyuan' || key === 'wugu' || p !== player,
        )
      : [target || player, ...extras].filter((p, i, arr) => p && arr.indexOf(p) === i)
    remove(player, raw)
    if (zhangbaPair && player.hand.includes(zhangbaPair)) {
      discard(player, zhangbaPair)
      note(player.name + (key === 'wanjian' ? ' 发动「乱击」，两张手牌当万箭齐发' : ' 发动「丈八蛇矛」，两张手牌当杀'))
    }
    playLog(player, card, targets)
    room.damageCard = raw
    room.jianxiongTaken = false
    if (card.viewedAs && !zhangbaPair) note(player.name + ' 将【' + names[raw.name] + '】当【' + names[key] + '】使用')
    if (hasSkill(player, '集智') && tricks.includes(key)) {
      player.draw(1)
      note(player.name + ' 发动「集智」，摸一张牌')
    }
    if (hasSkill(player, '裸衣') && player.luoyi && (shaNames.includes(key) || key === 'juedou')) {
      room.luoyiHit = true
    }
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
        const oldCard = player[slot]
        if (oldCard.name === 'muniu') room.discard.push(...(player.cargo || []).splice(0))
        room.discard.push(oldCard)
        xiaoji(player)
        if (oldCard.name === 'baiyin') player.recover()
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
      if (secondTarget && secondTarget !== marks[0]) marks.push(secondTarget)
      for (const victim of marks) {
        if (victim !== player) {
          const counter = await request(victim, 'wuxie', player)
          if (counter.bool) continue
        }
        victim.linked = !victim.linked
        note(victim.name + (victim.linked ? ' 横置' : ' 解除横置'))
      }
      room.discard.push(raw)
      return
    }
    room.piercing = shaNames.includes(key) && player.weapon?.name === 'qinggang'
    if (key === 'sha' && player.weapon?.name === 'zhuque') {
      card = viewed(card, 'huosha')
      note(player.name + ' 发动「朱雀羽扇」，此杀视为火杀')
    }
    const strike = shaNames.includes(card.name) || shaNames.includes(key)
    if (key === 'nanman') {
      const huoshou = alive().find((p) => hasSkill(p, '祸首'))
      if (huoshou) room.source = huoshou
    }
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
      if (key === 'nanman' && (hasSkill(victim, '祸首') || hasSkill(victim, '巨象'))) {
        note(victim.name + ' 的「' + (hasSkill(victim, '祸首') ? '祸首' : '巨象') + '」使南蛮入侵无效')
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
      else if (key === 'jiedao') await borrowedBlade(player, victim, secondTarget)
      else if (strike) await slash(player, victim, card, nature)
      else {
        const event = { card, target: victim }
        if (key === 'juedou') {
          event.shaReq = {}
          event.shaReq[player.playerid] = hasSkill(victim, '无双') ? 2 : 1
          event.shaReq[victim.playerid] = hasSkill(player, '无双') ? 2 : 1
        }
        await rules[key].content(event, null, player)
      }
    }
    if (key === 'nanman') {
      const scoop = alive().find((p) => hasSkill(p, '巨象') && p !== player)
      if (scoop && !room.jianxiongTaken) {
        scoop.hand.push(raw)
        room.jianxiongTaken = true
        note(scoop.name + ' 发动「巨象」，获得【南蛮入侵】')
      }
      const source = alive().find((p) => hasSkill(p, '祸首'))
      if (source) room.source = source
    }
    room.piercing = false
    room.damageCard = null
    if (!room.jianxiongTaken && !room.jianchuGive) room.discard.push(raw)
    room.jianchuGive = false
  }
  async function trim(player) {
    if (hasSkill(player, '克己') && !player.attacks) {
      note(player.name + ' 发动「克己」，跳过弃牌')
      return
    }
    const bonus = hasSkill(player, '血裔')
      ? 2 * alive().filter((p) => p !== player && p.group === '群').length
      : 0
    const count = player.hand.length - player.hp - bonus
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
  async function preparePhase(player) {
    if (hasSkill(player, '洛神')) await luoshen(player)
    if (hasSkill(player, '观星')) await guanxing(player)
    if (hasSkill(player, '英魂') && player.isDamaged()) await yinghun(player)
  }
  async function luoshen(player) {
    while (player.hp) {
      const result = await drawJudge(player, '洛神')
      if (color(result) === 'black') {
        if (room.discard[room.discard.length - 1] === result) room.discard.pop()
        if (!player.hand.includes(result)) player.hand.push(result)
        note(player.name + ' 发动「洛神」，获得 ' + face(result))
      } else break
    }
  }
  async function guanxing(player) {
    const n = Math.min(5, alive().length)
    const shown = []
    for (let i = 0; i < n; i++) shown.push(pull())
    note(player.name + ' 发动「观星」，观看牌堆顶 ' + n + ' 张')
    const bottom = []
    if (player === hero()) {
      const rest = shown.slice()
      while (rest.length) {
        const card = await ask('观星 · 置于牌堆底，剩余置顶', rest, '其余置顶')
        if (!card) break
        rest.splice(rest.indexOf(card), 1)
        bottom.push(card)
      }
      shown.length = 0
      shown.push(...rest)
    }
    room.pile.push(...shown.reverse())
    room.pile.unshift(...bottom)
  }
  async function yinghun(player) {
    const x = player.maxHp - player.hp
    const dest =
      player === hero()
        ? (
            (await ask(
              '英魂 · 令谁执行',
              alive()
                .filter((p) => p !== player)
                .map((p) => ({ name: 'yinghun', suit: p.playerid, rank: 0, owner: p })),
              '不发动',
            )) || {}
          ).owner
        : alive().find((p) => p !== player)
    if (!dest) return
    dest.draw(x)
    if (dest.hand.length) discard(dest, dest.hand[0])
    note(player.name + ' 发动「英魂」，' + dest.name + ' 摸 ' + x + ' 弃 1')
  }
  async function drawPhase(player, mine = false) {
    if (hasSkill(player, '突袭')) {
      const options = alive().filter((p) => p !== player && p.hand.length)
      if (options.length && (player === hero() || options.length)) {
        const picked = []
        if (player === hero()) {
          for (let i = 0; i < 2 && options.length; i++) {
            const choice = await ask(
              '突袭 · 获得谁的一张手牌',
              options
                .filter((p) => !picked.includes(p))
                .map((p) => ({ name: 'tuxi', suit: p.playerid, rank: 0, owner: p })),
              '改为正常摸牌',
            )
            if (!choice) {
              picked.length = 0
              break
            }
            picked.push(choice.owner)
          }
        } else picked.push(...options.slice(0, 2))
        if (picked.length) {
          for (const other of picked) {
            const card = other.hand[0]
            remove(other, card)
            player.hand.push(card)
            note(player.name + ' 发动「突袭」，获得 ' + other.name + ' 一张手牌')
          }
          return
        }
      }
    }
    if (hasSkill(player, '双雄')) {
      const result = await drawJudge(player, '双雄')
      if (room.discard[room.discard.length - 1] === result) room.discard.pop()
      if (!player.hand.includes(result)) player.hand.push(result)
      player.shuangxiong = color(result)
      note(player.name + ' 发动「双雄」，本回合可将不同颜色手牌当决斗使用')
      return
    }
    if (hasSkill(player, '再起') && player.isDamaged()) {
      const x = player.maxHp - player.hp + 1
      const shown = []
      for (let i = 0; i < x; i++) shown.push(pull())
      const hearts = shown.filter((c) => c.suit === 'heart')
      for (const card of hearts) {
        player.recover()
        room.discard.push(card)
      }
      player.hand.push(...shown.filter((c) => c.suit !== 'heart'))
      note(player.name + ' 发动「再起」，亮出 ' + x + ' 张')
      return
    }
    if (hasSkill(player, '裸衣')) {
      if (player !== hero()) player.luoyi = true
      else {
        const yes = await ask(
          '裸衣 · 少摸一张，本回合杀/决斗伤害+1',
          [{ name: 'luoyi', suit: 'heart', rank: 1 }],
          '不发动',
        )
        player.luoyi = Boolean(yes)
      }
    }
    let extra = hasSkill(player, '英姿') ? 1 : 0
    if (hasSkill(player, '好施')) extra += 2
    if (player.luoyi && hasSkill(player, '裸衣')) extra -= 1
    player.draw(2 + extra)
    note(
      (mine ? '第 ' + room.round + ' 轮 · 你' : player.name + ' ') +
        '摸了' +
        (2 + extra) +
        '张牌' +
        (extra ? ' · 额外' + extra : ''),
    )
    if (hasSkill(player, '好施') && player.hand.length > 5) {
      const n = Math.floor(player.hand.length / 2)
      const poorest = alive()
        .filter((p) => p !== player)
        .sort((a, b) => a.hand.length - b.hand.length)[0]
      if (poorest) {
        for (let i = 0; i < n && player.hand.length; i++) {
          const card = player.hand[0]
          remove(player, card)
          poorest.hand.push(card)
        }
        note(player.name + ' 发动「好施」，将 ' + n + ' 张交给 ' + poorest.name)
      }
    }
  }
  async function botTurn(player) {
    room.turn = player.playerid
    player.attacks = 0
    player.usedSkill = {}
    player.drunk = false
    player.luoyi = false
    player.shuangxiong = null
    player.tianyi = null
    if (player.facedown) {
      player.facedown = false
      note(player.name + ' 从背面翻回，跳过回合')
      return
    }
    await preparePhase(player)
    if (!player.hp || room.ended) return
    const skip = await judgment(player)
    if (!player.hp || room.ended) return
    if (!skip.draw) await drawPhase(player)
    else note(player.name + ' 跳过摸牌')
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
      'muniu',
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
      const asName = nativeUse(player, card) ? null : convertName(player, card)
      const played = asName ? viewed(card, asName) : card
      let target = null
      if (targeted.includes(played.name)) {
        const options = alive().filter((p) => p !== player && canTarget(player, played, p))
        if (!options.length) break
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
      await use(player, card, target, asName)
      render()
      await new Promise((resolve) => setTimeout(resolve, 350))
    }
    await botSkills(player)
    await endPhase(player)
    if (!room.ended && player.hp) await trim(player)
  }
  async function endPhase(player) {
    if (!player.hp) return
    if (hasSkill(player, '闭月')) {
      player.draw(1)
      note(player.name + ' 发动「闭月」，摸一张牌')
    }
    if (hasSkill(player, '据守')) {
      player.draw(3)
      player.facedown = true
      note(player.name + ' 发动「据守」，摸三张牌并翻面')
    }
    if (hasSkill(player, '崩坏')) {
      const lowest = Math.min(...alive().map((p) => p.hp))
      if (player.hp > lowest) {
        player.hp--
        note(player.name + ' 发动「崩坏」，失去 1 点体力')
        if (player.hp <= 0) await dying(player, player)
      }
    }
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
    if (canSkill(player, 'kurou') && player.hp > 1 && player.hand.length < 3)
      await launchSkill(player, 'kurou')
    if (canSkill(player, 'zhiheng') && player.hand.length >= 3)
      await launchSkill(player, 'zhiheng')
    if (canSkill(player, 'qingnang')) {
      const hurt = alive().find((p) => canSkill(player, 'qingnang', p))
      if (hurt) await launchSkill(player, 'qingnang', hurt)
    }
  }
  async function launchSkill(player, skill, target, secondTarget) {
    if (skill === 'jieyin') return jieyin(player, target)
    if (skill === 'fanjian') return fanjian(player, target)
    if (skill === 'kurou') {
      player.hp--
      note(player.name + ' 发动「苦肉」，失去 1 点体力')
      if (player.hp <= 0) await dying(player, player)
      else player.draw(2)
      return
    }
    if (skill === 'zhiheng') {
      const n = player.hand.length
      for (const card of player.hand.slice()) discard(player, card)
      player.usedSkill.zhiheng = true
      player.draw(n)
      note(player.name + ' 发动「制衡」，弃 ' + n + ' 张再摸 ' + n + ' 张')
      return
    }
    if (skill === 'qingnang') {
      discard(player, player.hand[0])
      player.usedSkill.qingnang = true
      target.recover()
      note(player.name + ' 对 @' + target.name + ' 发动「青囊」')
      return
    }
    if (skill === 'rende') {
      const card = player.hand[0]
      remove(player, card)
      target.hand.push(card)
      player.usedSkill.rende = (player.usedSkill.rende || 0) + 1
      note(player.name + ' 发动「仁德」，交给 ' + target.name + ' 一张牌')
      if (player.usedSkill.rende === 2) player.recover()
      return
    }
    if (skill === 'lijian') {
      const pay = cardsOf(player)[0]
      if (pay) discard(player, pay)
      const second = secondTarget || alive().find((p) => p !== target && p.sex === 'male' && p !== player)
      player.usedSkill.lijian = true
      note(player.name + ' 发动「离间」，' + target.name + ' 对 ' + second.name + ' 决斗')
      await useVirtual(target, 'juedou', second)
      return
    }
    if (skill === 'qiangxi') {
      if (player.weapon) {
        const weapon = player.weapon
        player.weapon = null
        room.discard.push(weapon)
        xiaoji(player)
      } else {
        player.hp--
        note(player.name + ' 发动「强袭」，失去 1 点体力')
        if (player.hp <= 0) await dying(player, player)
      }
      player.usedSkill.qiangxi = (player.usedSkill.qiangxi || 0) + 1
      player.usedSkill.qiangxiList = (player.usedSkill.qiangxiList || []).concat(target)
      if (player.hp) await target.damage(player)
      note(player.name + ' 对 @' + target.name + ' 发动「强袭」')
      return
    }
    if (skill === 'tiaoxin') {
      player.usedSkill.tiaoxin = true
      const sha = target.hand.find((c) => shaNames.includes(c.name) && canTarget(target, c, player))
      if (sha) await use(target, sha, player)
      else if (target.hand.length || equipment(target).length) {
        const dumped = equipment(target)[0] || target.hand[0]
        if (target.hand.includes(dumped)) discard(target, dumped)
        else {
          target[slots[dumped.name]] = null
          room.discard.push(dumped)
          xiaoji(target)
        }
        note(player.name + ' 发动「挑衅」，弃置 ' + target.name + ' 一张牌')
      }
      return
    }
    if (skill === 'luanwu') {
      player.limited.luanwu = true
      note(player.name + ' 发动「乱武」')
      for (const other of orderedAfter(player)) {
        if (!other.hp || room.ended) continue
        const nearest = alive()
          .filter((p) => p !== other)
          .sort((a, b) => distanceTo(other, a) - distanceTo(other, b))[0]
        const sha = other.hand.find((c) => shaNames.includes(c.name) && nearest && canTarget(other, c, nearest))
        if (sha && nearest) await use(other, sha, nearest)
        else {
          other.hp--
          note(other.name + ' 未出杀，失去 1 点体力')
          if (other.hp <= 0) await dying(other, player)
        }
      }
      return
    }
    if (skill === 'tianyi') {
      player.usedSkill.tianyi = true
      const win = await pindian(player, target)
      if (win) {
        player.tianyi = { extra: true }
        note(player.name + ' 天义拼点赢：出杀无距离、次数+1')
      } else {
        player.tianyi = { blocked: true }
        note(player.name + ' 天义没赢，本回合不能出杀')
      }
      return
    }
    if (skill === 'zhijian') {
      const gear = player.hand.find((c) => slots[c.name] && !target[slots[c.name]])
      if (!gear) return
      remove(player, gear)
      target[slots[gear.name]] = gear
      player.draw(1)
      note(player.name + ' 发动「直谏」，将【' + names[gear.name] + '】置入 ' + target.name + ' 装备区')
      return
    }
    if (skill === 'quhu') {
      player.usedSkill.quhu = true
      const win = await pindian(player, target)
      if (win) {
        const victim =
          secondTarget ||
          alive().find(
            (p) =>
              p !== target &&
              distanceTo(target, p) <= attackRange(target),
          )
        if (victim) {
          await victim.damage(target)
          note(player.name + ' 驱虎拼点赢，' + target.name + ' 对 ' + victim.name + ' 造成伤害')
        }
      } else await player.damage(target)
      return
    }
    if (skill === 'shensu') {
      player.usedSkill.shensu = true
      const victim = target || alive().find((p) => p !== player)
      if (victim) {
        note(player.name + ' 发动「神速」，视为对 ' + victim.name + ' 使用杀')
        await slash(player, victim, { name: 'sha', suit: 'spade', rank: 1 }, '')
      }
      return
    }
    if (skill === 'muniu') {
      const card = player.hand[0]
      if (!card) return
      remove(player, card)
      player.cargo = player.cargo || []
      player.cargo.push(card)
      player.usedSkill.muniu = true
      note(player.name + ' 将【' + names[card.name] + '】置于木牛流马下')
      return
    }
  }
  async function useVirtual(player, name, target) {
    const fake = { name, suit: 'spade', rank: 1, virtual: true }
    const prev = room.damageCard
    room.source = player
    if (name === 'juedou') await rules.juedou.content({ card: fake, target }, null, player)
    room.damageCard = prev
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
    const suit = guess?.suit || ['spade', 'heart', 'club', 'diamond'][Math.floor(Math.random() * 4)]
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
    if (card.suit !== suit) await target.damage(player)
  }
  async function finishTurn() {
    await endPhase(hero())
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
          current.luoyi = false
          current.shuangxiong = null
          current.tianyi = null
          if (current.facedown) {
            current.facedown = false
            note(current.name + ' 从背面翻回，跳过回合')
          } else {
          await preparePhase(current)
          if (room.ended) return
          const skip = await judgment(current)
          if (room.ended) return
          if (current.hp) {
            if (!skip.draw) await drawPhase(current, true)
            else note('第 ' + room.round + ' 轮 · 你跳过摸牌')
            if (!skip.play) {
              room.playPhase = true
              return
            }
            await endPhase(current)
            await trim(current)
          }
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
  function pickHeroes() {
    const dialog = el('pickHero')
    const list = el('heroList')
    const packs = el('heroPacks')
    let pack = '标准'
    let index = 0
    const draw = () => {
      packs.replaceChildren()
      for (const name of ['标准', '风林火山']) {
        const btn = button(name, () => {
          pack = name
          draw()
        })
        btn.setAttribute('aria-pressed', name === pack)
        packs.append(btn)
      }
      list.replaceChildren()
      const player = room.players[index]
      el('pickHint').textContent = '为 ' + player.name + ' 选择武将 · 当前 ' + player.role
      for (const hero of atlas.filter((h) => h.pack === pack)) {
        const item = button(
          hero.name + ' ' + hero.skills.map((sk) => sk.name).join(' '),
          () => {
            player.role = hero.name
            player.sex = hero.sex === '女' ? 'female' : 'male'
            player.group = hero.group
            player.skills = hero.skills
            const bonus = player.identity === '主公' ? 1 : 0
            const lostHp = Math.max(0, player.maxHp - player.hp)
            player.maxHp = hero.hp + bonus
            player.hp = player.hp > 0 ? Math.max(1, player.maxHp - lostHp) : 0
            note(player.name + ' 选为 ' + hero.name)
            index = (index + 1) % room.players.length
            if (index === 0) {
              dialog.close()
              render()
              return
            }
            draw()
            render()
          },
        )
        item.prepend(node('b', hero.group, 'duel-group ' + hero.group))
        list.append(item)
      }
    }
    draw()
    dialog.showModal()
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
    room.extraTargets = []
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
    // Keep new nodes in the same window as h(), including in chat pop-outs.
    const item = h(tag)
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
    if (name === 'muniu') return node('b', '木', 'duel-fallback')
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
        if (nativeUse(hero(), card)) {
          room.selected = card
          room.rawCard = card
          room.picking = targeted.includes(card.name)
        } else {
          const asName = convertName(hero(), card)
          room.selected = viewed(card, asName)
          room.rawCard = card
          room.picking = targeted.includes(asName)
        }
      }
    }
    render()
  }
  function choose(p) {
    if (room.selected) {
      if (
        skillNames[room.selected.name] &&
        !['kurou', 'zhiheng', 'luanwu', 'muniu'].includes(room.selected.name)
      ) {
        if (
          (room.selected.name === 'lijian' || room.selected.name === 'quhu') &&
          room.target &&
          p !== room.target
        ) {
          room.secondTarget = p
          render()
          return
        }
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
        shaNames.includes(room.selected.name) &&
        hero().weapon?.name === 'fangtian' &&
        room.target &&
        p !== room.target &&
        hero().hand.filter((c) => c !== room.rawCard).length === 0
      ) {
        room.extraTargets = room.extraTargets || []
        if (
          room.extraTargets.length < 2 &&
          canTarget(hero(), room.selected, p) &&
          !room.extraTargets.includes(p)
        )
          room.extraTargets.push(p)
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
    const pick = button('选将', pickHeroes)
    identity.disabled = room.busy
    open.disabled = room.busy
    pick.disabled = room.busy || room.ended
    el('rooms').replaceChildren(node('small', '模拟桌'), open, identity, pick)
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
      seat.append(node('em', (p.skills || []).map((skill) => skill.name).join(' ')))
      const visible = [...equipment(p), ...p.judge]
        .filter(Boolean)
        .map((c) => names[c.viewedAs || c.name])
      seat.append(node('em', [p.hand.length + ' 张', ...visible].join(' · ')))
      if (p.playerid === room.turn && !room.ended) seat.className = 'active'
      if (room.selected) {
        if (skillNames[room.selected.name] && room.selected.name !== 'kurou' && room.selected.name !== 'zhiheng')
          seat.disabled = !canSkill(hero(), room.selected.name, p)
        else if (room.selected.name === 'jiedao' && room.target)
          seat.disabled =
            p === room.target ||
            distanceTo(room.target, p) > attackRange(room.target)
        else if (room.selected.name === 'tiesuo' && room.target)
          seat.disabled = !p.hp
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
    const pendingExtra =
      pending?.choices?.length &&
      pending.choices.some(
        (c) =>
          !hero().hand.includes(c) &&
          !(hero().cargo || []).includes(c),
      )
    if (pendingExtra) {
      for (const choice of pending.choices) {
        const label = choice.owner
          ? choice.owner.name
          : choice.name === 'fanjian' || choice.name === 'luoyi'
            ? suits[choice.suit] || skillNames[choice.name] || choice.name
            : names[choice.name]
              ? face(choice) + names[choice.name]
              : choice.name
        el('hand').append(button(label, () => answer(choice)))
      }
    } else {
      for (const card of cardsOf(hero())) {
        const item = button('', () => select(card))
        item.append(stamp(card))
        if ((hero().cargo || []).includes(card)) item.append(node('em', '木牛'))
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
          resetChoice()
          room.inspect = inspect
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
      inspect
    ) {
      for (const asName of conversions(hero(), inspect)) {
        if (asName === (selected && selected.name) && inspect !== selected) continue
        if (!nativeUse(hero(), viewed(inspect, asName))) continue
        if (nativeUse(hero(), inspect) || convertName(hero(), inspect) !== asName) {
          el('targets').append(
            button('当' + names[asName], () => {
              resetChoice()
              room.inspect = inspect
              room.selected = viewed(inspect, asName)
              room.rawCard = inspect
              room.picking = targeted.includes(asName)
              controls()
            }),
          )
        }
      }
    }
    if (
      !pending &&
      !room.busy &&
      !room.ended &&
      room.playPhase &&
      inspect &&
      hasSkill(hero(), '乱击')
    ) {
      const pair = hero().hand.find((c) => c !== inspect && c.suit === inspect.suit)
      if (pair) {
        el('targets').append(
          button('乱击当万箭', () => {
            resetChoice()
            room.inspect = inspect
            room.selected = viewed(inspect, 'wanjian')
            room.rawCard = inspect
            room.zhangbaPair = pair
            room.picking = false
            controls()
          }),
        )
      }
    }
    if (!pending && !room.busy && !room.ended && room.playPhase) {
      const act = (skill, picking = true) => {
        el('targets').append(
          button(skillNames[skill] || skill, () => {
            resetChoice()
            room.selected = { name: skill }
            room.picking = picking
            room.inspect = null
            if (!picking) run(() => launchSkill(hero(), skill))
            else controls()
          }),
        )
      }
      if (canSkill(hero(), 'jieyin')) act('jieyin')
      if (canSkill(hero(), 'fanjian')) act('fanjian')
      if (canSkill(hero(), 'qingnang')) act('qingnang')
      if (canSkill(hero(), 'rende')) act('rende')
      if (canSkill(hero(), 'lijian')) act('lijian')
      if (canSkill(hero(), 'qiangxi')) act('qiangxi')
      if (canSkill(hero(), 'tiaoxin')) act('tiaoxin')
      if (canSkill(hero(), 'tianyi')) act('tianyi')
      if (canSkill(hero(), 'zhijian')) act('zhijian')
      if (canSkill(hero(), 'quhu')) act('quhu')
      if (canSkill(hero(), 'shensu')) act('shensu')
      if (canSkill(hero(), 'kurou')) act('kurou', false)
      if (canSkill(hero(), 'zhiheng')) act('zhiheng', false)
      if (canSkill(hero(), 'luanwu')) act('luanwu', false)
      if (canSkill(hero(), 'muniu')) act('muniu', false)
    }
    if (room.picking) {
      for (const p of room.players) {
        const option = button('@' + p.name + ' ' + p.hp + '/' + p.maxHp, () =>
          choose(p),
        )
        option.disabled = selected
          ? skillNames[selected.name]
            ? !canSkill(hero(), selected.name, p)
            : !canTarget(hero(), selected, p)
          : false
        el('targets').append(option)
      }
    }
    const aimed =
      selected &&
      (targeted.includes(selected.name) || (!room.rawCard && Boolean(skillNames[selected.name])))
    el('at').hidden = !!selected && !aimed
    el('send').disabled = !selected || (aimed && !target)
    el('send').title = selected
      ? (!room.rawCard && skillNames[selected.name]) || '打出' + names[selected.name]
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
    // Snapshot the choices before run() clears the UI. A card and its skill can share a name.
    const { selected, target, rawCard, secondTarget, zhangbaPair, extraTargets } = room
    if (selected && !rawCard && skillNames[selected.name]) {
      if (['kurou', 'zhiheng', 'luanwu', 'muniu'].includes(selected.name)) {
        run(() => launchSkill(hero(), selected.name))
        return
      }
      if (!canSkill(hero(), selected.name, target)) return
      run(() => launchSkill(hero(), selected.name, target, secondTarget))
      return
    }
    const actual = rawCard || selected
    if (!nativeUse(hero(), selected)) return
    if (
      targeted.includes(selected.name) &&
      (!target || !canTarget(hero(), selected, target))
    )
      return
    run(() => use(hero(), actual, target, selected.name, { secondTarget, zhangbaPair, extraTargets }))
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
        ' · 选将后技能进入对局'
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
              (hero.skills.every((sk) => playableSkills.has(sk.name))
                ? ' · 可加入对局'
                : ' · 部分技能待补') +
              '\n' +
              hero.skills
                .map(
                  (sk) =>
                    sk.name +
                    (playableSkills.has(sk.name) ? '' : '（图鉴）') +
                    '：' +
                    sk.info,
                )
                .join('\n')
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
