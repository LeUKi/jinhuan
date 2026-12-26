// SPDX-License-Identifier: GPL-3.0-only
import { standard } from '/chat-duel-standard.js'
import { cards, skins } from '/chat-duel-heroes.js'

const { names, deck, color } = standard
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
  muniu: '宝物 · 出牌阶段限一次，将一张手牌扣于木牛下，然后可将木牛移动给其他角色。木牛下的牌可当手牌使用或打出。',
  jiu: '每回合限一次，本回合下一张杀伤害 +1。濒死时可当桃自救。',
  huogong: '目标展示一张手牌，你可弃同花色手牌，对其造成 1 点火焰伤害。',
  tiesuo: '横置或解除横置至多两名角色，属性伤害会在横置的角色间传导。可重铸。',
  guding: '武器 · 攻击范围 2。杀无手牌角色时伤害 +1。',
  zhuque: '武器 · 攻击范围 4。普通杀可改为火杀。',
  tengjia: '防具 · 南蛮、万箭和普通杀无效，火焰伤害 +1。',
  baiyin: '防具 · 伤害大于 1 时改为 1 点。失去后回复 1 点体力。',
  hualiu: '防御坐骑 · 其他人到你的距离加一。',
  huosha: '火杀 · 造成火焰伤害，可传导给横置角色。',
  leisha: '雷杀 · 造成雷电伤害，可传导给横置角色。',
  sha: '指定攻击范围内一人出闪，否则受到 1 点伤害。每回合限一次。',
  shan: '响应杀或万箭齐发，抵消伤害。',
  tao: '橘（桃） · 自己回复 1 点体力。有人濒死时，也可以用来救人。',
  juedou: '目标先出杀，交替出杀，先停下的人受到 1 点伤害。',
  nanman: '其他人分别出杀，否则受到 1 点伤害。',
  wanjian: '其他人分别出闪，否则受到 1 点伤害。',
  taoyuan: '场上每位受伤的玩家回复 1 点体力。',
  wuzhong: '从牌堆摸两张牌。',
  shunshou: '获得目标一张牌，距离限 1，可选装备、判定牌或背面手牌。',
  guohe: '弃掉目标一张牌，可选装备、判定牌或背面手牌。',
  wuxie: '抵消一张锦囊对一名角色的效果，也能抵消另一张【无懈可击】。',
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
const atlas = [
  {name:"曹操",pack:"标准",group:"魏",sex:"男",hp:4,lord:true,skills:[{name:"奸雄",info:"当你受到伤害后，你可以获得对你造成伤害的牌。"},{name:"护驾",info:"主公技，当你需要使用或打出一张【闪】时，你可以令其他魏势力角色选择是否打出一张【闪】。若有角色响应，则你视为使用或打出了一张【闪】。"}]},
  {name:"司马懿",pack:"标准",group:"魏",sex:"男",hp:3,lord:false,skills:[{name:"反馈",info:"当你受到伤害后，你可以获得伤害来源的一张牌。"},{name:"鬼才",info:"一名角色的判定牌生效前，你可以打出一张手牌代替之。"}]},
  {name:"夏侯惇",pack:"标准",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"刚烈",info:"当你受到伤害后，你可以判定。若结果不为红桃，则伤害来源须弃置两张手牌，否则其受到来自你的1点伤害。"}]},
  {name:"张辽",pack:"标准",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"突袭",info:"摸牌阶段，你可以改为获得至多两名其他角色的各一张手牌。"}]},
  {name:"许褚",pack:"标准",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"裸衣",info:"摸牌阶段，你可以少摸一张牌。若如此做，当你本回合内使用【杀】或【决斗】造成伤害时，此伤害+1。"}]},
  {name:"郭嘉",pack:"标准",group:"魏",sex:"男",hp:3,lord:false,skills:[{name:"天妒",info:"当你的判定牌生效后，你可以获得之。"},{name:"遗计",info:"当你受到1点伤害后，你可以观看牌堆顶的两张牌，然后将其分配给任意角色。"}]},
  {name:"甄姬",pack:"标准",group:"魏",sex:"女",hp:3,lord:false,skills:[{name:"洛神",info:"准备阶段，你可以判定。若结果为黑色，你获得判定牌。你可重复此流程，直到出现红色的判定结果。"},{name:"倾国",info:"你可以将一张黑色手牌当做【闪】使用或打出。"}]},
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
  {name:"周泰",pack:"风林火山",group:"吴",sex:"男",hp:4,lord:false,skills:[{name:"不屈",info:"锁定技，①当你进入濒死状态时，你将牌堆顶的一张牌置于你的武将牌上，称为“创”。若此牌的点数与其他“创”均不同，你回复至1点体力；若有相同，将此牌置入弃牌堆。②若你有“创”，你的手牌上限等于“创”的数量。"},{name:"奋激",info:"当一名角色的手牌被其他角色获得（赠予或交给除外）或弃置后，你可以失去1点体力，然后令其摸两张牌。"}]},
  {name:"曹仁",pack:"风林火山",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"据守",info:"结束阶段，你可以翻面并摸四张牌，然后弃置一张手牌，若以此法弃置的是装备牌，则你改为使用之。"},{name:"解围",info:"你可以将装备区里的牌当【无懈可击】使用；当你的武将牌从背面翻至正面时，你可以弃置一张牌，然后移动场上的一张牌。"}]},
  {name:"徐晃",pack:"风林火山",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"断粮",info:"你可以将一张黑色基本牌或装备牌当做【兵粮寸断】使用；若一名角色的手牌数大于或等于你的手牌数，则你对其使用【兵粮寸断】没有距离限制。"},{name:"截辎",info:"锁定技，其他角色跳过摸牌阶段后，你摸一张牌。"}]},
  {name:"庞德",pack:"风林火山",group:"群",sex:"男",hp:4,lord:false,skills:[{name:"马术",info:"锁定技，你计算与其他角色的距离时-1。"},{name:"鞬出",info:"当你使用【杀】指定一名角色为目标后，你可以弃置其一张牌，若以此法弃置的牌为装备牌，此【杀】不可被【闪】响应，若不为装备牌，该角色获得此【杀】。"}]},
  {name:"夏侯渊",pack:"风林火山",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"神速",info:"你可以选择一至三项：1. 跳过判定阶段和摸牌阶段；2. 跳过出牌阶段并弃置一张装备牌；3. 跳过弃牌阶段并将你的武将牌翻面。你每选择一项，视为你对一名其他角色使用一张没有距离限制的【杀】。"}]},
  {name:"魏延",pack:"风林火山",group:"蜀",sex:"男",hp:4,lord:false,skills:[{name:"狂骨",info:"当你造成1点伤害后，若受伤角色受到此伤害时你与其的距离不大于1，则你可以回复1点体力或摸一张牌。"},{name:"奇谋",info:"限定技，出牌阶段，你可以失去任意点体力，然后直到回合结束，你计算与其他角色的距离时-X，且你可以多使用X张【杀】（X为你失去的体力值）。"}]},
  {name:"小乔",pack:"风林火山",group:"吴",sex:"女",hp:3,lord:false,skills:[{name:"天香",info:"当你受到伤害时，你可以弃置一张红桃手牌，防止此次伤害并选择一名其他角色，然后你选择一项：1.令其受到伤害来源对其造成的1点伤害，然后摸X张牌（X为其已损失体力值且至多为5）；2.令其失去1点体力，然后获得你弃置的牌。"},{name:"红颜",info:"锁定技，你区域内的黑桃牌和黑桃判定牌均视为红桃。"}]},
  {name:"张角",pack:"风林火山",group:"群",sex:"男",hp:3,lord:true,skills:[{name:"雷击",info:"当你使用或打出一张【闪】时，你可令一名其他角色进行一次判定：若结果为梅花，你回复1点体力，并对其造成1点雷电伤害；若结果为黑桃，你对其造成2点雷电伤害。"},{name:"鬼道",info:"一名角色的判定牌生效前，你可以打出一张黑色牌替换之。"},{name:"黄天",info:"主公技，其他群势力角色的出牌阶段限一次，其可以交给你一张【闪】或【闪电】。"}]},
  {name:"于吉",pack:"风林火山",group:"群",sex:"男",hp:3,lord:false,skills:[{name:"蛊惑",info:"每回合限一次。你可以扣置一张手牌当做一张基本牌或普通锦囊牌使用或打出，其他角色依次选择是否质疑。当有角色质疑时，你终止质疑流程并展示此牌：若为假，此牌作废；若为真，该角色获得「缠怨」。"}]},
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
  {name:"姜维",pack:"风林火山",group:"蜀",sex:"男",hp:4,lord:false,skills:[{name:"挑衅",info:"出牌阶段限一次，你可以指定一名攻击范围内包含你的角色，该角色需对你使用一张【杀】，否则你弃置其一张牌。"},{name:"志继",info:"觉醒技，准备阶段，若你没有手牌，你须回复1点体力或摸两张牌，然后减1点体力上限，并获得技能「观星」。"}]},
  {name:"刘禅",pack:"风林火山",group:"蜀",sex:"男",hp:3,lord:true,skills:[{name:"享乐",info:"锁定技，当你成为一名角色使用【杀】的目标后，该角色需弃置一张基本牌，否则此【杀】对你无效。"},{name:"放权",info:"你可跳过你的出牌阶段，若如此做，回合结束时，你可以弃置一张手牌并令一名其他角色进行一个额外的回合。"},{name:"若愚",info:"主公技，觉醒技，准备阶段，若你的体力是全场最少的(或之一)，你须增加1点体力上限并回复1点体力，然后获得技能「激将」。"}]},
  {name:"张郃",pack:"风林火山",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"巧变",info:"你可以弃置一张手牌并跳过自己的一个阶段（准备阶段和结束阶段除外）。若你以此法跳过了摸牌阶段，则你可以获得至多两名其他角色的各一张手牌；若你以此法跳过了出牌阶段，则你可以移动场上的一张牌。"}]},
  {name:"邓艾",pack:"风林火山",group:"魏",sex:"男",hp:4,lord:false,skills:[{name:"屯田",info:"①当你于回合外失去牌后，你可以判定。若判定结果不为♥，则你将此牌置于你的武将牌上，称为“田”。②你计算与其他角色的距离时-X（X为你武将牌上“田”的数目）。"},{name:"凿险",info:"觉醒技，准备阶段，若你武将牌上至少拥有三张“田”，则你减1点体力上限，并获得技能「急袭」。"}]},
  {name:"孙策",pack:"风林火山",group:"吴",sex:"男",hp:4,lord:true,skills:[{name:"激昂",info:"每当你使用（指定目标后）或被使用（成为目标后）一张【决斗】或红色的【杀】时，你可以摸一张牌。"},{name:"魂姿",info:"觉醒技，准备阶段，若你的体力值为1，你减1点体力上限，并获得技能「英姿」和「英魂」。"},{name:"制霸",info:"主公技，其他吴势力角色的出牌阶段限一次，其可与你进行一次拼点。若该角色没赢，你可以获得双方拼点的牌。若你已发动过「魂姿」，你可以拒绝此拼点。"}]},
  {name:"张昭张纮",pack:"风林火山",group:"吴",sex:"男",hp:3,lord:false,skills:[{name:"直谏",info:"出牌阶段，你可以将手牌中的一张装备牌置于一名其他角色装备区里（不得替换原装备），然后摸一张牌。"},{name:"固政",info:"其他角色的弃牌阶段结束时，你可以令其获得本阶段内进入弃牌堆的牌中的一张，然后你获得其余的牌。"}]},
  {name:"蔡文姬",pack:"风林火山",group:"群",sex:"女",hp:3,lord:false,skills:[{name:"悲歌",info:"当有角色受到【杀】造成的伤害后，你可以弃一张牌，并令其进行一次判定，若判定结果为：♥该角色回复1点体力；♦该角色摸两张牌；♣伤害来源弃两张牌；♠伤害来源将其武将牌翻面。"},{name:"断肠",info:"锁定技，杀死你的角色失去当前的所有技能。"}]},
  {name:"左慈",pack:"风林火山",group:"群",sex:"男",hp:3,lord:false,skills:[{name:"化身",info:"①游戏开始时，你随机将武将牌堆中的两张牌扣置于武将牌上（均称为“化身牌”），选择并亮出一张“化身牌”并声明该武将牌上的一个技能，你拥有该技能且同时将性别和势力属性变成与该武将相同直到该化身被替换（你不可声明限定技、觉醒技、隐匿技、使命技、主公技等特殊技能）。②回合开始时或回合结束时，你重新可以选择一张“化身牌”并声明该武将牌上的一个技能。"},{name:"新生",info:"当你受到1点伤害后，你可以获得一张“化身牌”。"}]},
  {name:"周仓",pack:"一将成名",group:"蜀",sex:"男",hp:4,lord:false,skills:[{name:"忠勇",info:"当你使用的【杀】结算完毕后，你可以将此【杀】或目标角色使用的【闪】交给一名该角色以外的其他角色，以此法得到红色牌的角色可以对你攻击范围内的角色使用一张【杀】。"}]},
]
const packs = [...new Set(atlas.map((info) => info.pack))]
// 于吉的技能要改写整套用牌流程，暂时只在图鉴里展示。
const locked = ['于吉']
const playable = atlas.filter((info) => !locked.includes(info.name))
const lordSkills = new Set(['护驾', '激将', '救援', '黄天', '血裔', '颂威', '暴虐', '若愚', '制霸'])
// 左慈不能声明限定技、觉醒技和主公技；周泰按规则来源也不进化身牌。
const morphable = (info) => info.skills.filter((skill) => !/^(限定技|觉醒技|主公技)/.test(skill.info))
const morphNames = playable.map((info) => info.name).filter((name) => !['左慈', '周泰'].includes(name) && morphable(heroByName(name)).length)
// 电脑玩左慈时的偏好：回合开始挑能进攻和攒牌的，回合结束挑能防守的。
const morphRank = {
  in: ['制衡', '英姿', '集智', '仁德', '再起', '洛神', '观星', '反间', '烈弓', '铁骑', '无双', '咆哮', '离间', '强袭', '驱虎', '突袭', '好施', '双雄', '鞬出', '神速', '奇袭', '武圣', '苦肉', '青囊', '挑衅'],
  out: ['闭月', '据守', '遗计', '节命', '天香', '八阵', '奸雄', '反馈', '刚烈', '倾国', '龙胆', '雷击', '流离', '享乐', '帷幕', '急救', '屯田', '空城', '悲歌', '放逐', '连营'],
}
const multi = ['wugu', 'taoyuan', 'nanman', 'wanjian']
const targeted = ['lebu', 'bingliang', 'sha', 'huosha', 'leisha', 'juedou', 'shunshou', 'guohe', 'huogong', 'jiedao', 'tiesuo']
const hostile = targeted.filter((name) => name !== 'tiesuo')
function heroByName(name) {
  return atlas.find((info) => info.name === name)
}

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
  const seats = [me.name || me.username, '阿七', '青团', '阿鹿', '云雀']
  const panel = h('section', {
    class: 'cm-duel',
    hidden: true,
    'aria-label': '群聊牌局',
  })
  // Only static markup here. Names and messages are always inserted as text.
  panel.innerHTML = `
 <div class="duel-head">
   <strong data-part="title"></strong>
   <button type="button" data-part="menuOpen">菜单</button>
   <button type="button" data-part="back" class="cm-ibtn" aria-label="返回群聊" title="返回群聊"></button>
 </div>
 <div class="duel-body">
 <div class="duel-table">
   <div data-part="roster" aria-label="对手"></div>
   <div class="duel-centre">
     <div data-part="stage" aria-hidden="true"></div>
   </div>
 </div>
 <div data-part="slot"><div data-part="log">
   <button type="button" data-part="grip" aria-label="展开或收起牌桌聊天" aria-expanded="false"><i></i><span aria-hidden="true">收起</span></button>
   <div class="cm-scroll" data-part="feed" role="log" aria-label="牌局消息"><div data-part="lines"></div></div>
   <button type="button" data-part="latest" hidden>↓ 新消息</button>
   <div data-part="mentions"></div>
   <form class="cm-compose" data-part="chat">
     <textarea data-part="draft" rows="1" aria-label="牌桌发言" maxlength="300" placeholder="说点什么…"></textarea>
     <button type="button" class="cm-ibtn" data-part="at" aria-label="选择群友"></button>
     <button type="submit" class="cm-ibtn" data-part="chatSend" aria-label="发送到模拟牌桌"></button>
   </form>
 </div></div>
 <div class="duel-mine">
   <div class="duel-tray">
     <p data-part="hint" aria-live="polite"></p>
     <div data-part="ways"></div>
     <div class="duel-options">
       <div data-part="targets"></div>
       <button type="button" data-part="send" hidden></button>
       <button type="button" data-part="cancel" hidden>取消</button>
     </div>
   </div>
   <div class="duel-bar">
     <div data-part="me"></div>
     <button type="button" data-part="pass"></button>
   </div>
   <div data-part="timer" role="timer" hidden>
     <span><i data-part="remaining"></i></span><b data-part="seconds"></b>
   </div>
   <div data-part="hand" aria-label="我的手牌"></div>
 </div>
 </div>
 <div data-part="zones" aria-hidden="true"></div>
<dialog data-part="menu">
<form method="dialog"><h3>牌局菜单</h3><button style="margin-left:auto">关闭</button></form>
<div data-part="rooms"></div>
<div class="duel-links"><button type="button" data-part="skills">武将图鉴</button><button type="button" data-part="library"></button></div>
</dialog>
<div data-part="fx" aria-hidden="true"></div>
<dialog data-part="roles">
<form method="dialog"><h3 data-part="setupTitle"></h3><button style="margin-left:auto">取消</button></form>
<div data-part="identityPick">
<h4>选择身份</h4>
<div data-part="rolesList"></div>
<p>一主、一忠、两反、一内，其余身份随机分配。</p>
</div>
<h4>选择武将</h4>
<div data-part="seatPick"></div>
<div class="duel-intro"><div data-part="heroArt"></div><p data-part="heroDetail"></p></div>
<div data-part="heroPacks"></div>
<div data-part="generals"></div>
<button type="button" data-part="start" class="primary">开始</button>
</dialog>
<dialog data-part="seat">
<form method="dialog"><h3 data-part="seatTitle"></h3><button style="margin-left:auto">关闭</button></form>
<div data-part="seatArt"></div>
<div data-part="seatInfo"></div>
</dialog>
<dialog data-part="look" aria-label="武将原画"><div data-part="lookArt"></div><button type="button" data-part="lookClose">收起原画</button></dialog>
<dialog data-part="choice" aria-label="选择卡牌">
<h3 data-part="prompt"></h3><div data-part="pool"></div>
<button data-part="confirm" class="primary" disabled>确认</button>
<button type="button" data-part="choiceSkip" hidden></button>
</dialog>
<dialog data-part="guide">
<button data-part="close">关闭</button>
<div data-part="tabs">
<button type="button" data-tab="cards">牌库图鉴</button>
<button type="button" data-tab="heroes">武将图鉴</button>
</div>
<p data-part="counts"></p>
<div data-part="catalog"></div>
<div class="duel-intro foot"><div data-part="detailArt"></div><p data-part="detail"></p></div>
<p>三人练习里活到最后就赢。五人身份场里，主公和忠臣要消灭反贼和内奸；主公阵亡时，内奸独活则内奸赢，否则反贼赢。没亮身份的模拟群友只根据场上表现判断敌友。</p>
<small>适配自 <a href="https://github.com/libnoname/noname/tree/9fae6c85849ceecbce4716f1a101d38a8370964d/apps/core">无名杀标准包 / 神华 / 军争</a> · <a href="/chat-duel/GPL.txt">GPL-3.0</a> · <a href="/chat-duel-standard.js">规则源码</a> · <a href="/chat-duel.js">群聊源码</a></small>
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
    if (e.key === 'Escape' && (drag?.ghost || room?.selected) && !panel.querySelector('dialog[open]')) {
      e.preventDefault()
      e.stopPropagation()
      if (drag?.ghost) dragStop()
      resetChoice()
      render()
    } else if (e.key === 'Escape' && !panel.querySelector('dialog[open]')) {
      e.preventDefault()
      e.stopPropagation()
      if (!el('log').classList.contains('open')) close(true)
      else toggleLog(false)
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
    fitTable()
    if (room) controls()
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
    animate(panel, [{ transform: 'translateX(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 240)
    follow = true
    if (!rooms.length) openRoom()
    else render()
    if (showChoice && !el('choice').open) el('choice').showModal()
    else el('back').focus({ preventScroll: true })
  }
  function close(focus = false) {
    if (panel.hidden) return
    if (drag) dragStop()
    if (isOpen()) toggleLog(false)
    unpeek()
    stopTimer()
    observer.disconnect()
    for (const dialog of panel.querySelectorAll('dialog[open]')) dialog.close()
    panel.hidden = true
    el('fx').replaceChildren()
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
  function sample(items) {
    return items[Math.floor(Math.random() * items.length)]
  }
  function pull() {
    if (!room.pile.length) {
      room.pile = shuffle(room.discard.splice(0))
      note('弃牌堆重新洗入牌库')
    }
    return room.pile.pop()
  }
  function say(msg) {
    if (msg.from) msg.hp = msg.from.hp
    room.messages.push(msg)
  }
  function note(text) {
    say({ text })
  }
  // 发动技能：写进记录，并在座位上亮出技能名。
  function cast(player, skill, text = '') {
    note(player.name + ' 发动「' + skill + '」' + text)
    flash(player, skill)
  }
  // 群友的闲聊只看公开发生的事，不透露手牌和身份。
  const chatter = {
    hurt: ['下手轻点啊', '疼疼疼', '我记住你了', '怎么又是我'],
    low: ['我就剩一口气了', '求放过', '这局悬了'],
    dodge: ['没打着', '就知道你要来', '差一点点'],
    kill: ['承让承让', '先走一步，下把再来'],
    turn: ['到我了', '让我想想', '这手牌有点意思', '看我的'],
    reply: ['在在在', '先看牌，别分心', '你猜我手里有什么', '别套我话', '说得好，下张打你'],
  }
  let chatted = 0
  function banter(player, kind, chance = 0.6) {
    if (player === hero() || player.dead || room.ended) return
    const now = Date.now()
    if (now - chatted < 4000 || Math.random() > chance) return
    chatted = now
    player.said = sample(chatter[kind].filter((line) => line !== player.said))
    speak(player, player.said)
  }
  function speak(player, text) {
    say({ from: player, text })
    bubble(player, text)
  }
  function who(player) {
    return player === hero() ? '你' : player.name
  }
  // 当前是谁在对谁出手，座位据此亮起。
  function announce(from = null, targets = []) {
    room.action = { from, targets }
  }
  function pause(ms) {
    render()
    return new Promise((resolve) => setTimeout(resolve, hero().dead ? ms / 3 : ms))
  }
  function createPlayer([name, role], playerid) {
    const info = heroByName(role)
    return {
      name,
      role,
      playerid,
      sex: info.sex === '女' ? 'female' : 'male',
      group: info.group,
      hp: info.hp,
      maxHp: info.hp,
      skills: info.skills.slice(),
      identity: '',
      dead: false,
      dying: false,
      facedown: false,
      linked: false,
      hand: [],
      judge: [],
      // 木牛流马下的牌、邓艾的田、周泰的创。
      cargo: [],
      fields: [],
      wounds: [],
      // 左慈的化身牌，和当前亮出的那张。
      masks: [],
      morph: null,
      weapon: null,
      armor: null,
      offense: null,
      defense: null,
      treasure: null,
      used: {},
      limited: {},
      attacks: 0,
      draw(count) {
        for (let i = 0; i < count; i++) {
          const card = pull()
          if (card) this.hand.push(card)
        }
      },
      isDamaged() {
        return this.hp < this.maxHp
      },
    }
  }
  function hero() {
    return room.players[0]
  }
  function alive() {
    return room.players.filter((p) => !p.dead)
  }
  function others(player) {
    return alive().filter((p) => p !== player)
  }
  // 从某个座位起，按座次绕一圈的存活角色。
  function circle(from = room.turn) {
    return room.players.slice(from).concat(room.players.slice(0, from)).filter((p) => !p.dead)
  }
  function orderedAfter(player) {
    return circle(player.playerid).filter((p) => p !== player)
  }
  function has(player, name) {
    return (
      Boolean(player?.skills.some((skill) => skill.name === name)) &&
      (!lordSkills.has(name) || player.identity === '主公')
    )
  }
  function grant(player, name) {
    if (player.skills.some((skill) => skill.name === name)) return
    const info = atlas.flatMap((h) => h.skills).find((skill) => skill.name === name)
    player.skills.push(info || { name, info: '你可以将一张“田”当【顺手牵羊】使用。' })
  }
  // ---- 牌的归属。所有失去牌的地方都走 shed，装备、连营、屯田等后续只在这里处理。
  function handOf(player) {
    return player.hand.concat(player.cargo)
  }
  function ownOf(player) {
    return handOf(player).concat(equipment(player))
  }
  function zoneOf(player, card) {
    for (const zone of ['hand', 'cargo', 'judge', 'fields']) if (player[zone].includes(card)) return zone
    return equipmentSlots.find((slot) => player[slot] === card)
  }
  async function shed(player, cards, to = 'discard') {
    let hand = 0
    const gear = []
    for (const card of cards) {
      const zone = zoneOf(player, card)
      if (!zone) throw Error('牌已离手')
      if (Array.isArray(player[zone])) player[zone].splice(player[zone].indexOf(card), 1)
      else {
        player[zone] = null
        gear.push(card)
      }
      if (zone === 'hand') hand++
      delete card.viewedAs
      if (to === 'discard') {
        room.discard.push(card)
        room.dumped?.push(card)
      } else if (to) to.hand.push(card)
    }
    if (player.dead) return
    for (const card of gear) {
      if (card.name === 'muniu') room.discard.push(...player.cargo.splice(0))
      if (card.name === 'baiyin' && player.isDamaged()) {
        note(player.name + ' 失去【白银狮子】')
        recover(player)
      }
      if (has(player, '枭姬')) {
        player.draw(2)
        cast(player, '枭姬', '，摸两张牌')
      }
    }
    if (hand && !player.hand.length && has(player, '连营')) {
      player.draw(1)
      cast(player, '连营', '，摸一张牌')
    }
    if ((hand || gear.length) && has(player, '屯田') && player.playerid !== room.turn && !room.ended)
      await judge(player, '屯田', (c) => c.suit !== 'heart', (c) => c.suit !== 'heart' && 'fields')
  }
  function suitOf(player, card) {
    return card.suit === 'spade' && has(player, '红颜') ? 'heart' : card.suit
  }
  function toneOf(player, card) {
    return color({ suit: suitOf(player, card) })
  }
  // 组出一次使用或打出的牌。raws 是真正离手的牌，可以是零到多张。
  function make(player, raws, name = raws[0].name, skill = '') {
    const [first] = raws
    const play = { name, raws, skill, suit: null, rank: 0, tone: '' }
    if (raws.length === 1) {
      play.suit = suitOf(player, first)
      play.rank = first.rank
      play.tone = color(play)
    } else if (raws.length) {
      const tones = new Set(raws.map((card) => toneOf(player, card)))
      if (tones.size === 1) [play.tone] = tones
    }
    if (raws.length !== 1 || first.name !== name) play.viewedAs = name
    else play.no = first.no
    return play
  }
  // 结算中的牌只能被一个人拿走，没人拿就进弃牌堆。
  function claim(play, player) {
    if (!play?.raws?.length || play.claimed || player.dead) return false
    play.claimed = true
    player.hand.push(...play.raws)
    return true
  }
  function isSha(card) {
    return shaNames.includes(card.name)
  }
  function isTrick(card) {
    return tricks.includes(card.name) || delayed.includes(card.name)
  }
  // 一张牌能当什么用：本来的用法排第一，后面是武将技能转化出来的。
  function forms(player, card) {
    if (player.fields.includes(card)) return has(player, '急袭') ? [{ name: 'shunshou', skill: '急袭' }] : []
    const held = player.hand.includes(card) || player.cargo.includes(card)
    const suit = suitOf(player, card)
    const tone = toneOf(player, card)
    const out = held ? [{ name: card.name, skill: '' }] : []
    const add = (skill, name, ok) => {
      if (ok && has(player, skill) && !out.some((form) => form.name === name)) out.push({ name, skill })
    }
    add('龙胆', 'sha', held && card.name === 'shan')
    add('龙胆', 'shan', held && isSha(card))
    add('武圣', 'sha', tone === 'red' && !isSha(card))
    add('倾国', 'shan', held && tone === 'black')
    add('奇袭', 'guohe', tone === 'black')
    add('国色', 'lebu', suit === 'diamond')
    add('断粮', 'bingliang', tone === 'black' && (basics.includes(card.name) || slots[card.name]))
    add('火计', 'huogong', held && tone === 'red')
    add('看破', 'wuxie', held && tone === 'black')
    add('解围', 'wuxie', equipment(player).includes(card))
    add('连环', 'tiesuo', held && suit === 'club')
    add('酒池', 'jiu', held && suit === 'spade')
    add('双雄', 'juedou', held && player.shuangxiong && tone !== player.shuangxiong)
    add('急救', 'tao', tone === 'red' && player.playerid !== room.turn)
    return out
  }
  // 出牌阶段能怎么用这张牌。
  function uses(player, card) {
    return forms(player, card)
      .map(({ name, skill }) => make(player, [card], name, skill))
      .filter((play) => legal(player, play))
  }
  function shaLimit(player) {
    if (player.weapon?.name === 'zhuge' || has(player, '咆哮')) return Infinity
    return 1 + (player.tianyi === 'win' ? 1 : 0) + (player.qimou || 0)
  }
  function legal(player, play) {
    if (player.dead || room.ended) return false
    const { name } = play
    if (name === 'shan' || name === 'wuxie') return false
    if (isSha(play) && (player.tianyi === 'lose' || player.attacks >= shaLimit(player))) return false
    if (name === 'tao') return player.isDamaged()
    if (name === 'jiu') return !player.used.jiu
    if (name === 'taoyuan') return alive().some((p) => p.isDamaged())
    if (name === 'shandian')
      return !immune(player, play) && !player.judge.some((c) => kindOf(c) === 'shandian')
    if (targeted.includes(name)) return alive().some((p) => canTarget(player, play, p))
    return true
  }
  function kindOf(card) {
    return card.viewedAs || card.name
  }
  function immune(target, play) {
    return has(target, '帷幕') && isTrick(play) && play.tone === 'black'
  }
  function distanceTo(player, target, play) {
    const ring = alive()
    const gap = Math.abs(ring.indexOf(player) - ring.indexOf(target))
    const horse = player.offense && !play?.raws.includes(player.offense)
    return Math.max(
      1,
      Math.min(gap, ring.length - gap) +
        Number(!!target.defense) -
        Number(!!horse) -
        Number(has(player, '马术')) -
        player.fields.length * Number(has(player, '屯田')) -
        (player.qimou || 0),
    )
  }
  function attackRange(player, play) {
    return play?.raws.includes(player.weapon) ? 1 : weaponRange[player.weapon?.name] || 1
  }
  function inReach(player, target) {
    return player !== target && !target.dead && distanceTo(player, target) <= attackRange(player)
  }
  function canTarget(player, play, target, far = false) {
    if (target.dead || immune(target, play)) return false
    const { name } = play
    if (player === target) return name === 'tiesuo'
    if (has(target, '空城') && !target.hand.length && (isSha(play) || name === 'juedou')) return false
    if (has(target, '谦逊') && ['shunshou', 'lebu'].includes(name)) return false
    const distance = distanceTo(player, target, play)
    if (isSha(play))
      return (
        far ||
        player.tianyi === 'win' ||
        distance <= attackRange(player, play) ||
        (has(player, '烈弓') && distance <= play.rank)
      )
    const close = distance <= 1 || has(player, '奇才')
    switch (name) {
      case 'lebu':
        return !target.judge.some((c) => kindOf(c) === 'lebu')
      case 'bingliang':
        return (
          !target.judge.some((c) => kindOf(c) === 'bingliang') &&
          (close || (has(player, '断粮') && target.hand.length >= player.hand.length))
        )
      case 'shunshou':
      case 'guohe':
        return (name === 'guohe' || close) && ownCount(target) + target.judge.length > 0
      case 'huogong':
        return target.hand.length > 0
      case 'jiedao':
        return Boolean(target.weapon) && bladeVictims(target).length > 0
      default:
        return true
    }
  }
  function ownCount(player) {
    return player.hand.length + equipment(player).length
  }
  function bladeVictims(holder) {
    const sha = make(holder, [], 'sha')
    return others(holder).filter((p) => inReach(holder, p) && canTarget(holder, sha, p))
  }
  // ---- 选择。自己走界面，模拟群友走 ai 回调。返回空表示不发动。
  function ask(pending) {
    return new Promise((resolve) => {
      room.pending = { picked: [], ...pending, resolve }
      render()
    })
  }
  function answer(value) {
    const { pending } = room
    if (!pending) return
    room.pending = null
    stopTimer()
    pending.resolve(value)
  }
  const keepValue = {
    tao: 9, wuzhong: 8, shan: 7, wuxie: 6.5, jiu: 6, lebu: 6, shunshou: 6, guohe: 5.5, bingliang: 5.5,
    sha: 5, huosha: 5.2, leisha: 5.2, juedou: 5, nanman: 5, wanjian: 5, zhuge: 5, bagua: 5,
  }
  function worth(card) {
    return keepValue[card.name] || 4
  }
  function cheapest(cards, count = 1) {
    return cards.slice().sort((a, b) => worth(a) - worth(b)).slice(0, count)
  }
  async function chooseCards(player, { label, cards, min = 1, max = min, skip = '不发动', verb = '确定', ai }) {
    if (!cards.length || cards.length < min) return []
    if (player !== hero()) return (ai ? ai() : cheapest(cards, min)) || []
    return (
      (await ask({ kind: 'cards', label, choices: cards, min, max, skip, verb, fallback: skip ? null : cheapest(cards, min) })) || []
    )
  }
  async function choosePlayer(player, { label, options, skip = '不发动', ai }) {
    if (!options.length) return null
    if (player !== hero()) return (ai ? ai() : bestFoe(player, options)) || null
    return ask({ kind: 'players', label, choices: options, skip, fallback: skip ? null : options[0] })
  }
  async function chooseOption(player, { label, options, skip = '不发动', ai }) {
    if (player !== hero()) return ai()
    return ask({ kind: 'options', label, choices: options, skip, fallback: skip ? null : options[0][0] })
  }
  async function confirm(player, label, ai = true) {
    return Boolean(await chooseOption(player, { label, options: [[true, '发动']], ai: () => ai }))
  }
  // ---- 响应：闪、杀、桃、无懈可击。
  function answers(player, type, victim) {
    const out = []
    for (const card of ownOf(player)) {
      const form = forms(player, card).find(
        ({ name }) =>
          name === type || (type === 'sha' && shaNames.includes(name)) || (type === 'tao' && name === 'jiu' && victim === player),
      )
      if (form) out.push({ card, ...form })
    }
    return out.sort((a, b) => Boolean(a.skill) - Boolean(b.skill) || worth(a.card) - worth(b.card))
  }
  function canPair(player) {
    return player.weapon?.name === 'zhangba' && handOf(player).length >= 2
  }
  async function respond(player, type, { label, victim, helping = false, skip = '放弃', willing = true } = {}) {
    if (player.dead || room.ended) return null
    const options = answers(player, type, victim)
    const pair = type === 'sha' && canPair(player)
    const call = helping ? '' : type === 'shan' && has(player, '护驾') ? '护驾' : type === 'sha' && has(player, '激将') ? '激将' : ''
    const helpers = call ? orderedAfter(player).filter((p) => p.group === (call === '护驾' ? '魏' : '蜀')) : []
    if (!options.length && !pair && !helpers.length) return null
    let choice
    if (player === hero()) {
      const extras = []
      if (pair) extras.push(['pair', '丈八蛇矛 · 两张当杀'])
      if (helpers.length) extras.push(['call', call])
      choice = await ask({
        kind: 'cards', respond: type, label, choices: options.map((o) => o.card), min: 1, max: 1, skip, extras,
        fallback: type === 'tao' && victim === player ? [options[0].card] : null,
      })
      if (Array.isArray(choice)) [choice] = choice
    } else if (!willing) return null
    else choice = options[0]?.card || (helpers.length ? 'call' : pair ? 'pair' : null)
    if (!choice) return null
    if (choice === 'call') {
      cast(player, call)
      for (const p of helpers) {
        const play = await respond(p, type, {
          label: '「' + call + '」· 要替 ' + player.name + ' 打出【' + names[type] + '】吗？',
          helping: true,
          willing: hostility(p, player) < 0,
        })
        if (play) return play
      }
      return player === hero() && (options.length || pair)
        ? respond(player, type, { label, victim, helping: true, skip })
        : null
    }
    let play
    if (choice === 'pair') {
      const cards = await chooseCards(player, { label: '丈八蛇矛 · 选两张手牌当【杀】', cards: handOf(player), min: 2, skip })
      if (cards.length < 2) return null
      play = make(player, cards, 'sha', '丈八蛇矛')
    } else {
      const { name, skill } = options.find((o) => o.card === choice)
      play = make(player, [choice], name, skill)
    }
    play.by = player
    launch(player, play, [], play.raws[0], true)
    say({ from: player, card: play, targets: victim ? [victim] : [] })
    if (play.skill) convertNote(player, play, '打出')
    if (isSha(play) && player.playerid === room.turn) player.slashed = true
    await shed(player, play.raws)
    await pause(380)
    if (play.name === 'shan') {
      banter(player, 'dodge')
      await leiji(player)
    }
    return play
  }
  function convertNote(player, play, verb) {
    cast(player, play.skill, '，将' + play.raws.map((c) => '【' + names[c.name] + '】').join('') + '当【' + names[play.name] + '】' + verb)
  }
  async function leiji(player) {
    if (!has(player, '雷击') || player.dead || room.ended) return
    const target = await choosePlayer(player, { label: '雷击 · 令谁判定？梅花 1 点、黑桃 2 点雷电伤害', options: others(player) })
    if (!target) return
    aggress(player, target)
    cast(player, '雷击', '，目标 ' + target.name)
    const result = await judge(target, '雷击', (c) => color(c) === 'red')
    if (result.suit === 'club') {
      recover(player)
      await hurt(target, { source: player, nature: 'thunder' })
    } else if (result.suit === 'spade') await hurt(target, { source: player, num: 2, nature: 'thunder' })
  }
  // 需要一张闪。八卦阵和八阵先判定。
  async function dodge(target, label, piercing = false) {
    if (target.dead) return false
    const shield = target.armor?.name === 'bagua' ? '八卦阵' : !target.armor && has(target, '八阵') ? '八阵' : ''
    if (shield && !piercing) {
      const result = await judge(target, shield, (c) => color(c) === 'red')
      if (color(result) === 'red') {
        note(target.name + ' 的' + shield + '生效，视为出【闪】')
        banter(target, 'dodge')
        await leiji(target)
        return true
      }
    }
    return respond(target, 'shan', { label })
  }
  // 任何人都可以对任何锦囊出无懈可击，无懈可击也能被抵消。
  async function nullified(source, play, victim) {
    let off = false
    let last = null
    for (;;) {
      let hit = null
      for (const p of circle()) {
        if (p === last || !answers(p, 'wuxie').length) continue
        // 自己用的单体锦囊不必问自己要不要拦；群体锦囊要逐个目标问。
        if (p === hero() && p === source && !off && victim !== p && !multi.includes(play.name)) continue
        const trick = '【' + names[play.name] + '】'
        const label = off
          ? trick + '要被抵消了，用无懈可击保住它吗？'
          : (source ? who(source) + ' 对 ' : '') + who(victim) + (source ? ' 使用' + trick : ' 的' + trick + '即将生效') + '，要抵消吗？'
        hit = await respond(p, 'wuxie', { label, willing: wantsNull(p, source, play, victim, off) })
        if (hit) {
          last = p
          break
        }
      }
      if (!hit) break
      off = !off
      note(off ? '【' + names[play.name] + '】对 ' + victim.name + ' 的效果被抵消' : '【' + names[play.name] + '】重新生效')
    }
    return off
  }
  function wantsNull(player, source, play, victim, off) {
    if (off) return player === source && player !== victim && Math.random() < 0.7
    const feeling = hostility(player, victim)
    if (['taoyuan', 'wugu', 'wuzhong'].includes(play.name)) return feeling >= 2 && Math.random() < 0.3
    if (play.name === 'tiesuo') return false
    return player === victim || feeling <= -2
  }
  // 判定。good 从被判定者的角度说明什么结果有利；keep 返回真值表示牌归他。
  async function judge(player, label, good = () => true, keep = null) {
    let card = pull()
    const view = (c) => ({ ...c, suit: suitOf(player, c) })
    for (const p of circle()) {
      for (const skill of ['鬼才', '鬼道']) {
        if (!has(p, skill)) continue
        const pool = skill === '鬼才' ? handOf(p) : ownOf(p).filter((c) => toneOf(p, c) === 'black')
        const [swap] = await chooseCards(p, {
          label: player.name + ' 的「' + label + '」判定是 ' + face(card) + '，用「' + skill + '」换掉它吗？',
          cards: pool,
          skip: '不换',
          ai: () => {
            const wanted = (c) => good(view(c)) === hostility(p, player) < 0
            return wanted(card) ? [] : cheapest(pool.filter((c) => wanted(c) && worth(c) < 7))
          },
        })
        if (!swap) continue
        await shed(p, [swap], null)
        if (skill === '鬼道') p.hand.push(card)
        else room.discard.push(card)
        card = swap
        cast(p, skill, '，判定牌改为 ' + face(swap))
      }
    }
    const result = view(card)
    note(player.name + ' 的「' + label + '」判定为 ' + face(result))
    room.table = [...room.table.slice(-2), { card: { ...result, tone: color(result) }, by: player, to: [], verdict: true, from: boxOf(el('stage')), item: null }]
    await pause(650)
    const kept = !player.dead && keep?.(result)
    if (kept) player[kept === 'fields' ? 'fields' : 'hand'].push(card)
    else if (!player.dead && has(player, '天妒')) {
      player.hand.push(card)
      cast(player, '天妒', '，获得判定牌')
    } else room.discard.push(card)
    const lord = room.players.find((p) => !p.dead && has(p, '颂威'))
    if (lord && lord !== player && player.group === '魏' && color(result) === 'black') {
      if (await confirm(player, '颂威 · 让 ' + lord.name + ' 摸一张牌？', hostility(player, lord) < 0)) {
        lord.draw(1)
        cast(lord, '颂威', '，摸一张牌')
      }
    }
    return result
  }
  // ---- 体力变化。
  function recover(player, count = 1) {
    const before = player.hp
    player.hp = Math.min(player.maxHp, player.hp + count)
    const gained = player.hp - before
    if (gained <= 0) return
    pop(player, gained)
    note(player.name + ' 回复 ' + gained + ' 点体力 · ' + Math.max(0, player.hp) + '/' + player.maxHp)
  }
  async function loseHp(player, count = 1) {
    if (player.dead) return
    player.hp -= count
    pop(player, -count)
    note(player.name + ' 失去 ' + count + ' 点体力 · ' + Math.max(0, player.hp) + '/' + player.maxHp)
    await pause(320)
    if (player.hp < 1) await dying(player, null)
  }
  async function loseMaxHp(player) {
    player.maxHp--
    player.hp = Math.min(player.hp, player.maxHp)
    if (player.maxHp < 1) await die(player, null)
  }
  async function hurt(victim, { source = null, num = 1, nature = '', card = null, piercing = false, chained = false } = {}) {
    if (victim.dead || room.ended) return false
    if (has(victim, '天香') && (await tianxiang(victim, source))) return false
    const base = num
    if (victim.armor?.name === 'tengjia' && nature === 'fire' && !piercing) {
      num++
      note(victim.name + ' 的【藤甲】使火焰伤害 +1')
    }
    if (victim.armor?.name === 'baiyin' && num > 1 && !piercing) {
      num = 1
      note(victim.name + ' 的【白银狮子】将伤害降为 1')
    }
    const near = source && !source.dead && source !== victim && distanceTo(source, victim) <= 1
    const spread = Boolean(nature) && victim.linked
    if (spread) victim.linked = false
    victim.hp -= num
    pop(victim, -num)
    note(
      victim.name + ' 受到 ' + num + ' 点' + (nature === 'fire' ? '火焰' : nature === 'thunder' ? '雷电' : '') +
        '伤害 · ' + Math.max(0, victim.hp) + '/' + victim.maxHp,
    )
    await pause(320)
    if (victim.hp < 1) await dying(victim, source)
    else banter(victim, victim.hp === 1 ? 'low' : 'hurt')
    await afterHurt(victim, source, num, card, near)
    if (spread && !chained)
      for (const p of circle()) {
        if (!p.linked || p.dead) continue
        note('铁索传导到 ' + p.name)
        await hurt(p, { source, num: base, nature, card, chained: true })
      }
    return true
  }
  async function dying(victim, source) {
    if (room.ended || victim.dead) return
    if (has(victim, '不屈')) {
      const card = pull()
      const same = victim.wounds.some((c) => c.rank === card.rank)
      cast(victim, '不屈', '，翻出 ' + face(card) + (same ? '，和已有的“创”点数相同' : '，回复至 1 点体力'))
      if (same) room.discard.push(card)
      else {
        victim.wounds.push(card)
        recover(victim, 1 - victim.hp)
        return
      }
    }
    victim.dying = true
    if (has(victim, '涅槃') && !victim.limited.niepan && (await confirm(victim, '你濒死了 · 发动「涅槃」弃掉所有牌，回复到 3 点并摸三张？'))) {
      victim.limited.niepan = true
      await shed(victim, [...ownOf(victim), ...victim.judge])
      victim.facedown = victim.linked = false
      victim.hp = Math.min(3, victim.maxHp)
      victim.draw(3)
      cast(victim, '涅槃', '，回复至 ' + victim.hp + ' 点并摸三张牌')
    }
    const actor = room.players[room.turn]
    for (const p of circle()) {
      while (victim.hp < 1 && !p.dead) {
        if (!actor.dead && has(actor, '完杀') && p !== actor && p !== victim) break
        const play = await respond(p, 'tao', {
          victim,
          label: p === victim ? '你濒死了，还差 ' + (1 - victim.hp) + ' 点体力，要自救吗？' : victim.name + ' 濒死，要用【桃】救人吗？',
          skip: p === victim ? '放弃自救' : '不救',
          willing: p === victim || hostility(p, victim) <= -1,
        })
        if (!play) break
        const extra = play.name === 'tao' && p !== victim && p.group === '吴' && has(victim, '救援')
        if (extra) cast(victim, '救援', '，多回复 1 点')
        recover(victim, extra ? 2 : 1)
      }
      if (victim.hp > 0) break
    }
    victim.dying = false
    if (victim.hp < 1) await die(victim, source)
  }
  async function die(victim, source) {
    victim.dead = true
    victim.hp = 0
    victim.linked = victim.facedown = false
    note(victim.name + ' 已离场 ' + victim.identity)
    const killer = source && source !== victim ? source : null
    cutIn(killer || victim, killer ? '击杀' : '阵亡', killer ? killer.role + ' 击败 ' + victim.role : victim.role, { rival: killer && victim, dead: true })
    if (source && source !== victim && !source.dead) {
      banter(source, 'kill', 0.8)
      if (has(victim, '断肠')) {
        source.skills = []
        room.discard.push(...source.wounds.splice(0))
        cast(victim, '断肠', '，' + source.name + ' 失去所有技能')
      }
    }
    const cards = [...ownOf(victim), ...victim.judge]
    const heir = circle().find((p) => has(p, '行殇'))
    if (heir && cards.length) cast(heir, '行殇', '，获得 ' + victim.name + ' 的 ' + cards.length + ' 张牌')
    await shed(victim, cards, heir || 'discard')
    room.discard.push(...victim.fields.splice(0), ...victim.wounds.splice(0))
    await settle(victim, source)
  }
  async function settle(dead, killer) {
    if (room.ended) return
    if (!room.identity) {
      if (hero().dead || alive().length === 1) {
        room.ended = true
        note(hero().dead ? '你已离场，本局结束' : '你获胜了！')
        finale(!hero().dead, hero().dead ? '你已离场' : '活到了最后')
      }
      return
    }
    const living = alive()
    let winner
    if (dead.identity === '主公') winner = living.length === 1 && living[0].identity === '内奸' ? '内奸' : '反贼'
    else if (living.every((p) => ['主公', '忠臣'].includes(p.identity))) winner = '主忠'
    if (winner) {
      room.ended = true
      note(winner + '获胜 · ' + room.players.map((p) => p.name + '是' + p.identity).join('，'))
      finale((winner === '主忠' ? ['主公', '忠臣'] : [winner]).includes(hero().identity), winner + '获胜 · 你是' + hero().identity)
    } else if (killer && !killer.dead && dead.identity === '反贼') {
      killer.draw(3)
      note(killer.name + ' 击败反贼，摸三张牌')
    } else if (killer && !killer.dead && killer.identity === '主公' && dead.identity === '忠臣') {
      note('主公误伤忠臣，弃掉全部手牌和装备')
      await shed(killer, ownOf(killer))
    }
  }
  async function tianxiang(player, source) {
    const [card] = await chooseCards(player, {
      label: '你要受到伤害 · 弃一张红桃手牌发动「天香」转移？',
      cards: handOf(player).filter((c) => suitOf(player, c) === 'heart'),
      ai: () => bestFoe(player, others(player)) && cheapest(handOf(player).filter((c) => suitOf(player, c) === 'heart')),
    })
    if (!card) return false
    const target = await choosePlayer(player, { label: '天香 · 转移给谁？', options: others(player), skip: '取消' })
    if (!target) return false
    const how = await chooseOption(player, {
      label: '天香 · 对 ' + target.name,
      options: [['hurt', '受 1 点伤害，再按已损体力摸牌'], ['lose', '失去 1 点体力，获得这张红桃']],
      skip: null,
      ai: () => (target.isDamaged() ? 'lose' : 'hurt'),
    })
    aggress(player, target)
    await shed(player, [card])
    cast(player, '天香', '，转移给 ' + target.name)
    if (how === 'hurt') {
      await hurt(target, { source })
      if (!target.dead) target.draw(Math.min(5, target.maxHp - Math.max(0, target.hp)))
    } else {
      await loseHp(target)
      const at = room.discard.indexOf(card)
      if (!target.dead && at >= 0) target.hand.push(...room.discard.splice(at, 1))
    }
    return true
  }
  async function afterHurt(victim, source, num, card, near) {
    const gone = () => room.ended || victim.dead
    if (source && !source.dead && !room.ended) {
      if (near && has(source, '狂骨'))
        for (let i = 0; i < num; i++) {
          const heal = source.isDamaged() && (await chooseOption(source, {
            label: '狂骨 · 选择一项', options: [[true, '回复 1 点体力'], [false, '摸一张牌']], skip: null, ai: () => true,
          }))
          cast(source, '狂骨', heal ? '' : '，摸一张牌')
          if (heal) recover(source)
          else source.draw(1)
        }
      const lord = room.players.find((p) => !p.dead && has(p, '暴虐'))
      if (lord && lord !== source && source.group === '群' && lord.isDamaged() &&
        (await confirm(source, '暴虐 · 判定，黑桃则 ' + lord.name + ' 回复 1 点？', hostility(source, lord) < 0))) {
        cast(lord, '暴虐')
        if ((await judge(source, '暴虐')).suit === 'spade') recover(lord)
      }
    }
    if (gone()) return
    if (has(victim, '奸雄') && claim(card, victim))
      cast(victim, '奸雄', '，获得' + card.raws.map((c) => '【' + names[c.name] + '】').join(''))
    const foe = source && source !== victim ? source : null
    if (has(victim, '反馈') && foe && !foe.dead && ownCount(foe) && (victim !== hero() ? hostility(victim, foe) >= 0 : true)) {
      if (await takeFrom(victim, foe, { title: '反馈', steal: true, skip: '不发动' })) flash(victim, '反馈')
    }
    if (gone()) return
    if (has(victim, '刚烈') && foe && !foe.dead &&
      (await confirm(victim, '刚烈 · 判定，非红桃则 ' + foe.name + ' 弃两张手牌或受 1 点伤害？', hostility(victim, foe) > 0))) {
      cast(victim, '刚烈')
      const result = await judge(victim, '刚烈', (c) => c.suit !== 'heart')
      if (result.suit !== 'heart' && !foe.dead) {
        const dumped = await chooseCards(foe, {
          label: '刚烈 · 弃两张手牌，否则受到 1 点伤害', cards: foe.hand, min: 2, skip: '受 1 点伤害',
          ai: () => (foe.hp < 3 || foe.hand.length > 3) && cheapest(foe.hand, 2),
        })
        if (dumped.length === 2) await shed(foe, dumped)
        else await hurt(foe, { source: victim })
      }
    }
    if (has(victim, '新生')) {
      addMasks(victim, num)
      cast(victim, '新生', '，现有 ' + victim.masks.length + ' 张化身牌')
    }
    for (let i = 0; i < num && !gone(); i++) {
      if (has(victim, '遗计')) {
        cast(victim, '遗计')
        for (const gift of [pull(), pull()]) {
          const to = await choosePlayer(victim, {
            label: '遗计 · 把 ' + face(gift) + '【' + names[gift.name] + '】给谁？', options: alive(), skip: '自己留下', ai: () => victim,
          })
          ;(to || victim).hand.push(gift)
          if (to && to !== victim) note(victim.name + ' 把一张牌交给 ' + to.name)
        }
      }
      if (has(victim, '节命')) {
        const lack = (p) => Math.min(5, p.maxHp) - p.hand.length
        const to = await choosePlayer(victim, {
          label: '节命 · 让谁把手牌补到体力上限？', options: alive().filter((p) => lack(p) > 0),
          ai: () => alive().filter((p) => lack(p) > 0 && hostility(victim, p) < 0).sort((a, b) => lack(b) - lack(a))[0],
        })
        if (to) {
          cast(victim, '节命', '，' + to.name + ' 摸 ' + lack(to) + ' 张牌')
          to.draw(lack(to))
        }
      }
    }
    if (gone()) return
    if (has(victim, '放逐')) {
      const count = victim.maxHp - victim.hp
      const to = await choosePlayer(victim, {
        label: '放逐 · 令谁摸 ' + count + ' 张牌并翻面？', options: others(victim),
        ai: () => others(victim).find((p) => p.facedown && hostility(victim, p) < 0) || bestFoe(victim, others(victim).filter((p) => !p.facedown)),
      })
      if (to) {
        to.draw(count)
        cast(victim, '放逐', '，' + to.name + ' 摸 ' + count + ' 张牌' + (to.facedown ? '并翻回正面' : '并翻面'))
        await flip(to)
      }
    }
  }
  // 从别人那里拿或拆一张牌。手牌是暗的，只能盲选。
  async function takeFrom(player, target, { title, steal = false, judged = false, skip = null, quiet = false }) {
    const hand = shuffle(target.hand.slice())
    const gear = equipment(target)
    const zone = judged ? target.judge : []
    if (!hand.length && !gear.length && !zone.length) return null
    let card
    if (player === hero())
      card = await pickCard(
        title + ' · ' + target.name,
        [['装备区', gear], ['判定区', zone], ['手牌 · 暗选', hand, true]],
        steal ? '拿走' : '弃掉',
        skip,
      )
    else if (hostility(player, target) < 0) card = zone[0] || gear.find((c) => c.name === 'baiyin' && target.isDamaged()) || hand[0] || gear[0]
    else card = target.armor || target.weapon || hand[0] || gear[0] || zone[0]
    if (!card) return null
    const hidden = target.hand.includes(card)
    const label = steal && hidden ? '一张手牌' : '【' + face(card) + ' ' + names[card.name] + '】'
    if (steal) fly(hidden && player !== hero() ? null : card, seatBox(target), seatBox(player))
    note(player.name + (steal ? ' 拿走了 ' : ' 弃掉了 ') + target.name + ' 的' + label)
    await shed(target, [card], steal ? player : 'discard')
    if (hidden && !quiet) await spur(target)
    return card
  }
  // 奋激：有人的手牌被别人拿走或拆掉后，周泰可以失去 1 点体力让他摸两张。
  async function spur(target) {
    for (const p of circle()) {
      if (!has(p, '奋激') || p.dead || target.dead || room.ended) continue
      const worthy = (p === target || hostility(p, target) < 0) && (p.hp > 2 || (p.hp > 1 && target.hand.length < 2))
      if (!(await confirm(p, '奋激 · 失去 1 点体力，令 ' + (p === target ? '自己' : target.name) + ' 摸两张牌？', worthy))) continue
      cast(p, '奋激', '，' + target.name + ' 摸两张牌')
      await loseHp(p)
      if (!target.dead) target.draw(2)
    }
  }
  async function harvest(player, play) {
    const order = circle(player.playerid)
    const table = order.map(() => pull())
    for (const p of order) {
      if (room.ended || p.dead || (await nullified(player, play, p))) continue
      const card =
        p === hero()
          ? await pickCard('五谷丰登', [['亮出的牌', table]], '获得')
          : cheapest(table, table.length).at(-1)
      table.splice(table.indexOf(card), 1)
      p.hand.push(card)
      note(p.name + ' 获得【' + names[card.name] + '】')
    }
    room.discard.push(...table)
  }
  async function judgment(player) {
    const skip = { play: false, draw: false }
    if (player.judge.length) announce(player)
    for (const card of player.judge.slice().reverse()) {
      if (player.dead || room.ended) break
      if (!player.judge.includes(card)) continue
      const kind = kindOf(card)
      const play = make(player, [card], kind)
      play.tone = color(card)
      player.judge.splice(player.judge.indexOf(card), 1)
      let hit = false
      if (!(await nullified(null, play, player))) {
        const safe = {
          shandian: (c) => !(c.suit === 'spade' && c.rank >= 2 && c.rank <= 9),
          bingliang: (c) => c.suit === 'club',
          lebu: (c) => c.suit === 'heart',
        }[kind]
        hit = !safe(await judge(player, names[kind], safe))
        note(player.name + ' ' + names[kind] + (hit ? { shandian: '命中', bingliang: '生效 · 跳过摸牌', lebu: '生效 · 跳过出牌' }[kind] : '未生效'))
      }
      const next =
        kind === 'shandian' && !hit &&
        orderedAfter(player).find((p) => !immune(p, play) && !p.judge.some((c) => kindOf(c) === 'shandian'))
      if (next) {
        next.judge.push(card)
        note('闪电移至 ' + next.name)
      } else if (kind === 'shandian' && !hit) player.judge.push(card)
      else {
        delete card.viewedAs
        room.discard.push(card)
      }
      if (hit && kind === 'shandian') await hurt(player, { num: 3, nature: 'thunder' })
      else if (hit) skip[kind === 'lebu' ? 'play' : 'draw'] = true
    }
    return skip
  }
  // ---- 用牌。
  // 指定第一个目标后，补选方天画戟、天义、铁索的其余目标和借刀的受害者。返回空表示取消。
  async function aimMore(player, play, first) {
    if (!first) return []
    const targets = [first]
    let max = 1
    if (play.name === 'tiesuo') max = 2
    if (isSha(play)) {
      const last = player.hand.every((card) => play.raws.includes(card))
      if (player.weapon?.name === 'fangtian' && last && play.raws.length && !play.raws.includes(player.weapon)) max += 2
      if (player.tianyi === 'win') max++
    }
    while (targets.length < max) {
      const pool = alive().filter((p) => !targets.includes(p) && canTarget(player, play, p))
      const next = await choosePlayer(player, {
        label: '【' + names[play.name] + '】还能再选一个目标',
        options: pool,
        skip: '只选这一个',
        ai: () => bestFoe(player, pool.filter((p) => play.name !== 'tiesuo' || !p.linked)),
      })
      if (!next) break
      targets.push(next)
    }
    if (play.name === 'jiedao') {
      play.victim = await choosePlayer(player, {
        label: '借刀杀人 · 让 ' + first.name + ' 对谁出杀？', options: bladeVictims(first), skip: '取消',
      })
      if (!play.victim) return null
    }
    return targets
  }
  async function use(player, play, targets = [], free = false) {
    const key = play.name
    if (isSha(play)) {
      if (!free) player.attacks++
      if (player.playerid === room.turn) player.slashed = true
    }
    if (key === 'taoyuan' || key === 'wugu') targets = circle(player.playerid)
    else if (multi.includes(key)) targets = orderedAfter(player).filter((p) => !immune(p, play))
    else if (!targets.length) targets = [player]
    const aimed = targets.filter((p) => p !== player)
    launch(player, play, aimed, play.raws[0])
    say({ from: player, card: play, targets })
    announce(player, aimed)
    if (play.skill && play.raws.length) convertNote(player, play, '使用')
    if (hostile.includes(key)) for (const p of aimed) aggress(player, p)
    await shed(player, play.raws, null)
    await pause(player === hero() ? 420 : 700)
    if (tricks.includes(key) && has(player, '集智')) {
      player.draw(1)
      cast(player, '集智', '，摸一张牌')
    }
    const [raw] = play.raws
    if (slots[key]) {
      const old = player[slots[key]]
      if (old) await shed(player, [old])
      player[slots[key]] = raw
      return
    }
    if (delayed.includes(key)) {
      if (raw.name !== key) raw.viewedAs = key
      targets[0].judge.push(raw)
      return
    }
    if (key === 'jiu') {
      player.used.jiu = player.drunk = true
      note(player.name + ' 喝了【酒】，本回合下一张【杀】伤害 +1')
    } else if (key === 'tao') recover(player)
    else if (key === 'wugu') await harvest(player, play)
    else if (isSha(play)) await slashAll(player, play, targets)
    else {
      let source = player
      if (key === 'nanman') source = circle().find((p) => has(p, '祸首')) || player
      for (const victim of targets) {
        if (room.ended) break
        if (!victim.dead) await affect(player, play, victim, source)
      }
    }
    if (key === 'nanman' && !room.ended) {
      const keeper = others(player).find((p) => has(p, '巨象'))
      if (keeper && claim(play, keeper)) cast(keeper, '巨象', '，获得【南蛮入侵】')
    }
    if (!play.claimed) room.discard.push(...play.raws)
  }
  // 一张锦囊对一名目标生效。
  async function affect(player, play, victim, source) {
    const key = play.name
    const trick = '【' + names[key] + '】'
    if (key === 'taoyuan' && !victim.isDamaged()) return
    if (key === 'nanman' && (has(victim, '祸首') || has(victim, '巨象')))
      return cast(victim, has(victim, '祸首') ? '祸首' : '巨象', '，' + trick + '无效')
    if (multi.includes(key) && key !== 'taoyuan' && victim.armor?.name === 'tengjia') return note(victim.name + ' 的【藤甲】使' + trick + '无效')
    if (key === 'juedou') await jiang(player, [player, victim])
    if (await nullified(player, play, victim)) return
    switch (key) {
      case 'taoyuan':
        return recover(victim)
      case 'wuzhong':
        victim.draw(2)
        return note(victim.name + ' 摸了 2 张牌')
      case 'guohe':
      case 'shunshou':
        return takeFrom(player, victim, { title: names[key], steal: key === 'shunshou', judged: true })
      case 'tiesuo':
        victim.linked = !victim.linked
        return note(victim.name + (victim.linked ? ' 被横置' : ' 解除横置'))
      case 'nanman':
        if (!(await respond(victim, 'sha', { label: trick + ' · 打出一张【杀】，否则受到 1 点伤害' })))
          await hurt(victim, { source, card: play })
        return
      case 'wanjian':
        if (!(await dodge(victim, trick + ' · 打出一张【闪】，否则受到 1 点伤害'))) await hurt(victim, { source, card: play })
        return
      case 'juedou':
        return duel(player, victim, play)
      case 'huogong':
        return fireAttack(player, victim, play)
      case 'jiedao':
        if (play.victim.dead || !victim.weapon) return
        if (!(await forceSha(victim, play.victim, '借刀杀人 · 对 ' + play.victim.name + ' 出【杀】，否则交出武器', '交出武器', hostility(victim, play.victim) > 0)) &&
          victim.weapon && !player.dead) {
          note(player.name + ' 获得 ' + victim.name + ' 的【' + names[victim.weapon.name] + '】')
          await shed(victim, [victim.weapon], player)
        }
    }
  }
  // 激昂：使用或成为红色杀、决斗目标时摸牌。
  async function jiang(player, group) {
    for (const p of group)
      if (has(p, '激昂') && !p.dead) {
        p.draw(1)
        cast(p, '激昂', '，摸一张牌')
      }
  }
  async function duel(player, target, card = null) {
    let turn = target
    let foe = player
    for (;;) {
      const need = has(foe, '无双') ? 2 : 1
      for (let i = 0; i < need; i++) {
        const label = '【决斗】· ' + (need > 1 ? '无双，还要出 ' + (need - i) + ' 张' : '出一张') + '【杀】，否则受到伤害'
        if (!(await respond(turn, 'sha', { label })))
          return hurt(turn, { source: foe, num: 1 + Number(foe === player && !!player.luoyi), card })
      }
      ;[turn, foe] = [foe, turn]
    }
  }
  async function fireAttack(player, target, play) {
    if (!target.hand.length) return
    const [shown] = await chooseCards(target, {
      label: '火攻 · 展示一张手牌', cards: target.hand, skip: null, verb: '展示', ai: () => [sample(target.hand)],
    })
    const suit = suitOf(target, shown)
    note(target.name + ' 展示 ' + suits[suit] + '【' + names[shown.name] + '】')
    const same = handOf(player).filter((c) => suitOf(player, c) === suit)
    const [paid] = await chooseCards(player, {
      label: '火攻 · 弃一张 ' + suits[suit] + ' 手牌，造成 1 点火焰伤害', cards: same, skip: '放弃', ai: () => cheapest(same),
    })
    if (!paid) return
    await shed(player, [paid])
    await hurt(target, { source: player, nature: 'fire', card: play })
  }
  // 要求某人对指定目标出杀。返回是否出了。
  async function forceSha(player, victim, label, skip, willing = true, far = false) {
    const legalTo = (play) => canTarget(player, play, victim, far)
    const options = answers(player, 'sha').filter((o) => legalTo(make(player, [o.card], o.name)))
    if (player.tianyi === 'lose') return false
    let choice = null
    if (player === hero()) {
      if (!options.length && !(canPair(player) && legalTo(make(player, [], 'sha')))) return false
      const extras = canPair(player) ? [['pair', '丈八蛇矛 · 两张当杀']] : []
      choice = await ask({ kind: 'cards', respond: 'sha', label, choices: options.map((o) => o.card), min: 1, max: 1, skip, extras })
      if (Array.isArray(choice)) [choice] = choice
    } else if (willing) choice = options[0]?.card
    if (!choice) return false
    let play
    if (choice === 'pair') {
      const cards = await chooseCards(player, { label: '丈八蛇矛 · 选两张手牌当【杀】', cards: handOf(player), min: 2, skip: '取消' })
      if (cards.length < 2) return false
      play = make(player, cards, 'sha', '丈八蛇矛')
    } else {
      const { name, skill } = options.find((o) => o.card === choice)
      play = make(player, [choice], name, skill)
    }
    await use(player, play, [victim], true)
    return true
  }
  async function slashAll(player, play, targets) {
    const piercing = player.weapon?.name === 'qinggang'
    const base = 1 + Number(!!player.drunk) + Number(!!player.luoyi)
    if (player.drunk) note(player.name + ' 的【酒】使此【杀】伤害 +1')
    player.drunk = false
    let nature = { huosha: 'fire', leisha: 'thunder' }[play.name] || ''
    if (play.name === 'sha' && player.weapon?.name === 'zhuque' &&
      (await confirm(player, '朱雀羽扇 · 把这张【杀】当【火杀】？', !targets.some((p) => p.armor?.name !== 'tengjia' && p.linked && hostility(player, p) < 0)))) {
      nature = 'fire'
      cast(player, '朱雀羽扇', '，此【杀】改为火焰伤害')
    }
    if (play.tone === 'red') await jiang(player, [player])
    for (const target of targets) {
      if (room.ended) return
      if (!target.dead) await slash(player, target, play, { base, nature, piercing })
    }
    if (has(player, '忠勇') && !stopped(player)) await zhongyong(player, play, targets)
  }
  // 忠勇：把这张杀，或目标出的闪，交给目标以外的人；拿到红色牌的人可以接着出杀。
  async function zhongyong(player, play, targets) {
    const sha = play.claimed ? [] : play.raws
    const shan = (play.dodges || []).filter((c) => room.discard.includes(c))
    if (!sha.length && !shan.length) return
    const red = (cards) => cards.some((c) => color(c) === 'red')
    const pool = others(player).filter((p) => !targets.includes(p))
    const to = await choosePlayer(player, {
      label: '忠勇 · 把' + [sha.length && '【杀】', shan.length && '【闪】'].filter(Boolean).join('或') + '交给谁？', options: pool, ai: () => friend(player, pool),
    })
    if (!to) return
    const told = (cards) => cards.map((c) => face(c) + '【' + names[c.name] + '】').join('') + (red(cards) ? '，对方可再出一张【杀】' : '')
    const gift = sha.length && shan.length
      ? await chooseOption(player, { label: '忠勇 · 给 ' + to.name + ' 哪张？', options: [[sha, told(sha)], [shan, told(shan)]], skip: null, ai: () => (red(sha) || !red(shan) ? sha : shan) })
      : sha.length ? sha : shan
    if (gift === sha) claim(play, to)
    else for (const card of gift) to.hand.push(...room.discard.splice(room.discard.indexOf(card), 1))
    cast(player, '忠勇', '，把' + gift.map((c) => '【' + names[c.name] + '】').join('') + '交给 ' + to.name)
    fly(gift[0], boxOf(el('stage')), seatBox(to))
    await pause(400)
    const blade = make(to, [], 'sha')
    const foes = red(gift) ? others(player).filter((p) => p !== to && inReach(player, p) && canTarget(to, blade, p, true)) : []
    if (!foes.length || !(answers(to, 'sha').length || canPair(to))) return
    const foe = await choosePlayer(to, { label: '忠勇 · 可以再出一张【杀】，对谁？', options: foes, skip: '不出' })
    if (foe) await forceSha(to, foe, '忠勇 · 对 ' + foe.name + ' 出哪张【杀】？', '不出', true, true)
  }
  // 化身：换上一张化身牌，得到它的一个技能，性别和势力也跟着变。
  function addMasks(player, count) {
    const taken = new Set(room.players.flatMap((p) => [p.role, ...p.masks]))
    player.masks.push(...shuffle(morphNames.filter((name) => !taken.has(name))).slice(0, count))
  }
  async function morph(player, when) {
    if (!has(player, '化身') || !player.masks.length) return
    const all = player.masks.flatMap((role) => morphable(heroByName(role)).map((skill) => ({ ...skill, role })))
    const rank = (o) => (morphRank[when].indexOf(o.name) + 1 || 99)
    const now = player.morph
    let next
    if (player === hero())
      next = await pickCard(now ? '化身 · 要换一个技能吗？' : '化身 · 选一个技能，性别和势力也会随之改变', [['化身牌 ' + player.masks.length, all]], '化身为', now && '保持「' + now.name + '」')
    else next = all.slice().sort((a, b) => rank(a) - rank(b))[0]
    if (!next || (now && next.name === now.name && next.role === now.role)) return
    const info = heroByName(next.role)
    player.skills = player.skills.filter((skill) => skill.name !== now?.name)
    grant(player, next.name)
    player.morph = next
    player.sex = info.sex === '女' ? 'female' : 'male'
    player.group = info.group
    cast(player, '化身', '，化为 ' + next.role + '，获得「' + next.name + '」')
    await pause(400)
  }
  async function slash(player, target, play, { base, nature, piercing }) {
    if (has(target, '流离')) target = await liuli(player, target)
    if (play.tone === 'red') await jiang(player, [target])
    if (has(target, '享乐') && !player.dead) {
      const pool = handOf(player).filter((c) => basics.includes(c.name))
      const [paid] = await chooseCards(player, {
        label: '享乐 · 弃一张基本牌，否则此【杀】无效', cards: pool, skip: '不弃', ai: () => cheapest(pool.filter((c) => c.name !== 'tao')),
      })
      if (!paid) return cast(target, '享乐', '，此【杀】无效')
      await shed(player, [paid])
    }
    let locked = false
    let extra = 0
    if (has(player, '鞬出') && ownCount(target)) {
      const taken = await takeFrom(player, target, { title: '鞬出', skip: '不发动' })
      if (taken) {
        flash(player, '鞬出')
        if (slots[taken.name]) {
          locked = true
          note('弃掉的是装备，此【杀】不能被【闪】响应')
        } else if (claim(play, target)) note(target.name + ' 获得此【杀】')
      }
    }
    if (has(player, '烈弓')) {
      if (target.hand.length <= player.hand.length) locked = true
      if (target.hp >= player.hp) extra++
      if (target.hand.length <= player.hand.length || extra)
        cast(player, '烈弓', '，' + [target.hand.length <= player.hand.length && '不可响应', extra && '伤害 +1'].filter(Boolean).join('、'))
    }
    if (has(player, '铁骑') && !locked) {
      cast(player, '铁骑')
      if (color(await judge(player, '铁骑', (c) => color(c) === 'red')) === 'red') {
        locked = true
        note('此【杀】不可被闪避')
      }
    }
    if (player.weapon?.name === 'cixiong' && player.sex !== target.sex && !target.dead) {
      const [paid] = await chooseCards(target, {
        label: '雌雄双股剑 · 弃一张手牌，否则 ' + player.name + ' 摸一张', cards: target.hand, skip: '让对方摸',
        ai: () => target.hand.length > 2 && cheapest(target.hand),
      })
      if (paid) await shed(target, [paid])
      else player.draw(1)
      cast(player, '雌雄双股剑', paid ? '，' + target.name + ' 弃一张手牌' : '，摸一张牌')
    }
    if (target.dead || room.ended) return
    if (!piercing && target.armor?.name === 'renwang' && play.tone === 'black') return note(target.name + ' 的【仁王盾】挡下了黑色【杀】')
    if (!piercing && target.armor?.name === 'tengjia' && !nature) return note(target.name + ' 的【藤甲】使普通【杀】无效')
    if (!locked) {
      const double = has(player, '无双') || (has(player, '肉林') && target.sex === 'female') || (has(target, '肉林') && player.sex === 'female')
      const need = double ? 2 : 1
      let got = 0
      while (got < need) {
        const label = who(player) + ' 对你使用【' + names[play.name] + '】· ' + (need > 1 ? '需要 ' + need + ' 张【闪】，还差 ' + (need - got) + ' 张' : '打出一张【闪】')
        const out = await dodge(target, label, piercing)
        if (!out) break
        if (out.by === target) (play.dodges ||= []).push(...out.raws)
        got++
      }
      if (got >= need) return missed(player, target, play, { base: base + extra, nature, piercing })
    }
    await strikeHome(player, target, play, { num: base + extra, nature, piercing })
  }
  async function liuli(player, target) {
    const options = others(target).filter((p) => p !== player && inReach(target, p) && !(has(p, '空城') && !p.hand.length))
    const foe = target === hero() ? null : bestFoe(target, options)
    const [paid] = options.length
      ? await chooseCards(target, {
          label: '流离 · 弃一张牌，把【杀】转给攻击范围内的人？', cards: ownOf(target), ai: () => foe && cheapest(ownOf(target)),
        })
      : []
    if (!paid) return target
    const to = await choosePlayer(target, { label: '流离 · 转给谁？', options, skip: '取消', ai: () => foe })
    if (!to) return target
    await shed(target, [paid])
    cast(target, '流离', '，将【杀】转给 ' + to.name)
    announce(player, [to])
    await pause(400)
    return to
  }
  async function missed(player, target, play, { base, nature, piercing }) {
    if (player.dead || target.dead || room.ended) return
    if (player.weapon?.name === 'qinglong')
      await forceSha(player, target, '青龙偃月刀 · 再对 ' + target.name + ' 出一张【杀】？', '算了', hostility(player, target) > 0)
    else if (player.weapon?.name === 'guanshi') {
      const pool = ownOf(player).filter((c) => c !== player.weapon)
      const paid = await chooseCards(player, {
        label: '贯石斧 · 弃两张牌，让这张【杀】仍然命中？', cards: pool, min: 2, ai: () => (target.hp <= base || pool.length > 4) && cheapest(pool, 2),
      })
      if (paid.length < 2) return
      await shed(player, paid)
      cast(player, '贯石斧', '，此【杀】仍造成伤害')
      await strikeHome(player, target, play, { num: base, nature, piercing })
    }
  }
  async function strikeHome(player, target, play, { num, nature, piercing }) {
    if (player.weapon?.name === 'hanbing' && ownCount(target) &&
      (await confirm(player, '寒冰剑 · 防止伤害，改为弃掉 ' + target.name + ' 两张牌？', target.hp > num && ownCount(target) > 1))) {
      cast(player, '寒冰剑')
      const held = target.hand.length
      for (let i = 0; i < 2 && ownCount(target); i++) await takeFrom(player, target, { title: '寒冰剑', quiet: true })
      if (target.hand.length < held) await spur(target)
      return
    }
    const horses = [target.offense, target.defense].filter(Boolean)
    if (player.weapon?.name === 'qilin' && horses.length) {
      const horse = await chooseOption(player, {
        label: '麒麟弓 · 弃掉 ' + target.name + ' 的坐骑？', options: horses.map((c) => [c, names[c.name]]), ai: () => horses.at(-1),
      })
      if (horse) {
        cast(player, '麒麟弓', '，弃掉【' + names[horse.name] + '】')
        await shed(target, [horse])
      }
    }
    if (player.weapon?.name === 'guding' && !target.hand.length) {
      num++
      cast(player, '古锭刀', '，伤害 +1')
    }
    if (!(await hurt(target, { source: player, num, nature, card: play, piercing })) || room.ended) return
    if (has(player, '烈刃') && !player.dead && !target.dead && player.hand.length && target.hand.length &&
      (await confirm(player, '烈刃 · 与 ' + target.name + ' 拼点，赢了获得对方一张牌？'))) {
      cast(player, '烈刃')
      if ((await contest(player, target)).win && ownCount(target)) await takeFrom(player, target, { title: '烈刃', steal: true })
    }
    for (const bard of circle()) {
      if (!has(bard, '悲歌') || bard.dead || target.dead || room.ended) continue
      const pool = ownOf(bard)
      const [paid] = await chooseCards(bard, {
        label: '悲歌 · 弃一张牌，令受伤的 ' + target.name + ' 判定？', cards: pool,
        ai: () => (bard === target || hostility(bard, target) < 0) && hostility(bard, player) > 0 && cheapest(pool),
      })
      if (!paid) continue
      await shed(bard, [paid])
      cast(bard, '悲歌')
      const { suit } = await judge(target, '悲歌', () => true)
      if (suit === 'heart') recover(target)
      else if (suit === 'diamond') target.draw(2)
      else if (player.dead) continue
      else if (suit === 'spade') {
        note(player.name + ' 翻面')
        await flip(player)
      } else {
        const own = ownOf(player)
        await shed(player, own.length <= 2 ? own : await chooseCards(player, { label: '悲歌 · 弃两张牌', cards: own, min: 2, skip: null }))
      }
    }
  }
  // 拼点：点数大的赢，相同算没赢。
  async function contest(a, b) {
    const one = async (p) =>
      (await chooseCards(p, {
        label: '拼点 · 选一张手牌，点数大的赢', cards: p.hand, skip: null, verb: '拼点',
        ai: () => [p.hand.slice().sort((x, y) => y.rank - x.rank)[0]],
      }))[0]
    const cards = [await one(a), await one(b)]
    await shed(a, [cards[0]])
    await shed(b, [cards[1]])
    const win = cards[0].rank > cards[1].rank
    note('拼点 · ' + a.name + ' ' + face(cards[0]) + ' 对 ' + b.name + ' ' + face(cards[1]) + ' · ' + a.name + (win ? ' 赢' : ' 没赢'))
    await pause(500)
    return { win, cards }
  }
  // ---- 主动技能。每个技能自己负责选牌和选人，中途取消就什么都不发生。
  const once = (key) => (player) => !player.used[key]
  const skills = {
    jieyin: {
      name: '结姻',
      ready: (p) => once('jieyin')(p) && p.hand.length >= 2 && grooms(p).length > 0,
      async run(p) {
        const to = await choosePlayer(p, {
          label: '结姻 · 与哪位受伤的男性角色各回复 1 点？', options: grooms(p), skip: '取消',
          ai: () => p.isDamaged() && p.hand.length > p.hp && (friend(p, grooms(p)) || (!room.identity && grooms(p)[0])),
        })
        const cards = to ? await chooseCards(p, { label: '结姻 · 弃两张手牌', cards: p.hand, min: 2, skip: '取消', verb: '弃掉' }) : []
        if (cards.length < 2) return false
        p.used.jieyin = true
        cast(p, '结姻', '，目标 ' + to.name)
        announce(p, [to])
        await shed(p, cards)
        recover(p)
        recover(to)
        return true
      },
    },
    fanjian: {
      name: '反间',
      ready: (p) => once('fanjian')(p) && p.hand.length > 0,
      async run(p) {
        const to = await choosePlayer(p, { label: '反间 · 让谁猜你的手牌花色？', options: others(p), skip: '取消' })
        if (!to) return false
        p.used.fanjian = true
        aggress(p, to)
        announce(p, [to])
        cast(p, '反间', '，目标 ' + to.name)
        await pause(400)
        const suit = await chooseOption(to, {
          label: '反间 · 猜 ' + p.name + ' 给你的牌是什么花色，猜错受 1 点伤害', options: Object.entries(suits), skip: null,
          ai: () => sample(Object.keys(suits)),
        })
        const card = sample(p.hand)
        const real = suitOf(p, card)
        fly(null, seatBox(p), seatBox(to))
        await shed(p, [card], to)
        note(to.name + ' 猜 ' + suits[suit] + '，实际是 ' + suits[real] + (suit === real ? '，猜对了' : '，猜错了'))
        if (suit !== real) await hurt(to, { source: p })
        return true
      },
    },
    kurou: {
      name: '苦肉',
      ready: () => true,
      async run(p) {
        if (p === hero() ? p.hp === 1 && !(await confirm(p, '苦肉 · 你只剩 1 点体力，发动会濒死，确定吗？')) : p.hp < 3 || p.hand.length > 3) return false
        cast(p, '苦肉')
        await loseHp(p)
        if (!p.dead) p.draw(2)
        return true
      },
    },
    zhiheng: {
      name: '制衡',
      ready: (p) => once('zhiheng')(p) && ownOf(p).length > 0,
      async run(p) {
        const pool = ownOf(p)
        const cards = await chooseCards(p, {
          label: '制衡 · 选要换掉的牌', cards: pool, max: pool.length, skip: '取消', verb: '换掉', ai: () => p.hand.filter((c) => worth(c) < 6.5),
        })
        if (!cards.length) return false
        p.used.zhiheng = true
        await shed(p, cards)
        p.draw(cards.length)
        cast(p, '制衡', '，换掉 ' + cards.length + ' 张牌')
        return true
      },
    },
    qingnang: {
      name: '青囊',
      ready: (p) => once('qingnang')(p) && p.hand.length > 0 && alive().some((t) => t.isDamaged()),
      async run(p) {
        const pool = alive().filter((t) => t.isDamaged())
        const to = await choosePlayer(p, {
          label: '青囊 · 让谁回复 1 点体力？', options: pool, skip: '取消', ai: () => (p.isDamaged() ? p : friend(p, pool)),
        })
        const [card] = to ? await chooseCards(p, { label: '青囊 · 弃一张手牌', cards: p.hand, skip: '取消', verb: '弃掉' }) : []
        if (!card) return false
        p.used.qingnang = true
        await shed(p, [card])
        cast(p, '青囊', '，目标 ' + to.name)
        recover(to)
        return true
      },
    },
    rende: {
      name: '仁德',
      ready: (p) => p.hand.length > 0,
      async run(p) {
        const to = await choosePlayer(p, {
          label: '仁德 · 把牌交给谁？', options: others(p), skip: '取消', ai: () => p.hand.length > p.hp && friend(p, others(p)),
        })
        const cards = to
          ? await chooseCards(p, { label: '仁德 · 选要交给 ' + to.name + ' 的牌', cards: p.hand, max: p.hand.length, skip: '取消', verb: '交出', ai: () => cheapest(p.hand, 2) })
          : []
        if (!cards.length) return false
        const before = p.used.rende || 0
        p.used.rende = before + cards.length
        for (const card of cards) fly(p === hero() || to === hero() ? card : null, seatBox(p), seatBox(to))
        await shed(p, cards, to)
        cast(p, '仁德', '，交给 ' + to.name + ' ' + cards.length + ' 张牌')
        if (before < 2 && p.used.rende >= 2) recover(p)
        return true
      },
    },
    lijian: {
      name: '离间',
      ready: (p) => once('lijian')(p) && ownOf(p).length > 0 && lovers(p).length > 0,
      async run(p) {
        const first = await choosePlayer(p, { label: '离间 · 谁来发起【决斗】？', options: lovers(p), skip: '取消' })
        const pool = first ? rivals(p, first) : []
        const second = first && (await choosePlayer(p, {
          label: '离间 · ' + first.name + ' 与谁决斗？', options: pool, skip: '取消', ai: () => bestFoe(p, pool),
        }))
        const [card] = second ? await chooseCards(p, { label: '离间 · 弃一张牌', cards: ownOf(p), skip: '取消', verb: '弃掉' }) : []
        if (!card) return false
        p.used.lijian = true
        await shed(p, [card])
        cast(p, '离间', '，' + first.name + ' 与 ' + second.name + ' 决斗')
        aggress(p, second)
        announce(first, [second])
        launch(first, make(first, [], 'juedou'), [second])
        await pause(600)
        await jiang(first, [first, second])
        await duel(first, second)
        return true
      },
    },
    qiangxi: {
      name: '强袭',
      ready: (p) => (p.used.qiangxi || []).length < 2 && others(p).some((t) => !p.used.qiangxi?.includes(t)),
      async run(p) {
        const pool = others(p).filter((t) => !p.used.qiangxi?.includes(t))
        const to = await choosePlayer(p, {
          label: '强袭 · 对谁造成 1 点伤害？', options: pool, skip: '取消',
          ai: () => (p.hp > 2 || ownOf(p).some((c) => slots[c.name] === 'weapon')) && bestFoe(p, pool),
        })
        if (!to) return false
        const arms = ownOf(p).filter((c) => slots[c.name] === 'weapon')
        const [arm] = await chooseCards(p, { label: '强袭 · 弃一张武器牌，或失去 1 点体力', cards: arms, skip: '失去 1 点体力', verb: '弃掉' })
        p.used.qiangxi = [...(p.used.qiangxi || []), to]
        cast(p, '强袭', '，目标 ' + to.name)
        aggress(p, to)
        announce(p, [to])
        if (arm) await shed(p, [arm])
        else await loseHp(p)
        await hurt(to, { source: p })
        return true
      },
    },
    tiaoxin: {
      name: '挑衅',
      ready: (p) => once('tiaoxin')(p) && others(p).some((t) => inReach(t, p)),
      async run(p) {
        const pool = others(p).filter((t) => inReach(t, p))
        const to = await choosePlayer(p, {
          label: '挑衅 · 选一个够得着你的人', options: pool, skip: '取消', ai: () => bestFoe(p, pool.filter((t) => ownCount(t))),
        })
        if (!to) return false
        p.used.tiaoxin = true
        cast(p, '挑衅', '，目标 ' + to.name)
        aggress(p, to)
        if (!(await forceSha(to, p, '挑衅 · 对 ' + p.name + ' 出一张【杀】，否则被弃一张牌', '不出')) && !p.dead && !to.dead)
          await takeFrom(p, to, { title: '挑衅' })
        return true
      },
    },
    luanwu: {
      name: '乱武',
      ready: (p) => !p.limited.luanwu,
      async run(p) {
        if (p === hero() ? !(await confirm(p, '乱武 · 限定技，令所有其他角色对最近的人出【杀】或失去 1 点体力')) : crowdScore(p) < 2) return false
        p.limited.luanwu = true
        cast(p, '乱武')
        for (const t of orderedAfter(p)) {
          if (t.dead || room.ended) continue
          const near = Math.min(...others(t).map((q) => distanceTo(t, q)))
          const sha = make(t, [], 'sha')
          const pool = others(t).filter((q) => distanceTo(t, q) === near && canTarget(t, sha, q))
          const victim = answers(t, 'sha').length || canPair(t)
            ? await choosePlayer(t, { label: '乱武 · 对最近的谁出【杀】？', options: pool, skip: '失去 1 点体力', ai: () => bestFoe(t, pool) || pool[0] })
            : null
          if (!victim || !(await forceSha(t, victim, '乱武 · 对 ' + victim.name + ' 出【杀】，否则失去 1 点体力', '失去 1 点体力'))) await loseHp(t)
        }
        return true
      },
    },
    tianyi: {
      name: '天义',
      ready: (p) => once('tianyi')(p) && p.hand.length > 0 && others(p).some((t) => t.hand.length),
      async run(p) {
        const pool = others(p).filter((t) => t.hand.length)
        const to = await choosePlayer(p, {
          label: '天义 · 与谁拼点？', options: pool, skip: '取消', ai: () => p.hand.some((c) => c.rank > 9) && p.hand.length > 1 && bestFoe(p, pool),
        })
        if (!to) return false
        p.used.tianyi = true
        cast(p, '天义')
        p.tianyi = (await contest(p, to)).win ? 'win' : 'lose'
        note(p.tianyi === 'win' ? p.name + ' 本回合出【杀】无距离限制，次数和目标各 +1' : p.name + ' 本回合不能出【杀】')
        return true
      },
    },
    zhijian: {
      name: '直谏',
      ready: (p) => p.hand.some((c) => slots[c.name] && others(p).some((t) => !t[slots[c.name]])),
      async run(p) {
        const fits = (c) => others(p).filter((t) => !t[slots[c.name]])
        const pool = p.hand.filter((c) => slots[c.name] && fits(c).length)
        const [card] = await chooseCards(p, {
          label: '直谏 · 选一张装备牌', cards: pool, skip: '取消', ai: () => pool.filter((c) => friend(p, fits(c))).slice(0, 1),
        })
        const to = card && (await choosePlayer(p, { label: '直谏 · 装给谁？', options: fits(card), skip: '取消', ai: () => friend(p, fits(card)) }))
        if (!to) return false
        await shed(p, [card], null)
        to[slots[card.name]] = card
        p.draw(1)
        cast(p, '直谏', '，给 ' + to.name + ' 装上【' + names[card.name] + '】，摸一张牌')
        return true
      },
    },
    quhu: {
      name: '驱虎',
      ready: (p) => once('quhu')(p) && p.hand.length > 0 && others(p).some((t) => t.hp > p.hp && t.hand.length),
      async run(p) {
        const pool = others(p).filter((t) => t.hp > p.hp && t.hand.length)
        const prey = (t) => others(t).filter((q) => inReach(t, q))
        const to = await choosePlayer(p, {
          label: '驱虎 · 与谁拼点？', options: pool, skip: '取消',
          ai: () => p.hand.some((c) => c.rank > 10) && pool.find((t) => bestFoe(p, prey(t).filter((q) => q !== p))),
        })
        if (!to) return false
        p.used.quhu = true
        cast(p, '驱虎', '，目标 ' + to.name)
        if (!(await contest(p, to)).win) await hurt(p, { source: to })
        else {
          const victim = await choosePlayer(p, { label: '驱虎 · 让 ' + to.name + ' 伤害谁？', options: prey(to), skip: null })
          if (victim) await hurt(victim, { source: to })
        }
        return true
      },
    },
    luanji: {
      name: '乱击',
      ready: (p) => pairs(p).length > 0,
      async run(p) {
        const pool = pairs(p)
        const [first] = await chooseCards(p, {
          label: '乱击 · 选两张同花色手牌当【万箭齐发】', cards: pool, skip: '取消',
          ai: () => crowdScore(p) > 0 && cheapest(pool.filter((c) => worth(c) < 7)),
        })
        const mates = first ? pool.filter((c) => c !== first && suitOf(p, c) === suitOf(p, first)) : []
        const [second] = await chooseCards(p, { label: '乱击 · 再选一张 ' + suits[first && suitOf(p, first)], cards: mates, skip: '取消' })
        if (!second) return false
        await use(p, make(p, [first, second], 'wanjian', '乱击'))
        return true
      },
    },
    zhangba: {
      name: '丈八蛇矛',
      owned: (p) => p.weapon?.name === 'zhangba',
      ready: (p) => canPair(p) && legal(p, make(p, [], 'sha')),
      async run(p) {
        const pool = handOf(p)
        const cards = await chooseCards(p, {
          label: '丈八蛇矛 · 选两张手牌当【杀】', cards: pool, min: 2, skip: '取消',
          ai: () => !answers(p, 'sha').length && pool.length > 3 && cheapest(pool, 2),
        })
        if (cards.length < 2) return false
        const play = make(p, cards, 'sha', '丈八蛇矛')
        const to = await choosePlayer(p, { label: '丈八蛇矛 · 对谁出【杀】？', options: others(p).filter((t) => canTarget(p, play, t)), skip: '取消' })
        const targets = to && (await aimMore(p, play, to))
        if (!targets) return false
        await use(p, play, targets)
        return true
      },
    },
    muniu: {
      name: '木牛流马',
      owned: (p) => p.treasure?.name === 'muniu',
      ready: (p) => once('muniu')(p) && p.hand.length > 0,
      async run(p) {
        const [card] = await chooseCards(p, { label: '木牛流马 · 把一张手牌扣在下面', cards: p.hand, skip: '取消', verb: '扣置', ai: () => [] })
        if (!card) return false
        p.used.muniu = true
        await shed(p, [card], null)
        p.cargo.push(card)
        cast(p, '木牛流马', '，扣置一张手牌')
        const free = others(p).filter((t) => !t.treasure)
        const to = await choosePlayer(p, { label: '木牛流马 · 连同扣着的牌移给别人？', options: free, skip: '自己留着' })
        if (to) {
          to.cargo.push(...p.cargo.splice(0))
          const cart = p.treasure
          await shed(p, [cart], null)
          to.treasure = cart
          note(p.name + ' 把【木牛流马】移给 ' + to.name)
        }
        return true
      },
    },
    jijiang: {
      name: '激将',
      ready: (p) => legal(p, make(p, [], 'sha')) && others(p).some((t) => t.group === '蜀') && !p.used.jijiang,
      async run(p) {
        const sha = make(p, [], 'sha')
        const to = await choosePlayer(p, { label: '激将 · 想对谁出【杀】？', options: others(p).filter((t) => canTarget(p, sha, t)), skip: '取消' })
        if (!to) return false
        // 没人响应时本回合不再重复询问。
        p.used.jijiang = true
        cast(p, '激将')
        for (const helper of orderedAfter(p).filter((t) => t.group === '蜀')) {
          const given = await respond(helper, 'sha', {
            label: '激将 · 替 ' + p.name + ' 对 ' + to.name + ' 出【杀】？', helping: true, willing: hostility(helper, p) < 0 && helper !== to,
          })
          if (!given) continue
          p.used.jijiang = false
          const play = make(p, [], given.name)
          Object.assign(play, { suit: given.suit, rank: given.rank, tone: given.tone })
          await use(p, play, [to])
          break
        }
        return true
      },
    },
    qimou: {
      name: '奇谋',
      ready: (p) => !p.limited.qimou,
      async run(p) {
        const count = await chooseOption(p, {
          label: '奇谋 · 限定技，失去几点体力？本回合距离减少、出杀次数增加同样点数', skip: '取消',
          options: Array.from({ length: Math.max(1, p.hp) }, (_, i) => [i + 1, String(i + 1) + ' 点']),
          ai: () => (p.hp > 2 && p.hand.filter(isSha).length > 1 ? 1 : 0),
        })
        if (!count) return false
        p.limited.qimou = true
        cast(p, '奇谋', '，失去 ' + count + ' 点体力')
        await loseHp(p, count)
        p.qimou = count
        return true
      },
    },
    dimeng: {
      name: '缔盟',
      ready: (p) => once('dimeng')(p) && swaps(p).length > 0,
      async run(p) {
        const names_ = swaps(p)
        const lead = [...new Set(names_.flat())]
        const best = names_.find(([a, b]) => {
          const [more, less] = a.hand.length > b.hand.length ? [a, b] : [b, a]
          return more.hand.length > less.hand.length && hostility(p, more) > 0 && hostility(p, less) < 0
        })
        const a = await choosePlayer(p, { label: '缔盟 · 选第一个人', options: lead, skip: '取消', ai: () => best?.[0] })
        const mates = a ? names_.filter((pair) => pair.includes(a)).map((pair) => pair.find((t) => t !== a)) : []
        const b = a && (await choosePlayer(p, { label: '缔盟 · 与谁交换手牌？', options: mates, skip: '取消', ai: () => best?.[1] }))
        if (!b) return false
        const cost = Math.abs(a.hand.length - b.hand.length)
        const cards = cost ? await chooseCards(p, { label: '缔盟 · 弃 ' + cost + ' 张牌', cards: ownOf(p), min: cost, skip: '取消', verb: '弃掉' }) : []
        if (cards.length < cost) return false
        p.used.dimeng = true
        if (cost) await shed(p, cards)
        ;[a.hand, b.hand] = [b.hand, a.hand]
        cast(p, '缔盟', '，' + a.name + ' 与 ' + b.name + ' 交换手牌')
        return true
      },
    },
    huangtian: {
      name: '黄天',
      owned: (p) => p.group === '群' && Boolean(lordWith(p, '黄天')),
      ready: (p) => once('huangtian')(p) && p.hand.some((c) => ['shan', 'shandian'].includes(c.name)),
      async run(p) {
        const lord = lordWith(p, '黄天')
        const pool = p.hand.filter((c) => ['shan', 'shandian'].includes(c.name))
        const [card] = await chooseCards(p, {
          label: '黄天 · 交给 ' + lord.name + ' 一张【闪】或【闪电】', cards: pool, skip: '取消', verb: '交出',
          ai: () => hostility(p, lord) < 0 && pool.length > 1 && pool.slice(0, 1),
        })
        if (!card) return false
        p.used.huangtian = true
        await shed(p, [card], lord)
        cast(lord, '黄天', '，' + p.name + ' 交出【' + names[card.name] + '】')
        return true
      },
    },
    zhiba: {
      name: '制霸',
      owned: (p) => p.group === '吴' && Boolean(lordWith(p, '制霸')),
      ready: (p) => once('zhiba')(p) && p.hand.length > 0 && lordWith(p, '制霸').hand.length > 0,
      async run(p) {
        const lord = lordWith(p, '制霸')
        if (!(await confirm(p, '制霸 · 与 ' + lord.name + ' 拼点？没赢则对方可获得两张拼点牌', false))) return false
        p.used.zhiba = true
        if (lord.limited.hunzi && !(await confirm(lord, '制霸 · 接受 ' + p.name + ' 的拼点？'))) return true
        cast(lord, '制霸')
        const { win, cards } = await contest(p, lord)
        if (!win && !lord.dead && (await confirm(lord, '制霸 · 获得两张拼点牌？')))
          for (const card of cards) {
            const at = room.discard.indexOf(card)
            if (at >= 0) lord.hand.push(...room.discard.splice(at, 1))
          }
        return true
      },
    },
  }
  function lordWith(player, name) {
    return others(player).find((p) => has(p, name))
  }
  function friend(player, options) {
    return options
      .filter((p) => p !== player && hostility(player, p) < 0)
      .sort((a, b) => a.hp - b.hp || hostility(player, a) - hostility(player, b))[0]
  }
  function grooms(player) {
    return others(player).filter((p) => p.sex === 'male' && p.isDamaged())
  }
  function rivals(player, first) {
    return others(player).filter((p) => p !== first && p.sex === 'male' && canTarget(first, make(first, [], 'juedou'), p))
  }
  function lovers(player) {
    return others(player).filter((p) => p.sex === 'male' && rivals(player, p).length)
  }
  function pairs(player) {
    const cards = player.hand
    return cards.filter((c) => cards.some((d) => d !== c && suitOf(player, d) === suitOf(player, c)))
  }
  function swaps(player) {
    const pool = others(player)
    const most = ownOf(player).length
    return pool.flatMap((a, i) =>
      pool.slice(i + 1).filter((b) => a.hand.length + b.hand.length && Math.abs(a.hand.length - b.hand.length) <= most).map((b) => [a, b]),
    )
  }
  function canSkill(player, key) {
    const skill = skills[key]
    return !player.dead && (skill.owned ? skill.owned(player) : has(player, skill.name)) && skill.ready(player)
  }
  async function recast(player, card) {
    await shed(player, [card])
    player.draw(1)
    note(player.name + ' 重铸【' + names[card.name] + '】，摸一张牌')
  }
  // ---- 敌友判断。只记录公开行为：对主公下手的偏反，对疑似反贼下手的偏忠。
  function aggress(player, target) {
    if (!room.identity || !target || target === player || player.identity === '主公') return
    const stance = room.stance
    const now = stance[player.playerid] || 0
    if (target.identity === '主公') stance[player.playerid] = now + 2
    else stance[player.playerid] = now - Math.sign(stance[target.playerid] || 0)
  }
  // 大于 0 表示想打，小于 0 表示想保。除自己以外，只用主公、已离场者和公开行为判断。
  function hostility(player, target) {
    if (player === target) return -3
    if (!room.identity) return 1
    const lord = target.identity === '主公'
    const stance = room.stance[target.playerid] || 0
    switch (player.identity) {
      case '忠臣':
        return lord ? -3 : 2 + Math.max(0, stance)
      case '主公':
        return stance > 0 ? 1 + stance : stance < 0 ? -1 : 0.5
      case '反贼': {
        if (lord) return 3
        const lastRebel = room.players.some((p) => p !== player && p.dead && p.identity === '反贼')
        if (lastRebel) return 2
        return stance < 0 ? 2 : stance > 0 ? -1 : 0.5
      }
      default:
        if (lord) return alive().length === 2 ? 3 : -1
        return 1
    }
  }
  function bestFoe(player, options) {
    return options
      .map((p) => ({ p, score: hostility(player, p) }))
      .filter((o) => o.score > 0)
      .map((o) => ({ p: o.p, score: o.score * 2 - o.p.hp / 2 + Math.random() }))
      .sort((x, y) => y.score - x.score)[0]?.p
  }
  function crowdScore(player) {
    return others(player).reduce((sum, p) => sum + Math.sign(hostility(player, p)), 0)
  }
  // ---- 模拟群友出牌。
  const botOrder = [
    'wuzhong', 'wugu', 'tao', 'zhuge', 'qinggang', 'qinglong', 'guanshi', 'zhangba', 'zhuque', 'fangtian', 'qilin',
    'hanbing', 'guding', 'cixiong', 'baiyin', 'bagua', 'renwang', 'tengjia', 'muniu', 'chitu', 'zixin', 'dawan', 'dilu',
    'jueying', 'zhuahuang', 'hualiu', 'shunshou', 'guohe', 'lebu', 'bingliang', 'jiedao', 'huogong', 'juedou', 'sha',
    'nanman', 'wanjian', 'tiesuo', 'shandian', 'taoyuan',
  ]
  // 依次尝试每种用法，找不到合适目标就换下一种。
  function botPlan(player) {
    const plays = [...ownOf(player), ...player.fields].flatMap((card) => uses(player, card))
    plays.sort((a, b) => Boolean(a.skill) - Boolean(b.skill) || worth(a.raws[0]) - worth(b.raws[0]))
    for (const key of botOrder) {
      const play = plays.find(
        (p) => (p.name === key || (key === 'sha' && isSha(p))) && (!p.skill || worth(p.raws[0]) < 7) && !(p.skill && equipment(player).includes(p.raws[0])),
      )
      if (!play) continue
      if (targeted.includes(key)) {
        let options = others(player).filter((p) => canTarget(player, play, p))
        if (key === 'shunshou' || key === 'guohe') options = options.filter(ownCount)
        if (key === 'juedou' && !answers(player, 'sha').some((o) => !play.raws.includes(o.card))) continue
        if (key === 'huogong' && player.hand.length < 3) continue
        if (key === 'tiesuo') options = options.filter((p) => !p.linked)
        const target = bestFoe(player, options)
        if (key === 'tiesuo' && (!target || options.length < 2)) {
          if (!play.skill || player.hand.length > player.hp) return { recast: play.raws[0] }
          continue
        }
        if (!target) continue
        if (isSha(play) && (target.armor?.name === 'tengjia' && play.name === 'sha' && !['zhuque', 'qinggang'].includes(player.weapon?.name))) continue
        if (isSha(play)) {
          const wine = plays.find((p) => p.name === 'jiu' && p.raws[0] !== play.raws[0])
          if (wine && !player.drunk && (target.hand.length < 2 || target.hp < 3)) return { play: wine }
        }
        return { play, target }
      }
      if (slots[key] && player[slots[key]] && !has(player, '枭姬')) continue
      if (['nanman', 'wanjian', 'shandian'].includes(key) && crowdScore(player) <= 0) continue
      if (key === 'taoyuan') {
        const hurtOnes = alive().filter((p) => p.isDamaged())
        const foes = hurtOnes.filter((p) => hostility(player, p) > 0).length
        if (foes >= hurtOnes.length - foes + 1) continue
      }
      return { play }
    }
    return null
  }
  async function botSkills(player, keys) {
    for (const key of keys) {
      if (room.ended || player.dead) return
      if (canSkill(player, key) && (await skills[key].run(player))) await pause(600)
    }
  }
  async function botPlay(player) {
    banter(player, 'turn', 0.3)
    await botSkills(player, ['huangtian', 'kurou', 'tianyi', 'qimou', 'quhu', 'zhijian', 'luanji'])
    for (let i = 0; i < 8 && !room.ended && !player.dead; i++) {
      const plan = botPlan(player)
      if (!plan) break
      if (plan.recast) await recast(player, plan.recast)
      else {
        const targets = await aimMore(player, plan.play, plan.target)
        if (!targets) break
        await use(player, plan.play, targets)
      }
      await pause(600)
    }
    await botSkills(player, [
      'zhangba', 'jijiang', 'jieyin', 'fanjian', 'lijian', 'qiangxi', 'tiaoxin', 'qingnang', 'rende', 'dimeng', 'luanwu', 'zhiheng',
    ])
  }
  // ---- 回合流程：准备、判定、摸牌、出牌、弃牌、结束。
  async function start() {
    for (const p of room.players)
      if (has(p, '化身') && !p.masks.length) {
        addMasks(p, 2)
        await morph(p, 'in')
      }
    while (!room.ended && !destroyed) {
      const extra = room.queue.shift()
      const player = extra || room.players[room.next]
      if (!extra) {
        room.next = (room.next + 1) % room.players.length
        if (player === room.first) room.round++
      }
      if (player.dead) continue
      const state = await begin(player)
      if (state === 'play') {
        if (player === hero()) {
          room.playPhase = true
          return
        }
        await botPlay(player)
      }
      if (state !== 'over') await finish(player)
    }
  }
  const stopped = (player) => room.ended || player.dead
  async function begin(player) {
    room.turn = player.playerid
    room.table = []
    Object.assign(player, {
      attacks: 0, used: {}, drunk: false, luoyi: false, shuangxiong: '', tianyi: '', qimou: 0, slashed: false, rest: null,
    })
    announce(player)
    if (player === hero()) {
      note('第 ' + room.round + ' 轮 · 轮到你了')
      banner()
    } else await pause(400)
    if (player.facedown) {
      note(player.name + ' 翻回正面，跳过这个回合')
      await flip(player)
      return 'over'
    }
    await morph(player, 'in')
    await awaken(player)
    if (stopped(player)) return 'over'
    if (has(player, '洛神')) {
      cast(player, '洛神')
      while (!stopped(player) && color(await judge(player, '洛神', (c) => color(c) === 'black', (c) => color(c) === 'black')) === 'black');
    }
    if (has(player, '观星')) await guanxing(player)
    if (has(player, '英魂') && player.isDamaged()) await yinghun(player)
    // 神速和巧变可以跳过阶段。
    let skip = { play: false, draw: false }
    let rush = false
    if (has(player, '神速'))
      rush = await dash(player, '神速 · 跳过判定和摸牌，视为对谁出一张【杀】？', () => player.judge.length > 0)
    if (stopped(player)) return 'over'
    if (rush) skip.draw = true
    else if (!(player.judge.length && (await dodgePhase(player, '判定')))) skip = await judgment(player)
    if (stopped(player)) return 'over'
    if (skip.draw) {
      note(player.name + ' 跳过摸牌')
      for (const p of others(player))
        if (has(p, '截辎')) {
          p.draw(1)
          cast(p, '截辎', '，摸一张牌')
        }
    } else await drawPhase(player)
    if (stopped(player)) return 'over'
    if (skip.play) {
      note(player.name + ' 跳过出牌')
      return 'rest'
    }
    if (has(player, '神速')) {
      const gear = ownOf(player).filter((c) => slots[c.name])
      const [paid] = gear.length
        ? await chooseCards(player, { label: '神速 · 弃一张装备牌并跳过出牌，视为出一张【杀】？', cards: gear, skip: '正常出牌', ai: () => [] })
        : []
      if (paid) {
        await shed(player, [paid])
        await dash(player, '神速 · 视为对谁出一张【杀】？', () => true, null)
        return stopped(player) ? 'over' : 'rest'
      }
    }
    if (has(player, '放权') && player === hero() && (await confirm(player, '放权 · 跳过出牌，回合结束时弃一张手牌让别人多一个回合？'))) {
      player.rest = true
      cast(player, '放权')
      return 'rest'
    }
    if (await dodgePhase(player, '出牌')) return stopped(player) ? 'over' : 'rest'
    return 'play'
  }
  async function finish(player) {
    if (!stopped(player)) await discardPhase(player)
    if (!stopped(player)) await endPhase(player)
    if (!stopped(player)) await morph(player, 'out')
    player.drunk = false
    player.tianyi = player.shuangxiong = ''
    player.qimou = 0
  }
  async function dash(player, label, ai, skip = '不发动') {
    const sha = make(player, [], 'sha')
    const pool = others(player).filter((p) => canTarget(player, sha, p, true))
    const to = await choosePlayer(player, { label, options: pool, skip, ai: () => ai() && bestFoe(player, pool) })
    if (!to) return false
    cast(player, '神速', '，视为对 ' + to.name + ' 使用【杀】')
    await use(player, sha, [to], true)
    return true
  }
  // 场上一张牌能移到谁面前。
  function berths(from, card) {
    const slot = from.judge.includes(card) ? '' : slots[card.name]
    return others(from).filter((p) => (slot ? !p[slot] : !p.judge.some((c) => kindOf(c) === kindOf(card)) && !immune(p, { ...make(from, [card], kindOf(card)), tone: color(card) })))
  }
  function movable() {
    return alive().filter((p) => [...equipment(p), ...p.judge].some((card) => berths(p, card).length))
  }
  // 移动场上的一张牌。
  async function relocate(player, title) {
    const kind = (p) => p === player || hostility(player, p) < 0
    const from = await choosePlayer(player, {
      label: title + ' · 移动谁面前的牌？', options: movable(), skip: '不移动',
      ai: () => movable().find((p) => kind(p) && p.judge.some((c) => berths(p, c).length)) || bestFoe(player, movable().filter((p) => equipment(p).some((c) => berths(p, c).length))),
    })
    if (!from) return
    const groups = [['装备区', equipment(from)], ['判定区', from.judge]].map(([zone, cards]) => [zone, cards.filter((c) => berths(from, c).length)])
    const card = (player === hero() ? (await pickCard(title + ' · 移动 ' + from.name + ' 的牌', groups, '移动')) : (kind(from) ? from.judge.find((c) => berths(from, c).length) : null) || groups[0][1][0] || groups[1][1][0])
    if (!card) return
    const name = kindOf(card)
    const slot = from.judge.includes(card) ? '' : slots[card.name]
    const free = berths(from, card)
    const to = await choosePlayer(player, {
      label: title + ' · 移给谁？', options: free, skip: '取消',
      ai: () => (slot ? free.find(kind) || free[0] : bestFoe(player, free) || free[0]),
    })
    if (!to) return
    if (slot === 'treasure') to.cargo.push(...from.cargo.splice(0))
    await shed(from, [card], null)
    if (slot) to[slot] = card
    else {
      if (name !== card.name) card.viewedAs = name
      to.judge.push(card)
    }
    note(player.name + ' 把【' + names[name] + '】从 ' + from.name + ' 移给 ' + to.name)
  }
  // 武将牌翻面。曹仁翻回正面时可以解围。
  async function flip(player) {
    player.facedown = !player.facedown
    if (player.facedown || player.dead || room.ended || !has(player, '解围') || !movable().length) return
    const own = ownOf(player)
    const gain = movable().some((p) => ((p === player || hostility(player, p) < 0) ? p.judge.length : equipment(p).length))
    const [paid] = await chooseCards(player, {
      label: '解围 · 弃一张牌，移动场上一张牌？', cards: own,
      ai: () => (gain && cheapest(own).filter((c) => worth(c) < 6)) || [],
    })
    if (!paid) return
    await shed(player, [paid])
    cast(player, '解围', '，弃一张牌，移动场上一张牌')
    await relocate(player, '解围')
  }
  // 巧变：弃一张手牌跳过一个阶段。
  async function dodgePhase(player, phase) {
    if (!has(player, '巧变') || !player.hand.length) return false
    const gain = {
      判定: '',
      摸牌: '，改为获得至多两人的各一张手牌',
      出牌: '，改为移动场上一张牌',
      弃牌: '',
    }[phase]
    if (phase === '出牌' && !movable().length) return false
    const [paid] = await chooseCards(player, {
      label: '巧变 · 弃一张手牌，跳过' + phase + '阶段' + gain + '？',
      cards: player.hand,
      ai: () => (phase === '判定' || (phase === '弃牌' && player.hand.length - player.hp > 1)) && cheapest(player.hand),
    })
    if (!paid) return false
    await shed(player, [paid])
    cast(player, '巧变', '，跳过' + phase + '阶段')
    if (phase === '摸牌') await raid(player, '巧变')
    if (phase === '出牌') {
      await relocate(player, '巧变')
    }
    return true
  }
  async function awaken(player) {
    const wake = async (name, ok, gains, effect) => {
      if (!has(player, name) || player.limited[name] || !ok) return
      player.limited[name] = true
      cast(player, name, '，觉醒获得「' + gains.join('」「') + '」')
      await effect()
      if (!player.dead) for (const gain of gains) grant(player, gain)
    }
    await wake('志继', !player.hand.length, ['观星'], async () => {
      if (player.isDamaged() && (await chooseOption(player, {
        label: '志继 · 选择一项', options: [[true, '回复 1 点体力'], [false, '摸两张牌']], skip: null, ai: () => player.hp < 2,
      }))) recover(player)
      else player.draw(2)
      await loseMaxHp(player)
    })
    await wake('魂姿', player.hp === 1, ['英姿', '英魂'], async () => {
      player.limited.hunzi = true
      await loseMaxHp(player)
    })
    await wake('凿险', player.fields.length >= 3, ['急袭'], () => loseMaxHp(player))
    await wake('若愚', alive().every((p) => p.hp >= player.hp), ['激将'], async () => {
      player.maxHp++
      recover(player)
    })
  }
  async function guanxing(player) {
    const count = Math.min(5, alive().length)
    const shown = Array.from({ length: count }, pull).filter(Boolean)
    cast(player, '观星', '，看牌堆顶 ' + shown.length + ' 张')
    const top = await chooseCards(player, {
      label: '观星 · 依次点选放回牌堆顶的牌，先点的先摸到。没点的放到牌堆底',
      cards: shown, min: 0, max: shown.length, skip: '全部放底', verb: '放回顶部',
      ai: () => cheapest(shown, shown.length).reverse(),
    })
    room.pile.push(...top.slice().reverse())
    room.pile.unshift(...shown.filter((c) => !top.includes(c)))
  }
  async function yinghun(player) {
    const count = player.maxHp - player.hp
    const to = await choosePlayer(player, {
      label: '英魂 · 选一名其他角色', options: others(player),
      ai: () => friend(player, others(player)) || (count > 1 && bestFoe(player, others(player))),
    })
    if (!to) return
    const more = '摸 ' + count + ' 张，弃 1 张'
    const less = '摸 1 张，弃 ' + count + ' 张'
    const gain = count === 1 || (await chooseOption(player, {
      label: '英魂 · 让 ' + to.name, options: [[true, more], [false, less]], skip: null, ai: () => hostility(player, to) < 0,
    }))
    cast(player, '英魂', '，' + to.name + (gain ? more : less))
    to.draw(gain ? count : 1)
    const pool = ownOf(to)
    const min = Math.min(pool.length, gain ? 1 : count)
    await shed(to, await chooseCards(to, { label: '英魂 · 弃 ' + min + ' 张牌', cards: pool, min, skip: null, verb: '弃掉' }))
  }
  // 获得至多两名其他角色的各一张手牌。
  async function raid(player, title) {
    const taken = []
    while (taken.length < 2) {
      const pool = others(player).filter((p) => p.hand.length && !taken.includes(p))
      const to = await choosePlayer(player, { label: title + ' · 拿谁的一张手牌？', options: pool, skip: taken.length ? '就这样' : '不拿' })
      if (!to) break
      taken.push(to)
      const card = sample(to.hand)
      aggress(player, to)
      fly(player === hero() || to === hero() ? card : null, seatBox(to), seatBox(player))
      await shed(to, [card], player)
      note(player.name + ' 拿走 ' + to.name + ' 一张手牌')
      await spur(to)
    }
    return taken.length
  }
  async function drawPhase(player) {
    if (await dodgePhase(player, '摸牌')) return
    const ripe = others(player).filter((p) => p.hand.length && hostility(player, p) > 0).length
    if (has(player, '突袭') && others(player).some((p) => p.hand.length) &&
      (await confirm(player, '突袭 · 不摸牌，改为拿至多两人的各一张手牌？', ripe > 1))) {
      cast(player, '突袭')
      await raid(player, '突袭')
      return
    }
    if (has(player, '双雄') && (await confirm(player, '双雄 · 不摸牌，改为判定并获得判定牌，本回合异色手牌可当【决斗】？', player.hand.length > 2))) {
      cast(player, '双雄')
      const result = await judge(player, '双雄', () => true, () => true)
      player.shuangxiong = color(result)
      note(player.name + ' 本回合可将' + (color(result) === 'red' ? '黑色' : '红色') + '手牌当【决斗】使用')
      return
    }
    const lost = player.maxHp - player.hp
    if (has(player, '再起') && lost > 0 &&
      (await confirm(player, '再起 · 不摸牌，改为亮出 ' + (lost + 1) + ' 张，红桃各回复 1 点，其余归你？', lost > 1))) {
      const shown = Array.from({ length: lost + 1 }, pull).filter(Boolean)
      const red = shown.filter((c) => suitOf(player, c) === 'heart')
      cast(player, '再起', '，亮出 ' + shown.map((c) => face(c) + names[c.name]).join('、'))
      if (red.length) recover(player, red.length)
      room.discard.push(...red)
      player.hand.push(...shown.filter((c) => !red.includes(c)))
      return
    }
    let count = 2
    if (has(player, '英姿')) {
      count++
      flash(player, '英姿')
    }
    if (has(player, '裸衣') && (await confirm(player, '裸衣 · 少摸一张，本回合【杀】和【决斗】伤害 +1？', answers(player, 'sha').length > 0))) {
      count--
      player.luoyi = true
      cast(player, '裸衣')
    }
    const generous = has(player, '好施') && (await confirm(player, '好施 · 多摸两张？手牌超过五张要分一半给手牌最少的人', player.hand.length < 4 || Boolean(friend(player, others(player)))))
    if (generous) {
      count += 2
      cast(player, '好施')
    }
    player.draw(count)
    note(player.name + ' 摸了 ' + count + ' 张牌')
    if (generous && player.hand.length > 5) {
      const fewest = Math.min(...others(player).map((p) => p.hand.length))
      const pool = others(player).filter((p) => p.hand.length === fewest)
      const half = Math.floor(player.hand.length / 2)
      const to = await choosePlayer(player, { label: '好施 · 把一半手牌交给谁？', options: pool, skip: null, ai: () => friend(player, pool) || pool[0] })
      const gift = await chooseCards(player, { label: '好施 · 选 ' + half + ' 张交给 ' + to.name, cards: player.hand, min: half, skip: null, verb: '交出' })
      await shed(player, gift, to)
      note(player.name + ' 把 ' + half + ' 张牌交给 ' + to.name)
    }
  }
  function handLimit(player) {
    const kin = has(player, '血裔') ? others(player).filter((p) => p.group === '群').length : 0
    if (has(player, '不屈') && player.wounds.length) return player.wounds.length + 2 * kin
    return Math.max(0, player.hp) + 2 * kin
  }
  async function discardPhase(player) {
    if (has(player, '克己') && !player.slashed && player.hand.length > handLimit(player))
      return cast(player, '克己', '，跳过弃牌')
    if (has(player, '神速') && (await dash(player, '神速 · 跳过弃牌并翻面，视为对谁出一张【杀】？', () => player.hand.length > player.hp + 2))) {
      await flip(player)
      return
    }
    const count = player.hand.length - handLimit(player)
    if (count <= 0 || (await dodgePhase(player, '弃牌'))) return
    const cards = await chooseCards(player, {
      label: '手牌超过上限，弃掉 ' + count + ' 张', cards: player.hand, min: count, skip: null, verb: '弃掉',
    })
    room.dumped = []
    await shed(player, cards)
    const dumped = room.dumped
    room.dumped = null
    note(player.name + ' 弃置 ' + cards.length + ' 张牌')
    const keeper = others(player).find((p) => has(p, '固政'))
    if (!keeper || room.ended) return
    const left = dumped.filter((c) => room.discard.includes(c))
    const [back] = await chooseCards(keeper, {
      label: '固政 · 选一张还给 ' + player.name + '，其余归你', cards: left, verb: '归还',
      ai: () => (hostility(keeper, player) < 0 ? cheapest(left, left.length).slice(-1) : left.length > 1 && cheapest(left)),
    })
    if (!back) return
    for (const card of left) {
      room.discard.splice(room.discard.indexOf(card), 1)
      ;(card === back ? player : keeper).hand.push(card)
    }
    cast(keeper, '固政', '，还给 ' + player.name + ' 一张，获得 ' + (left.length - 1) + ' 张')
  }
  async function endPhase(player) {
    if (has(player, '闭月')) {
      player.draw(1)
      cast(player, '闭月', '，摸一张牌')
    }
    if (has(player, '据守') && (await confirm(player, '据守 · 摸四张牌并翻面，再弃一张手牌？下个回合会被跳过', player.facedown || player.hand.length < 3 || player.hp < 2))) {
      player.draw(4)
      cast(player, '据守', '，摸四张牌并翻面')
      await flip(player)
      const [card] = await chooseCards(player, {
        label: '据守 · 弃一张手牌，选装备牌就改为装上', cards: player.hand, skip: null,
        ai: () => [player.hand.find((c) => slots[c.name] && !player[slots[c.name]]) || cheapest(player.hand)[0]],
      })
      if (card && slots[card.name]) await use(player, make(player, [card]))
      else if (card) await shed(player, [card])
    }
    if (has(player, '崩坏') && alive().some((p) => p.hp < player.hp)) {
      const hp = await chooseOption(player, {
        label: '崩坏 · 选择一项', options: [[true, '失去 1 点体力'], [false, '减 1 点体力上限']], skip: null, ai: () => !player.isDamaged(),
      })
      cast(player, '崩坏')
      if (hp) await loseHp(player)
      else await loseMaxHp(player)
    }
    if (player.rest && !stopped(player) && player.hand.length) {
      const to = await choosePlayer(player, { label: '放权 · 弃一张手牌，让谁多一个回合？', options: others(player) })
      const [paid] = to ? await chooseCards(player, { label: '放权 · 弃一张手牌', cards: player.hand, skip: '取消', verb: '弃掉' }) : []
      if (paid) {
        await shed(player, [paid])
        cast(player, '放权', '，' + to.name + ' 获得一个额外回合')
        room.queue.push(to)
      }
    }
  }
  function pickCard(prompt, groups, verb, skip = null) {
    return new Promise((resolve) => {
      render()
      const dialog = el('choice')
      const pool = el('pool')
      const confirm = el('confirm')
      const done = (card) => {
        confirm.disabled = true
        showChoice = false
        dialog.close()
        resolve(card)
      }
      el('prompt').textContent = prompt
      pool.replaceChildren()
      confirm.disabled = true
      confirm.textContent = groups.some(([, cards]) => cards[0]?.info) ? '请选择一个技能' : '请选择一张牌'
      el('choiceSkip').hidden = !skip
      el('choiceSkip').textContent = skip || ''
      el('choiceSkip').onclick = () => done(null)
      dialog.oncancel = (e) => e.preventDefault()
      // 浏览器会在连按 Esc 或返回手势时越过 cancel 直接关窗，未选牌就重新打开。
      dialog.onclose = () => {
        if (showChoice && !panel.hidden && !dialog.open) dialog.showModal()
      }
      for (const [zone, cards, hidden] of groups) {
        if (!cards.length) continue
        pool.append(node('h4', zone + (cards[0].info ? ' 张' : ' · ' + cards.length + ' 张')))
        cards.forEach((card, i) => {
          const label = hidden ? '手牌 ' + (i + 1) : card.info ? card.role + ' · ' + card.name : names[kindOf(card)]
          const option = button('', () => {
            pool.querySelector('.picked')?.classList.remove('picked')
            option.classList.add('picked')
            confirm.disabled = false
            confirm.textContent = verb + '「' + label + '」'
            confirm.onclick = () => done(card)
          })
          if (hidden) {
            option.className = 'back'
            option.textContent = label
          } else if (card.info) {
            option.className = 'morph'
            option.append(facePic(card.role), node('b', card.name), node('small', card.info))
          } else option.append(cardFace(card))
          pool.append(option)
        })
      }
      showChoice = true
      if (!panel.hidden) dialog.showModal()
    })
  }
  function openRoom(identity = false, role = '随机', picked = []) {
    if (room?.busy) return
    const demo = !rooms.length && !identity
    const pool = shuffle(playable.map((info) => info.name).filter((name) => !picked.includes(name)))
    const generals = demo
      ? ['孙尚香', '赵云', '周瑜']
      : seats.map((_, i) => (heroByName(picked[i]) ? picked[i] : pool.pop()))
    room = {
      name:
        (identity ? '五人身份' : group) + ' · ' + (rooms.length + 1) + ' 桌',
      identity,
      players: seats
        .slice(0, identity ? 5 : 3)
        .map((name, i) => createPlayer([name, generals[i]], i)),
      pile: shuffle(deck.map(([suit, rank, name], i) => ({ suit, rank, name, no: i + 1 }))),
      discard: [],
      messages: [],
      round: 0,
      turn: 0,
      next: 0,
      queue: [],
      playPhase: false,
      ended: false,
      busy: false,
      pending: null,
      draft: '',
      selected: null,
      target: null,
      picking: false,
      action: null,
      table: [],
      shown: {},
      stance: {},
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
      room.turn = room.next = lord.playerid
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
    }
    note(
      (identity ? '四' : '两') +
        '位模拟群友已入座 · ' +
        (demo ? '预设起手牌' : '随机发牌'),
    )
    if (demo) {
      say({
        from: room.players[1],
        text: '试试对我出过河拆桥，装备、判定牌和手牌都能选。',
      })
      note('这桌是预设牌局，从菜单开新桌可以自选武将')
    }
    room.first = room.players[room.next]
    run(start)
  }

  function setupRoom(identity) {
    if (room?.busy) return
    el('menu').close()
    const people = seats.slice(0, identity ? 5 : 3)
    const picked = people.map(() => '随机')
    let role = '随机'
    let seat = 0
    let pack = '标准'
    const pill = (label, on, action) => {
      const item = button(label, action)
      item.setAttribute('aria-pressed', on)
      return item
    }
    const draw = () => {
      el('rolesList').replaceChildren(
        ...['随机', '主公', '忠臣', '反贼', '内奸'].map((name) => pill(name, role === name, () => { role = name; draw() })),
      )
      el('seatPick').replaceChildren(
        ...people.map((name, i) => {
          const item = pill(i ? name : '你', seat === i, () => { seat = i; draw() })
          item.append(node('small', picked[i]))
          return item
        }),
      )
      el('heroPacks').replaceChildren(...packs.map((name) => pill(name, pack === name, () => { pack = name; draw() })))
      const pool = atlas.filter((info) => info.pack === pack)
      const choose = (name) => { picked[seat] = name; draw() }
      const current = heroByName(picked[seat])
      el('heroArt').replaceChildren(...(current ? [artButton(current.name, draw)] : []))
      el('heroDetail').textContent = current
        ? current.name + ' · ' + current.hp + ' 体力\n' + current.skills.map((skill) => skill.name + '：' + skill.info).join('\n')
        : '从 ' + playable.length + ' 名武将里随机抽一名'
      el('generals').replaceChildren(
        pill('随机', !current, () => choose('随机')),
        ...pool.map((info) => {
          const item = pill(info.name, picked[seat] === info.name, () => choose(info.name))
          item.prepend(facePic(info.name), node('b', info.group, 'duel-group ' + info.group))
          item.append(node('small', playable.includes(info) ? info.skills.map((skill) => skill.name).join(' ') : '技能未开放'))
          item.disabled = !playable.includes(info) || (picked.includes(info.name) && picked[seat] !== info.name)
          return item
        }),
      )
    }
    el('setupTitle').textContent = identity ? '五人身份场' : '三人练习'
    el('identityPick').hidden = !identity
    draw()
    el('start').onclick = () => {
      el('roles').close()
      openRoom(identity, role, picked)
    }
    el('roles').showModal()
  }
  function showSeat(p) {
    const lines = p.skills.map(
      (skill) => skill.name + (lordSkills.has(skill.name) && p.identity !== '主公' ? '（非主公，不生效）' : '') + '：' + skill.info,
    )
    if (!lines.length) lines.push('没有技能')
    for (const card of equipment(p))
      lines.push('装备【' + face(card) + ' ' + names[card.name] + '】' + help[card.name])
    for (const card of p.judge) lines.push('判定区【' + names[kindOf(card)] + '】' + help[kindOf(card)])
    for (const [text] of states(p)) lines.push('状态：' + text)
    el('seatTitle').textContent = p.name + ' · ' + p.role
    artBoard(el('seatArt'), p.role)
    el('seatInfo').replaceChildren(
      node('p', p.group + ' · 体力 ' + Math.max(0, p.hp) + '/' + p.maxHp + ' · 手牌 ' + p.hand.length + ' 张' +
        (p === hero() || p.dead ? '' : ' · 你到对方的距离 ' + distanceTo(hero(), p))),
      ...lines.map((line) => node('p', line)),
    )
    el('seat').showModal()
  }
  // 座位上要让人一眼看到的状态：全称和缩写。
  function states(p) {
    return [
      p.linked && ['铁索横置，受到属性伤害会传导', '连'],
      p.facedown && ['武将牌翻面，下个回合跳过', '翻面'],
      p.drunk && ['喝了酒，下一张杀伤害 +1', '酒'],
      p.luoyi && ['裸衣，杀和决斗伤害 +1', '裸衣'],
      p.tianyi === 'win' && ['天义拼点赢', '天义'],
      p.cargo.length && ['木牛流马下有 ' + p.cargo.length + ' 张牌', '牛' + p.cargo.length],
      p.fields.length && ['有 ' + p.fields.length + ' 张田', '田' + p.fields.length],
      p.morph && ['化身为 ' + p.morph.role + '，共 ' + p.masks.length + ' 张化身牌' + (p === hero() ? '：' + p.masks.join('、') : ''), '化' + p.masks.length],
      p.wounds.length && ['不屈的创：' + p.wounds.map(face).join(' '), '创' + p.wounds.length],
    ].filter(Boolean)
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
      if (room.playPhase && hero().dead && !room.ended) {
        room.playPhase = false
        await start()
      }
    } finally {
      room.busy = false
      render()
    }
  }
  function node(tag, text = '', className = '') {
    // 用 h() 建节点，聊天弹成小窗时才会落在同一个窗口里。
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
    if (!card.suit) return ''
    return (
      suits[card.suit] +
      ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[card.rank] || card.rank)
    )
  }
  const illustrated = { sha: 'sha', huosha: 'sha', leisha: 'sha', shan: 'shan', tao: 'ju' }
  // 座位上的装备直接写字；牌面右上角标数字：武器写攻击范围，坐骑写加减。
  const brief = {
    zhuge: '连弩', qinggang: '青釭', cixiong: '雌雄', hanbing: '寒冰', guding: '古锭', qinglong: '青龙', zhangba: '蛇矛', guanshi: '贯石',
    zhuque: '羽扇', fangtian: '方天', qilin: '麒麟', bagua: '八卦', renwang: '仁王', tengjia: '藤甲', baiyin: '白银', muniu: '木牛',
  }
  const marks = { muniu: '宝', lebu: '乐', bingliang: '兵', shandian: '电' }
  for (const [name, slot] of Object.entries(slots))
    marks[name] ||= { weapon: String(weaponRange[name]), armor: '防', defense: '+1', offense: '-1' }[slot]
  function icon(name) {
    const img = node('img')
    img.draggable = false
    img.alt = ''
    img.src = illustrated[name]
      ? '/chat-duel/art/' + illustrated[name] + '.png'
      : '/chat-duel/icons/' + name + '.svg'
    img.onerror = () => img.replaceWith(node('i', names[name][0], 'duel-fallback'))
    return img
  }
  function stamp(card) {
    const shown = kindOf(card)
    const item = node('span', '', illustrated[shown] ? 'stamp illustrated' : 'stamp')
    item.append(node('small', face(card), card.suit ? color(card) : ''), icon(shown), node('b', names[shown]))
    return item
  }
  function cardFace(card) {
    const shown = kindOf(card)
    const item = node('span', '', 'duel-card ' + (shown in slots ? 'gear ' : isTrick({ name: shown }) ? 'trick ' : 'basic ') + shown)
    const corner = node('span', '', 'corner')
    const name = node('b', names[shown])
    name.style.setProperty('--n', [0, 34, 28, 23, 18][names[shown].length] || 14.5)
    corner.append(node('small', face(card), card.suit ? color(card) : ''), name)
    item.append(corner, cardArt(card, shown))
    if (shown in slots) item.append(node('i', marks[shown], 'rank ' + slots[shown]))
    return item
  }
  // 每张实体牌按编号取自己的图。没有图，或被当成别的牌用时，用牌名的图标顶上。
  function cardArt(card, shown) {
    const plain = () => {
      const img = icon(shown)
      img.classList.add(illustrated[shown] ? 'sketch' : 'glyph')
      return img
    }
    const file = shown === card.name && cards[card.no]
    if (!file) return plain()
    const img = node('img', '', 'own')
    img.draggable = false
    img.alt = ''
    img.src = '/chat-duel/cards/' + file + '.webp'
    img.onerror = () => img.replaceWith(plain())
    return img
  }
  function hearts(p, hp = p.hp) {
    const now = Math.max(0, hp)
    return p.maxHp > 6 ? '♥ ' + now + '/' + p.maxHp : '♥'.repeat(now) + '♡'.repeat(Math.max(0, p.maxHp - now))
  }
  function messageView(msg) {
    // 摸牌、扣血这类座位上已经看得到的事，收起时不重复显示。
    if (!msg.from)
      return node(
        'div',
        msg.text,
        /摸了|弃置|受到|回复|失去|将【|已入座|^第/.test(msg.text) ? 'duel-note minor' : 'duel-note',
      )
    const player = msg.from
    const mine = player === hero()
    const face = facePic(player.role)
    face.title = player.role
    const name = button(player.name, () => mention(player))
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
          node('span', '♥ ' + Math.max(0, msg.hp ?? player.hp) + '/' + player.maxHp, 'duel-tag'),
        ),
        body,
      ),
    )
  }
  // 牌现在为什么不能用。能用时返回空字符串。
  function blocked(card) {
    const { pending } = room
    if (room.ended) return '本桌已结束'
    if (pending) {
      if (pending.kind !== 'cards') return '先回答上面的问题'
      if (pending.choices.includes(card)) return ''
      return pending.respond ? '现在只能打出【' + names[pending.respond] + '】' : '这张牌现在不能选'
    }
    if (room.busy || !room.playPhase) return '还没轮到你'
    if (uses(hero(), card).length || canRecast(card)) return ''
    if (isSha(card)) {
      if (hero().tianyi === 'lose') return '「天义」没赢，本回合不能出【杀】'
      return hero().attacks >= shaLimit(hero()) ? '这回合已经出过【杀】了' : '没有够得着的对手'
    }
    switch (card.name) {
      case 'shan':
        return '【闪】要等别人对你出【杀】时才能打出'
      case 'wuxie':
        return '【无懈可击】要等锦囊生效前才能打出'
      case 'tao':
        return '体力已满，【桃】先留着'
      case 'jiu':
        return '每回合只能喝一次【酒】'
      case 'shandian':
        return '你的判定区已经有【闪电】了'
      default:
        return '【' + names[card.name] + '】现在没有可用的目标'
    }
  }
  function canRecast(card) {
    return handOf(hero()).includes(card) && forms(hero(), card).some((form) => form.name === 'tiesuo')
  }
  let notice = ''
  let noticeTimer
  function warn(text, card) {
    notice = text
    clearTimeout(noticeTimer)
    noticeTimer = setTimeout(() => {
      notice = ''
      if (!destroyed && !panel.hidden) controls()
    }, 2400)
    controls()
    animate(
      card ? cardEls.get(card) : el('hint'),
      [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      320,
      { easing: 'linear' },
    )
  }
  function pick(card, name) {
    resetChoice()
    notice = ''
    const plays = uses(hero(), card)
    room.inspect = card
    room.selected = plays.find((play) => play.name === name) || plays[0] || null
  }
  function select(card) {
    const reason = blocked(card)
    if (reason) {
      if (!room.pending && !room.busy) resetChoice()
      render()
      return warn(reason, card)
    }
    const { pending } = room
    if (pending) {
      if (pending.max === 1 && pending.min === 1) return answer([card])
      toggle(card)
    } else if (room.inspect === card) resetChoice()
    else pick(card)
    render()
  }
  // 多选时点一下选中，再点一下取消。
  function toggle(card, on = !room.pending.picked.includes(card)) {
    const { pending } = room
    const rest = pending.picked.filter((c) => c !== card)
    if (on && rest.length >= pending.max) return warn('最多选 ' + pending.max + ' 张', card)
    pending.picked = on ? [...rest, card] : rest
  }
  function canAim(p) {
    const { selected, pending } = room
    if (pending) return pending.kind === 'players' && pending.choices.includes(p)
    return targeted.includes(selected?.name) && canTarget(hero(), selected, p)
  }
  function isAiming() {
    return room.pending ? room.pending.kind === 'players' : !room.busy && targeted.includes(room.selected?.name)
  }
  function aims() {
    return room.players.filter(canAim)
  }
  function choose(p) {
    if (!canAim(p)) return
    if (room.pending) answer(p)
    else play(p)
  }
  function play(target = null) {
    const { selected } = room
    if (!selected || !legal(hero(), selected)) return
    if (targeted.includes(selected.name) && !(target && canTarget(hero(), selected, target))) return
    run(async () => {
      const targets = await aimMore(hero(), selected, target)
      if (targets) await use(hero(), selected, targets)
    })
  }
  function mention(p) {
    room.draft += '@' + p.name + ' '
    room.picking = false
    toggleLog(true)
    render()
    el('draft').focus({ preventScroll: true })
  }
  // ---- 武将原画。清单里每张图是 [画的是谁, 文件名, 脸的横向位置, 纵向位置, 脸占图宽的比例]。
  // 图都是 2:3 竖版，按脸的位置裁；没有原画的武将用势力色和名字顶上。
  const worn = (() => {
    try {
      return JSON.parse(localStorage.getItem('duel-skin')) || {}
    } catch {
      return {}
    }
  })()
  const loaded = new Set()
  function skinOf(role) {
    const list = skins[role]
    // 选过的那张被撤下时，先找同一个人的，再退回第一张。
    const [by, file] = [].concat(worn[role] || [])
    return list?.find((skin) => skin[1] === file) || list?.find((skin) => skin[0] === by) || list?.[0]
  }
  const artUrl = (skin, face = '') => '/chat-duel/heroes/' + skin[1] + face + '.webp'
  function preload(role) {
    const skin = skinOf(role)
    if (!skin || loaded.has(skin[1])) return
    const img = new Image()
    img.onload = () => loaded.add(skin[1])
    img.src = artUrl(skin)
  }
  function blank(role, className) {
    const item = node('span', '', className + ' plain ' + (heroByName(role)?.group || '群'))
    item.append(node('i', [...role][0]))
    return item
  }
  function facePic(role) {
    const skin = skinOf(role)
    if (!skin) return blank(role, 'duel-face')
    const item = node('span', '', 'duel-face')
    item.style.backgroundImage = `url("${artUrl(skin, '-face')}")`
    return item
  }
  // shape 是框的高除以宽，zoom 越大露出的身体越多，high 是脸在框里的高度。
  function crop(role, shape, zoom, high = 0.4) {
    const skin = skinOf(role)
    if (!skin) return blank(role, 'duel-art')
    const [, , x = 0.5, y = 0.28, size = 0.42] = skin
    const wide = Math.min(1, size * zoom, 1.5 / shape)
    const tall = (wide * shape) / 1.5
    const place = (at, part, anchor) => (part > 0.999 ? 50 : Math.max(0, Math.min(1, (at - part * anchor) / (1 - part))) * 100)
    const item = node('span', '', 'duel-art')
    item.style.backgroundImage = `url("${artUrl(skin)}")`
    item.style.backgroundSize = 100 / wide + '% auto'
    item.style.backgroundPosition = place(x, wide, 0.5) + '% ' + place(y, tall, high) + '%'
    return item
  }
  // 座位每次刷新都会重建内容，图只在换人或换卡面时才重做，免得闪。
  const seatArts = new WeakMap()
  function seatArt(p, mine) {
    const short = panel.classList.contains('short')
    const key = p.role + (skinOf(p.role)?.[1] || '') + short
    let kept = seatArts.get(p)
    if (kept?.key !== key) {
      kept = { key, item: mine ? facePic(p.role) : short ? crop(p.role, 1, 2, 0.3) : crop(p.role, 4 / 3, 1.85, 0.25) }
      seatArts.set(p, kept)
      preload(p.role)
    }
    return kept.item
  }
  function wear(role, skin) {
    worn[role] = skin.slice(0, 2)
    try {
      localStorage.setItem('duel-skin', JSON.stringify(worn))
    } catch {}
    preload(role)
    if (room) render()
  }
  // 整张原画，下面一排可以换卡面。
  function artBoard(host, role, changed) {
    const skin = skinOf(role)
    if (!skin) return host.replaceChildren(blank(role, 'duel-art wide'))
    const frame = node('div', '', 'duel-whole')
    const back = node('span', '', 'duel-blur')
    back.style.backgroundImage = `url("${artUrl(skin, '-face')}")`
    const img = h('img', { src: artUrl(skin), alt: role + '原画' })
    frame.append(back, img)
    const row = node('div', '', 'duel-skins')
    for (const other of skins[role]) {
      const item = button('', () => {
        if (other === skinOf(role)) return
        wear(role, other)
        artBoard(host, role, changed)
        animate(host.querySelector('img'), [{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'none' }], 320)
        changed?.()
      })
      const face = node('span', '', 'duel-face')
      face.style.backgroundImage = `url("${artUrl(other, '-face')}")`
      item.append(face, node('small', other[0]))
      item.setAttribute('aria-pressed', other === skin)
      row.append(item)
    }
    row.hidden = skins[role].length < 2
    const left = host.querySelector('.duel-skins')?.scrollLeft || 0
    host.replaceChildren(frame, row)
    row.scrollLeft = left
  }
  function artButton(role, changed) {
    const item = button('', () => {
      artBoard(el('lookArt'), role, changed)
      el('look').showModal()
    })
    item.className = 'duel-peek'
    item.disabled = !skins[role]
    item.setAttribute('aria-label', '看' + role + '的整张原画')
    item.append(crop(role, 1.5, 3))
    if (skins[role]) item.append(node('small', skins[role].length > 1 ? '看原画 · ' + skins[role].length + ' 款' : '看原画'))
    return item
  }
  el('look').onclick = (event) => {
    if (!event.target.closest('.duel-skins')) el('look').close()
  }
  // 关键时刻原画滑进来亮一下就收走。它不挡操作，也不让结算等它。
  let cutting = null
  function cutIn(player, title, sub, { rival = null, dead = false } = {}) {
    const skin = skinOf(player.role)
    if (calm.matches || panel.hidden || isOpen() || drag?.ghost) return false
    if (!rival && !dead && (!skin || !loaded.has(skin[1]))) return false
    if (cutting) {
      if (!dead) return false
      cutting.remove()
    }
    const at = boxOf(el('stage'))
    if (!at) return false
    const group = heroByName(player.role)?.group || '群'
    const right = !rival && player === hero()
    const band = node('div', '', 'fx-cut ' + group + (right ? ' right' : '') + (rival ? ' versus' : '') + (dead ? ' dead' : ''))
    const side = (who, className) => {
      const box = node('span', '', 'cut-art ' + className)
      box.append(crop(who.role, 0.72, 2.1, 0.46))
      return box
    }
    const main = side(player, 'main')
    const text = node('span', '', 'cut-text')
    text.append(node('b', title), node('small', sub))
    band.append(main, text)
    const other = rival && side(rival, 'rival')
    if (other) band.append(other)
    band.style.top = at.y + 'px'
    el('fx').append(band)
    cutting = band
    const long = dead ? 1700 : 1150
    const inn = 220 / long
    const out = 1 - 240 / long
    const slide = (item, from) =>
      animate(
        item,
        [
          { transform: `translateX(${from}%)`, easing: 'cubic-bezier(.16,1,.3,1)' },
          { transform: 'translateX(0)', offset: inn * 1.5, easing: 'linear' },
          { transform: `translateX(${-from / 40}%)`, offset: out, easing: 'cubic-bezier(.6,0,.9,.4)' },
          { transform: `translateX(${from}%)` },
        ],
        long,
        { fill: 'forwards' },
      )
    slide(main, right ? 105 : -105)
    if (other) slide(other, 105)
    animate(text, [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 0, transform: 'scale(1.5)', offset: inn * 0.7 }, { opacity: 1, transform: 'none', offset: inn * 1.7 }, { opacity: 1, transform: 'none', offset: out }, { opacity: 0, transform: 'none' }], long, { fill: 'forwards' })
    animate(band, [{ opacity: 0 }, { opacity: 1, offset: inn * 0.6 }, { opacity: 1, offset: out }, { opacity: 0 }], long, { fill: 'forwards', easing: 'linear' })
    setTimeout(() => {
      band.remove()
      if (cutting === band) cutting = null
    }, long)
    return true
  }
  function seatView(p, aiming) {
    let seat = seatEls.get(p)
    if (!seat) seatEls.set(p, (seat = button('')))
    seat.onclick = () => (aiming ? choose(p) : showSeat(p))
    seat.disabled = aiming && !canAim(p)
    const lord = p.identity === '主公'
    const revealed = p === hero() || lord || p.dead || room.ended
    const mine = p === hero()
    const portrait = node('span', '', 'seat-face ' + p.group)
    portrait.append(seatArt(p, mine))
    if (!mine) portrait.append(node('b', String(p.hand.length), 'seat-count'))
    portrait.append(node('b', p.group, 'seat-group'))
    const role = lord ? '主公' : revealed && p.identity
    if (role) portrait.append(node('b', role, lord ? 'seat-role lord' : 'seat-role'))
    const life = node('span', '', 'seat-life ' + (p.hp <= 1 ? 'low' : p.hp * 2 <= p.maxHp ? 'half' : ''))
    life.setAttribute('aria-label', '体力 ' + p.hp + '/' + p.maxHp)
    if (p.maxHp > 6) life.append(node('i', '', 'on'), node('b', Math.max(0, p.hp) + '/' + p.maxHp))
    else for (let i = 0; i < p.maxHp; i++) life.append(node('i', '', i < p.hp ? 'on' : ''))
    const gear = node('span', '', 'seat-gear')
    for (const card of equipment(p)) gear.append(gearChip(card))
    if (p.judge.length) {
      // 判定区单独挂在头像边上，和装备分开。
      const fates = node('span', '', 'seat-fates')
      for (const card of p.judge) fates.append(tagged(node('b', marks[kindOf(card)], 'fate ' + kindOf(card)), card, names[kindOf(card)]))
      portrait.append(fates)
    }
    gearNews(p, gear, portrait)
    for (const [title, text] of states(p)) {
      const tag = node('b', text)
      tag.title = title
      gear.append(tag)
    }
    const far =
      aiming && !room.pending && !mine && !p.dead && !canAim(p) &&
      ['sha', 'huosha', 'leisha', 'shunshou', 'bingliang'].includes(room.selected.name) &&
      distanceTo(hero(), p) > 1
    const text = node('span', '', 'seat-text')
    const label = node('small', p.dying ? '濒死' : p.dead ? '已离场' : far ? '够不着' : mine ? p.skills.map((skill) => skill.name).join(' ') : p.name)
    if (mine) text.append(node('b', p.role), label, life, gear)
    else {
      const plate = node('span', '', 'seat-plate')
      plate.append(node('b', p.role), life)
      portrait.append(plate)
      text.append(label, gear)
    }
    seat.replaceChildren(portrait, text)
    seat.title = p.name + ' · ' + p.role
    const { action } = room
    seat.classList.toggle('active', p.playerid === room.turn && !room.ended)
    seat.classList.toggle('gone', p.dead)
    seat.classList.toggle('asleep', p.facedown)
    seat.classList.toggle('dying', p.dying)
    seat.classList.toggle('acting', room.busy && action?.from === p)
    seat.classList.toggle('hit', room.busy && !!action?.targets.includes(p))
    seat.classList.toggle('picked', aiming && room.target === p)
    return seat
  }
  function tagged(item, card, label) {
    item.dataset.card = card.no
    item.setAttribute('aria-label', label)
    cardAt.set(item, card)
    return item
  }
  function gearChip(card) {
    const slot = slots[card.name]
    const item = node('b', brief[card.name] || '', 'gear ' + slot)
    if (slot === 'weapon') item.append(node('i', String(weaponRange[card.name])))
    else if (!brief[card.name]) item.append(node('i', marks[card.name]), '马')
    return tagged(item, card, names[card.name] + (slot === 'weapon' ? '，攻击范围 ' + weaponRange[card.name] : ''))
  }
  const cardAt = new WeakMap()
  // 装上、换下、失去时，在座位上短短提示一下。
  const dressed = new WeakMap()
  function gearNews(p, gear, portrait) {
    const now = new Map([...equipment(p).map((card) => [card, brief[card.name] || marks[card.name] + ' 马']), ...p.judge.map((card) => [card, names[kindOf(card)]])].map(([card, name]) => [card.no, { card, name }]))
    const before = dressed.get(p)
    dressed.set(p, now)
    if (!before || p.dead || room.ended) return
    const fresh = [...now.keys()].filter((no) => !before.has(no))
    const lost = [...before].filter(([no]) => !now.has(no)).map(([, old]) => old.name)
    if (!fresh.length && !lost.length) return
    queueMicrotask(() => {
      for (const no of fresh) {
        const item = [gear, portrait].map((box) => box.querySelector('[data-card="' + no + '"]')).find(Boolean)
        animate(item, [{ transform: 'scale(1.9)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.16)', offset: 0.6 }, { transform: 'none' }], 620)
      }
      if (!lost.length || calm.matches) return
      const at = boxOf(gear.childElementCount ? gear : portrait)
      if (!at) return
      const item = float('失去 ' + lost.join('、'), at, 'fx-lost')
      const move = animate(item, [{ opacity: 0, transform: 'translate(-50%,-20%)' }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: 0.15 }, { opacity: 1, transform: 'translate(-50%,-60%)', offset: 0.7 }, { opacity: 0, transform: 'translate(-50%,-110%)' }], 1300)
      move.finished.finally(() => item.remove())
    })
  }
  // 看牌：鼠标停在装备或判定牌上、手机点一下或按住、键盘停在座位上，都亮出完整的牌。
  let peeking = null
  function peek(cards, anchor, how) {
    if (drag?.ghost || !cards.length) return
    unpeek()
    const box = node('div', '', 'card-tip')
    box.setAttribute('role', 'tooltip')
    for (const card of cards) {
      const kind = kindOf(card)
      const row = node('div')
      const text = node('div', '', 'peek-text')
      text.append(node('b', names[kind]), node('small', face(card) + (kind !== card.name ? ' · 原牌【' + names[card.name] + '】' : '')), node('p', help[kind]))
      row.append(cardFace(card), text)
      box.append(row)
    }
    panel.append(box)
    const outer = panel.getBoundingClientRect()
    const r = anchor.getBoundingClientRect()
    const x = Math.max(8, Math.min(r.left - outer.left + r.width / 2 - box.offsetWidth / 2, outer.width - box.offsetWidth - 8))
    const under = r.bottom - outer.top + 8
    const y = under + box.offsetHeight < outer.height - 8 ? under : Math.max(8, r.top - outer.top - box.offsetHeight - 8)
    box.style.left = x + 'px'
    box.style.top = y + 'px'
    animate(box, [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], 120)
    peeking = { box, how, card: cards[0] }
  }
  function unpeek() {
    peeking?.box.remove()
    peeking = null
  }
  const peeked = (event) => event.target.closest?.('[data-card]')
  panel.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse') return
    const item = peeked(event)
    if (item) {
      if (peeking?.how !== 'hover' || peeking.card !== cardAt.get(item)) peek([cardAt.get(item)], item, 'hover')
    } else if (peeking?.how === 'hover') unpeek()
  })
  panel.addEventListener('pointerleave', () => peeking?.how === 'hover' && unpeek())
  let press = 0
  let pressed = -1e3
  panel.addEventListener('pointerdown', (event) => {
    clearTimeout(press)
    if (peeking) unpeek()
    const item = peeked(event)
    if (!item || event.pointerType === 'mouse') return
    const card = cardAt.get(item)
    press = setTimeout(() => {
      pressed = performance.now()
      peek([card], item.isConnected ? item : panel, 'press')
    }, 320)
  })
  for (const type of ['pointerup', 'pointercancel'])
    panel.addEventListener(type, () => {
      clearTimeout(press)
      if (peeking?.how !== 'press') return
      pressed = performance.now()
      unpeek()
    })
  panel.addEventListener('click', (event) => {
    const item = peeked(event)
    const held = performance.now() - pressed < 400
    // 正在选目标时，点到牌条也算点这个人；平时点一下就看牌。
    if (!held && (!item || !event.detail || isAiming())) return
    event.preventDefault()
    event.stopPropagation()
    if (!held) peek([cardAt.get(item)], item, 'tap')
  }, true)
  panel.addEventListener('contextmenu', (event) => peeked(event) && event.preventDefault())
  panel.addEventListener('focusin', (event) => {
    if (!event.target.matches('[data-part=roster] button,[data-part=me] button') || !event.target.matches(':focus-visible')) return
    peek([...event.target.querySelectorAll('[data-card]')].map((item) => cardAt.get(item)), event.target, 'focus')
  })
  panel.addEventListener('focusout', () => peeking?.how === 'focus' && unpeek())
  // ---- 动效。全部走 transform 和 opacity，系统设置了减少动态效果时直接跳过。
  const calm = pane.ownerDocument.defaultView.matchMedia('(prefers-reduced-motion: reduce)')
  const seatEls = new WeakMap()
  const cardEls = new WeakMap()
  const glide = 'cubic-bezier(.2,.8,.2,1)'
  let dragBox = null
  function animate(item, frames, duration, options = {}) {
    if (calm.matches || !item?.animate) return null
    return item.animate(frames, { duration, easing: glide, ...options })
  }
  function boxOf(item) {
    if (!item?.isConnected || panel.hidden) return null
    const outer = panel.getBoundingClientRect()
    const r = item.getBoundingClientRect()
    return { x: r.left - outer.left + r.width / 2, y: r.top - outer.top + r.height / 2 }
  }
  function seatBox(player) {
    return boxOf(seatEls.get(player)?.querySelector('.seat-face'))
  }
  function float(content, at, className) {
    const item = node('span', '', className)
    item.append(content)
    item.style.left = at.x + 'px'
    item.style.top = at.y + 'px'
    el('fx').append(item)
    return item
  }
  function fly(card, from, to, delay = 0) {
    if (calm.matches || !from || !to) return
    const item = float(card ? cardFace(card) : node('span', '', 'card-back'), from, 'fx-card')
    const dx = to.x - from.x
    const dy = to.y - from.y
    animate(
      item,
      [
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx * 0.5}px),calc(-50% + ${dy * 0.5 - 18}px)) scale(1.18)`,
          opacity: 1,
        },
        { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.6)`, opacity: 0 },
      ],
      460,
      { delay, fill: 'both', easing: 'cubic-bezier(.4,0,.3,1)' },
    ).finished.then(() => item.remove(), () => item.remove())
  }
  // 牌先落到桌面正中，再向目标划出一击。响应牌叠在原牌旁边。
  function launch(player, card, targets, raw, reply = false) {
    const from = (player === hero() && (dragBox || boxOf(cardEls.get(raw)))) || seatBox(player)
    dragBox = null
    if (!reply) room.table = []
    room.table = [...room.table.slice(-2), { card, by: player, to: reply ? [] : targets, from, item: null }]
    if (!reply) setTimeout(() => targets.forEach((p) => strike(seatBox(p), card.name)), calm.matches ? 0 : 340)
  }
  // 出杀时在目标身上划开一刀，火杀和雷杀各有颜色。
  function gash(at, kind) {
    for (const [turn, delay] of [[-38, 0], [32, 90]]) {
      const cut = float('', at, 'fx-slash ' + kind)
      const spin = `translate(-50%,-50%) rotate(${turn}deg) `
      animate(
        cut,
        [
          { transform: spin + 'scale(0,1)', opacity: 1 },
          { transform: spin + 'scale(1.1,1)', opacity: 1, offset: 0.35 },
          { transform: spin + 'scale(1.2,.1)', opacity: 0 },
        ],
        420,
        { delay, fill: 'both' },
      ).finished.then(() => cut.remove(), () => cut.remove())
    }
  }
  // 轮到自己时横幅扫过；终局时盖一枚大印。都不挡操作。
  function banner() {
    const at = boxOf(el('stage'))
    if (!at || calm.matches || cutting || isOpen()) return
    const item = float(node('b', '你的回合'), { x: 0, y: at.y }, 'fx-turn')
    animate(item.firstChild, [{ transform: 'translateX(-46px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.25 }, { transform: 'translateX(6px)', opacity: 1, offset: 0.75 }, { transform: 'translateX(52px)', opacity: 0 }], 1050, { fill: 'both' })
    animate(item, [{ opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }], 1050, { fill: 'both' }).finished.then(() => item.remove(), () => item.remove())
  }
  function finale(won, text) {
    const table = room
    setTimeout(() => {
      if (destroyed || panel.hidden || room !== table) return
      const item = node('div', '', 'fx-end' + (won ? ' won' : ''))
      const seal = node('b', won ? '胜' : '败')
      item.append(seal, node('small', text))
      el('fx').append(item)
      animate(item, [{ opacity: 0 }, { opacity: 1 }], 260)
      animate(seal, [{ transform: 'scale(2.4) rotate(-14deg)', opacity: 0 }, { transform: 'scale(.94) rotate(-6deg)', opacity: 1, offset: 0.7 }, { transform: 'scale(1) rotate(-6deg)', opacity: 1 }], 420, { easing: 'cubic-bezier(.5,0,.3,1)' })
      setTimeout(() => {
        const out = animate(item, [{ opacity: 1 }, { opacity: 0 }], 360)
        if (out) out.finished.then(() => item.remove(), () => item.remove())
        else item.remove()
      }, 2600)
    }, cutting ? 1500 : 300)
  }
  function strike(to, kind = '') {
    const from = boxOf(el('stage'))
    if (!from || !to || calm.matches) return
    if (shaNames.includes(kind)) setTimeout(() => gash(to, kind), 170)
    const line = float('', from, 'fx-strike ' + kind)
    const dx = to.x - from.x
    const dy = to.y - from.y
    line.style.width = Math.hypot(dx, dy) + 'px'
    const turn = `rotate(${Math.atan2(dy, dx)}rad)`
    animate(
      line,
      [
        { transform: turn + ' scaleX(0)', opacity: 1 },
        { transform: turn + ' scaleX(1)', opacity: 1, offset: 0.45 },
        { transform: turn + ' scaleX(1)', opacity: 0 },
      ],
      620,
    ).finished.then(() => line.remove(), () => line.remove())
  }
  function renderStage() {
    const at = boxOf(el('stage'))
    const count = room.table.length
    el('stage').dataset.pile = count ? '' : room.pile.length
    sync(
      el('stage'),
      room.table.map((entry, i) => {
        const fresh = !entry.item
        if (fresh) {
          entry.item = node('div', '', 'duel-played')
          entry.item.append(cardFace(entry.card), node('small', who(entry.by) + (entry.verdict ? ' 判定' : entry.to.length ? ' → ' + (entry.to.length > 2 ? '所有人' : entry.to.map(who).join('、')) : '')))
        }
        entry.item.style.translate = (i - (count - 1) / 2) * 78 + 'px 0'
        entry.item.style.rotate = (i - (count - 1) / 2) * 5 + 'deg'
        if (fresh && at && entry.from)
          animate(
            entry.item,
            [
              {
                transform: `translate(${entry.from.x - at.x}px,${entry.from.y - at.y}px) scale(.5)`,
                opacity: 0.4,
              },
              { transform: 'scale(1.1)', opacity: 1, offset: 0.75 },
              { transform: 'none', opacity: 1 },
            ],
            380,
          )
        return entry.item
      }),
    )
  }
  function bubble(player, text) {
    const at = seatBox(player)
    if (!at || el('log').classList.contains('open')) return
    for (const old of el('fx').querySelectorAll('.fx-say')) if (old.owner === player) old.remove()
    const mine = player === hero()
    const item = float(text, { x: at.x, y: at.y + (mine ? -34 : seatEls.get(player).querySelector('.seat-face').offsetHeight / 2 - 4) }, 'fx-say' + (mine ? ' mine' : ''))
    item.owner = player
    // 靠边的座位把气泡往里收，尖角仍指着说话的人。
    const half = item.offsetWidth / 2
    const x = Math.max(half + 8, Math.min(panel.clientWidth - half - 8, at.x))
    item.style.left = x + 'px'
    item.style.setProperty('--tip', at.x - x + half + 'px')
    animate(item, [{ scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1 }], 220)
    setTimeout(() => {
      const out = animate(item, [{ opacity: 1 }, { opacity: 0 }], 260)
      if (out) out.finished.then(() => item.remove(), () => item.remove())
      else item.remove()
    }, 3000)
  }
  function flash(player, text) {
    // 同一个技能隔三轮才再亮一次原画，平时只在座位上报技能名。
    const key = player.playerid + text
    if (!(room.round - room.shown[key] < 3) && cutIn(player, text, player.role)) {
      room.shown[key] = room.round
      return
    }
    const at = seatBox(player)
    if (!at) return
    const item = float(text, { x: at.x, y: at.y }, 'fx-skill')
    const shown = animate(
      item,
      [
        { transform: 'translate(-50%,-30%) scale(.6)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(1.12)', opacity: 1, offset: 0.2 },
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.75 },
        { transform: 'translate(-50%,-90%) scale(1)', opacity: 0 },
      ],
      1100,
    )
    if (!shown) return void setTimeout(() => item.remove(), 900)
    shown.finished.then(() => item.remove(), () => item.remove())
  }
  function pop(player, delta) {
    const at = seatBox(player)
    if (!at) return
    const seat = seatEls.get(player)
    if (delta < 0 && player === hero()) {
      const flare = node('i', '', 'fx-flare')
      el('fx').append(flare)
      const lit = animate(flare, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], 620)
      if (lit) lit.finished.then(() => flare.remove(), () => flare.remove())
      else flare.remove()
    }
    if (delta < 0)
      animate(
        seat,
        [0, -6, 5, -3, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        340,
        { easing: 'linear' },
      )
    const shown = animate(
      float(delta > 0 ? '+' + delta : '−' + -delta, at, 'fx-hp' + (delta > 0 ? ' heal' : '')),
      [
        { transform: 'translate(-50%,-20%) scale(.6)', opacity: 0 },
        { transform: 'translate(-50%,-60%) scale(1.25)', opacity: 1, offset: 0.25 },
        { transform: 'translate(-50%,-70%) scale(1)', opacity: 1, offset: 0.7 },
        { transform: 'translate(-50%,-130%) scale(1)', opacity: 0 },
      ],
      800,
    )
    const item = el('fx').lastChild
    if (!shown) return item.remove()
    shown.finished.then(() => item.remove(), () => item.remove())
  }
  // 只增删有变化的节点，保住过渡、焦点和横向滚动位置。
  function sync(host, items) {
    const keep = new Set(items)
    for (const child of [...host.children]) if (!keep.has(child)) child.remove()
    items.forEach((item, i) => {
      if (host.children[i] !== item) host.insertBefore(item, host.children[i] || null)
    })
  }
  function renderHand(items) {
    const host = el('hand')
    // 牌多时自动叠紧。再叠就不好点了，改成左右滑动，每张至少露出这么宽。
    const width = 74
    const least = matchMedia('(pointer: coarse)').matches ? 40 : 34
    const span = (host.clientWidth || 360) - 20 - width
    const tight = items.length > 1 ? Math.min(width + 4, span / (items.length - 1)) : 0
    const many = items.length > 1 && tight < least
    const step = many ? least : tight
    const middle = (items.length - 1) / 2
    // 选中一张牌时，后面的牌让开，露出它的整张牌面。
    const picked = items.filter((item) => item.getAttribute('aria-pressed') === 'true')
    const spread = many ? step : (span - width - 4) / (items.length - 2)
    const open = picked.length === 1 && step < width && spread >= 19 && items.indexOf(picked[0]) < items.length - 1 ? picked[0] : null
    const strips = items.map((item, i) => (i === items.length - 1 || item === open ? width : Math.min(open ? spread : step, width)))
    items.forEach((item, i) => {
      const lean = Math.min(2.2, 16 / items.length)
      item.style.marginLeft = i ? (items[i - 1] === open ? 4 : (open ? spread : step) - width) + 'px' : '0'
      // 叠紧时只露出左边一条，牌名跟着收窄，不被下一张盖住。
      item.style.setProperty('--strip', strips[i])
      item.style.setProperty('--lean', (i - middle) * lean + 'deg')
      item.style.setProperty('--drop', (i - middle) ** 2 * ((many ? 4 : 12) / Math.max(9, middle ** 2)) + 'px')
    })
    const before = new Map([...host.children].map((item) => [item, item.offsetLeft]))
    host.classList.toggle('many', many)
    sync(host, items)
    if (many) showCard(host, items, before)
    let dealt = 0
    for (const item of items) {
      const old = before.get(item)
      if (old === undefined)
        animate(
          item,
          [
            { transform: 'translateY(36px) rotate(5deg) scale(.85)', opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          300,
          { delay: Math.min(dealt++, 8) * 45, fill: 'backwards' },
        )
      else if (old !== item.offsetLeft)
        animate(item, [{ transform: `translateX(${old - item.offsetLeft}px)` }, { transform: 'none' }], 260)
    }
  }
  // 要滑动才放得下时，自动滑到该看的牌：刚摸到的、选中的，或者这一步唯一能用的。
  let shownStep = null
  let shownPick = null
  function showCard(host, items, before) {
    const left = (item) => item.offsetLeft - host.offsetLeft
    const seen = (item, wide = 40) => left(item) >= host.scrollLeft - 4 && left(item) + wide <= host.scrollLeft + host.clientWidth
    const usable = items.filter((item) => !item.classList.contains('dim'))
    const step = room.pending || room.playId || null
    const picked = items.find((item) => item.getAttribute('aria-pressed') === 'true') || null
    let item = before.size ? items.findLast((one) => !before.has(one)) : null
    if (step !== shownStep && usable.length && !usable.some((one) => seen(one))) item = usable[0]
    if (picked && picked !== shownPick) item = picked
    shownStep = step
    shownPick = picked
    if (item && !seen(item, item === picked ? 74 : 40)) host.scrollTo({ left: left(item) - (host.clientWidth - 74) / 2, behavior: calm.matches ? 'auto' : 'smooth' })
    edges()
  }
  // 哪边还有牌，哪边就淡出，让人知道能滑。
  function edges() {
    const host = el('hand')
    host.classList.toggle('more-left', host.scrollLeft > 6)
    host.classList.toggle('more-right', host.scrollLeft + host.clientWidth < host.scrollWidth - 6)
  }
  el('hand').addEventListener('scroll', edges, { passive: true })
  el('hand').addEventListener('wheel', (event) => {
    if (!el('hand').classList.contains('many') || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
    event.preventDefault()
    el('hand').scrollLeft += event.deltaY
  }, { passive: false })
  // 拖牌：任何牌都能拿起。放回手牌区是理牌，放到对手身上或桌面是出牌。
  let drag = null
  let dragEnded = 0
  // 拖出手牌后，在能放的地方画选框。画面只圈住要放的位置，感应按最近的算，整块桌面都能松手。
  function openZones() {
    const host = el('zones')
    host.classList.add('show')
    unpeek()
    const outer = host.getBoundingClientRect()
    const rect = (item) => {
      const r = item.getBoundingClientRect()
      return { x: r.left - outer.left, y: r.top - outer.top, w: r.width, h: r.height }
    }
    const { card, reason } = drag
    const { pending, selected } = room
    const hand = rect(el('hand')).y
    const bar = rect(el('me')).y
    const top = rect(el('roster'))
    const targeting = !reason && !pending && targeted.includes(selected?.name)
    const zone = (kind, box, parts, more) => {
      const item = node('div', '', 'duel-zone ' + kind)
      if (box) Object.assign(item.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' })
      item.append(...parts)
      return { item, kind, target: null, ...more }
    }
    const zones = []
    if (reason) zones.push(zone('no', null, [node('b', reason), node('small', '松手放回')]))
    else if (targeting) {
      const people = aims()
      const spare = Math.max(0, Math.min(40, bar - top.y - top.h - 12))
      for (const p of people) {
        const seat = seatEls.get(p)
        const r = rect(seat)
        if (p === hero()) {
          const f = rect(seat.querySelector('.seat-face'))
          zones.push(zone('who self', { x: f.x - 7, y: f.y - 7, w: Math.min(r.w, 190), h: f.h + 14 }, [node('em', '对自己用')], { target: p, near: true }))
          continue
        }
        const w = Math.min(r.w - 4, 132)
        const y = Math.max(r.y - 4, 4)
        // 下面还坐着人时，框只画到那个人上方。
        const below = room.players.filter((q) => q !== p && q !== hero()).map((q) => rect(seatEls.get(q))).filter((q) => q.y > r.y + 40 && Math.abs(q.x - r.x) < r.w / 2)
        const end = Math.min(r.y + r.h + spare, ...below.map((q) => q.y - 6))
        zones.push(zone('who', { x: r.x + (r.w - w) / 2, y, w, h: end - y }, [node('em', '松手使用')], { target: p }))
      }
    } else {
      const word = pending ? (pending.respond ? '打出' : pending.max > 1 ? '选中' : pending.verb) : selected ? '使用' : '重铸'
      const name = names[pending || !selected ? card.name : selected.name]
      const y = Math.min(top.y + top.h + 6, bar - 110)
      zones.push(zone('go', { x: outer.width * 0.1, y, w: outer.width * 0.8, h: Math.max(96, bar - y - 8) }, [node('b', word + '【' + name + '】'), node('small', !pending && !selected ? '弃掉它，再摸一张牌' : '松手' + (word === '选中' ? '选中' : '生效'))]))
    }
    // 同一张牌的其他用法放在右下角，和目标分开。重铸直接松手；换一种用法停一下就切过去。
    if (!reason && !pending && selected) {
      const more = uses(hero(), card)
        .filter((way) => way.name !== selected.name)
        .map((way) => ['alt', way.skill ? way.skill + ' · 当' : '改为当', '【' + names[way.name] + '】', { way: way.name }])
      if (canRecast(card)) more.unshift(['recast', '重铸', '弃掉它，摸一张牌', {}])
      more.forEach(([kind, title, text, extra], i) => {
        const w = Math.min(138, outer.width * 0.4)
        zones.push(zone(kind, { x: outer.width - w - 10, y: bar - 68 - i * 62, w, h: 54 }, [node('b', title), node('small', text)], { near: true, ...extra }))
      })
    }
    drag.floor = outer.top + hand - 26
    drag.zones = zones
    drag.zone = null
    host.replaceChildren(...zones.map((z) => z.item))
    for (const z of zones) animate(z.item, [{ opacity: 0 }, { opacity: 1 }], 160, { fill: 'backwards' })
  }
  function zoneAt(x, y) {
    const area = el('zones').getBoundingClientRect()
    if (x < area.left - 30 || x > area.right + 30 || y > drag.floor + 26) return null
    const gap = ({ item }) => {
      const r = item.getBoundingClientRect()
      return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom))
    }
    const best = (list) => list.reduce((a, z) => (!a || gap(z) < gap(a) ? z : a), null)
    const side = best(drag.zones.filter((z) => z.near))
    if (side && gap(side) <= 10) return side
    return y > drag.floor ? null : best(drag.zones.filter((z) => !z.near))
  }
  // 牌会挡住选框里的字，松手会怎样写在提示行里。
  function foretell() {
    const { zone, first, card } = drag
    if (!zone || drag.reason) return
    const name = '【' + names[room.selected?.name || card.name] + '】'
    const who = (p) => (p === hero() ? '自己' : p.role)
    if (zone.kind === 'recast') el('hint').textContent = '松手重铸：弃掉它，摸一张牌'
    else if (zone.kind === 'alt') el('hint').textContent = '停一下，改当【' + names[zone.way] + '】用'
    else if (first && first !== zone.target) el('hint').textContent = '松手，对 ' + who(first) + ' 和 ' + who(zone.target) + ' 使用' + name
    else if (first) el('hint').textContent = '已选 ' + who(first) + '，可以再拖到另一个人身上，松手就只选这一个'
    else if (zone.target) el('hint').textContent = '松手，对 ' + who(zone.target) + ' 使用' + name
  }
  // 能选两个目标的牌（铁索连环）：在第一个人身上停一下就记住，接着拖到第二个人再松手。
  // 要真的停在框里才算，路过不算。
  function dwell(event) {
    clearTimeout(drag.timer)
    const { zone } = drag
    drag.rest = { x: event.clientX, y: event.clientY }
    if (!zone) return
    const r = zone.item.getBoundingClientRect()
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) return
    if (zone.kind === 'alt')
      drag.timer = setTimeout(() => {
        if (drag?.zone !== zone) return
        pick(drag.card, zone.way)
        render()
        drag.ghost?.replaceChildren(cardFace(room.selected))
        openZones()
      }, 260)
    else if (zone.target && !drag.first && room.selected?.name === 'tiesuo' && drag.zones.filter((z) => z.target).length > 1)
      drag.timer = setTimeout(() => {
        if (drag?.zone !== zone) return
        drag.first = zone.target
        foretell()
        zone.item.classList.add('kept')
        zone.item.querySelector('em').textContent = '已选'
        animate(zone.item, [{ transform: 'scale(1.06)' }, { transform: 'none' }], 200)
      }, 420)
  }
  function dragStart(card, item, event) {
    if (event.button) return
    if (drag) dragStop()
    drag = { card, item, id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, tilt: 0, ghost: null }
  }
  function lift() {
    const { card, item, id } = drag
    const at = boxOf(item)
    if (!at) return false
    drag.at = at
    drag.reason = blocked(card)
    if (!drag.reason && !room.pending && room.inspect !== card) {
      pick(card)
      drag.picked = true
      render()
    }
    drag.ghost = float(cardFace(room.pending || !room.selected || drag.reason ? card : room.selected), at, 'fx-card held')
    item.classList.add('dragging')
    panel.classList.add('is-dragging')
    panel.setPointerCapture(id)
    return true
  }
  function reorder(x) {
    const hand = hero().hand
    const from = hand.indexOf(drag.card)
    if (from < 0) return
    const others = hand.filter((c) => c !== drag.card)
    const host = el('hand').getBoundingClientRect()
    let to = 0
    for (const c of others) {
      const item = cardEls.get(c)
      if (item && x > host.left + item.offsetLeft - el('hand').offsetLeft - el('hand').scrollLeft + 26) to++
    }
    if (to === from) return
    others.splice(to, 0, drag.card)
    hero().hand = others
    controls()
  }
  function dragMove(event) {
    if (!drag || event.pointerId !== drag.id) return
    if (!event.buttons) return dragStop()
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (!drag.ghost) {
      if (Math.hypot(dx, dy) < 6) return
      // 手牌能滑动时，手指横着走是在翻牌，往上才是拿起来。
      if (event.pointerType === 'touch' && el('hand').classList.contains('many') && -dy <= Math.abs(dx)) return
      if (!lift()) return void (drag = null)
    }
    drag.tilt = drag.tilt * 0.8 + Math.max(-14, Math.min(14, (event.clientX - drag.lastX) * 0.9)) * 0.2
    drag.lastX = event.clientX
    drag.ghost.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(1.12) rotate(${drag.tilt}deg)`
    if (!drag.zones && dy < -12) openZones()
    const over = drag.zones ? zoneAt(event.clientX, event.clientY) : null
    if (over !== drag.zone) {
      drag.zone = over
      foretell()
      dwell(event)
    } else if (over && Math.hypot(event.clientX - drag.rest.x, event.clientY - drag.rest.y) > 8) dwell(event)
    if (!drag.zone) reorder(event.clientX)
    for (const z of drag.zones || []) z.item.classList.toggle('over', z === drag.zone)
  }
  // 收起拖拽状态。keep 表示牌已经打出，不用飞回手里。
  function dragStop(keep = false) {
    const { item, ghost, card } = drag
    clearTimeout(drag.timer)
    drag = null
    if (!ghost) return
    dragEnded = performance.now()
    panel.classList.remove('is-dragging')
    el('zones').classList.remove('show')
    const home = boxOf(cardEls.get(card))
    const at = { x: parseFloat(ghost.style.left), y: parseFloat(ghost.style.top) }
    const back =
      !keep && home &&
      animate(
        ghost,
        [
          { transform: ghost.style.transform },
          { transform: `translate(calc(-50% + ${home.x - at.x}px),calc(-50% + ${home.y - at.y}px)) scale(1)` },
        ],
        220,
      )
    const finish = () => {
      ghost.remove()
      item.classList.remove('dragging')
    }
    if (back) back.finished.then(finish, finish)
    else finish()
  }
  // 拖拽时已经选好的第二个目标，等牌桌来问时直接答上。
  let follow2 = null
  function answerSecond() {
    if (!follow2 || !room.pending) return
    const { room: table, target, until } = follow2
    if (room.pending.kind !== 'players') return
    follow2 = null
    if (table === room && performance.now() < until && canAim(target)) queueMicrotask(() => room.pending && canAim(target) && answer(target))
  }
  function dragEnd(event) {
    if (!drag || event.pointerId !== drag.id) return
    if (!drag.ghost) return void (drag = null)
    const { card, at, x, y, reason, zone, picked, first } = drag
    const out = event.type === 'pointerup' && !!zone
    const spot = { x: at.x + event.clientX - x, y: at.y + event.clientY - y }
    const now = out && blocked(card)
    if (!out || reason || now) {
      dragStop()
      if (out) warn(now || reason, card)
      else if (picked) {
        // 只是理牌，不留下选中状态。
        resetChoice()
        render()
      }
      return
    }
    const { pending } = room
    if (pending) {
      if (pending.max > 1) {
        dragStop()
        toggle(card, true)
        return render()
      }
      dragBox = spot
      dragStop(true)
      return answer([card])
    }
    if (room.inspect !== card) return dragStop()
    const { target } = zone
    if (target && !canAim(target)) return dragStop()
    if (zone.kind === 'alt') {
      dragStop()
      pick(card, zone.way)
      return render()
    }
    dragBox = spot
    dragStop(true)
    if (first && target && first !== target) {
      follow2 = { room, target, until: performance.now() + 6000 }
      play(first)
    } else if (room.selected && zone.kind !== 'recast') play(target)
    else run(() => recast(hero(), card))
  }
  panel.addEventListener('pointermove', dragMove)
  panel.addEventListener('pointerup', dragEnd)
  panel.addEventListener('pointercancel', dragEnd)
  panel.addEventListener('lostpointercapture', (event) => {
    // 触屏从手牌转交捕获权时，子元素也会冒泡一次失去捕获事件。
    if (event.target === panel && drag?.ghost && event.pointerId === drag.id) dragStop()
  })
  panel.addEventListener(
    'click',
    (event) => {
      if (event.isTrusted && performance.now() - dragEnded < 80) {
        event.preventDefault()
        event.stopPropagation()
      }
    },
    true,
  )
  let feedRoom = null
  let feedCount = 0
  let follow = true
  function renderFeed() {
    const feed = el('feed')
    if (feedRoom !== room) {
      el('lines').replaceChildren()
      feedRoom = room
      feedCount = 0
      follow = true
    }
    const fresh = room.messages.slice(feedCount)
    if (fresh.some((msg) => msg.from === hero())) follow = true
    const live = feedCount > 0 && fresh.length < 8
    feedCount = room.messages.length
    if (!fresh.length) return
    const lines = el('lines')
    const before = lines.offsetHeight
    const items = fresh.map(messageView)
    lines.append(...items)
    const grown = lines.offsetHeight - before
    if (follow) {
      feed.scrollTop = 0
      el('latest').hidden = true
      if (live && grown) {
        animate(lines, [{ transform: 'translateY(' + grown + 'px)' }, { transform: 'none' }], 260)
        for (const item of items) animate(item, [{ opacity: 0 }, { opacity: 1 }], 260)
      }
    } else {
      feed.scrollTop -= grown
      el('latest').hidden = false
    }
  }
  function render() {
    if (destroyed || panel.hidden) return
    panel.classList.toggle('my-turn', room.turn === hero().playerid && !hero().dead && !room.ended)
    panel.classList.toggle('danger', !room.ended && room.players.some((p) => p.dying))
    panel.classList.toggle('identity', room.identity)
    const open = button('＋ 三人桌', () => setupRoom(false))
    const identity = button('＋ 五人身份场', () => setupRoom(true))
    identity.disabled = room.busy
    open.disabled = room.busy
    el('rooms').replaceChildren(open, identity)
    for (const entry of rooms) {
      const tab = button(entry.name, () => {
        if (!room.busy) {
          room = entry
          el('menu').close()
          render()
        }
      })
      tab.disabled = room.busy
      tab.setAttribute('aria-current', entry === room)
      el('rooms').append(tab)
    }
    el('title').textContent =
      '第 ' + room.round + ' 轮' + (room.identity ? ' · 你是' + hero().identity : '')
    el('library').textContent =
      '牌库 ' + room.pile.length + ' · 弃牌 ' + room.discard.length
    const aiming = isAiming()
    el('roster').classList.toggle('aiming', aiming)
    el('roster').dataset.count = room.players.length - 1
    sync(el('roster'), room.players.slice(1).map((p) => seatView(p, aiming)))
    sync(el('me'), [seatView(hero(), aiming)])
    renderStage()
    renderFeed()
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
    if (!action || room.ended || (hero().dead && !room.pending)) return stopTimer()
    if (action === timedAction) return
    stopTimer()
    timedAction = action
    const timer = el('timer')
    timer.hidden = false
    timer.title = room.pending?.fallback ? '超时自动选择' : '超时自动' + el('pass').textContent
    let remaining = actionSeconds * 1000
    let last = performance.now()
    function tick() {
      const now = performance.now()
      if (!panel.querySelector('dialog[open]')) remaining -= now - last
      last = now
      if (remaining <= 0) {
        stopTimer()
        if (room.pending?.fallback) answer(room.pending.fallback)
        else el('pass').click()
        return
      }
      const seconds = Math.ceil(remaining / 1000)
      timer.classList.toggle('urgent', seconds <= 5)
      el('seconds').textContent = seconds <= 10 ? seconds + ' 秒' : ''
      el('remaining').style.transform = 'scaleX(' + remaining / (actionSeconds * 1000) + ')'
    }
    timerId = setInterval(tick, 200)
    tick()
  }
  // 手牌区要显示的牌：手牌、木牛下的牌，以及眼下能选的装备、田或亮出的牌。
  function handRow() {
    const player = hero()
    const { pending } = room
    const held = handOf(player)
    if (pending?.kind === 'cards') {
      const own = [...ownOf(player), ...player.fields]
      if (pending.choices.length && !pending.choices.some((c) => own.includes(c))) return pending.choices
      return [...held, ...pending.choices.filter((c) => !held.includes(c))]
    }
    if (room.busy || !room.playPhase) return held
    return [...held, ...[...equipment(player), ...player.fields].filter((c) => uses(player, c).length)]
  }
  function controls() {
    answerSecond()
    yieldTable()
    const { selected, pending, inspect } = room
    const me_ = hero()
    const myTurn = room.playPhase && !room.busy && !pending && !room.ended && !me_.dead
    const aiming = isAiming() && (pending || myTurn)
    const multiple = pending?.kind === 'cards' && !(pending.max === 1 && pending.min === 1)
    let hint = ''
    if (room.ended)
      hint = room.messages.findLast((m) => /获胜|本局结束/.test(m.text || ''))?.text || '本桌已结束'
    else if (pending) hint = pending.label
    else if (me_.dead) hint = '你已离场，正在观战'
    else if (selected) {
      const title = '【' + names[selected.name] + '】'
      hint = (selected.skill ? selected.skill + ' · 【' + names[inspect.name] + '】当' + title : title) +
        (aiming ? '对谁使用？' : selected.skill ? '' : help[selected.name] || '')
    } else if (inspect) hint = '【' + names[inspect.name] + '】可以重铸：弃掉它，摸一张牌'
    else if (myTurn) hint = '轮到你了。点一张牌，或直接拖上桌'
    el('hint').textContent = notice || hint
    el('hint').classList.toggle('notice', !!notice)
    const pass = el('pass')
    pass.disabled = pending ? !pending.skip : room.busy
    pass.hidden = pass.disabled
    pass.textContent = room.ended ? '再开一桌' : pending?.skip || '结束回合'
    updateTimer()
    renderHand(handRow().map((card) => {
      let item = cardEls.get(card)
      if (!item) {
        item = button('', () => select(card))
        item.append(cardFace(card))
        item.title = help[card.name]
        item.onpointerdown = (event) => dragStart(card, item, event)
        cardEls.set(card, item)
      }
      const zone = zoneOf(me_, card)
      const order = pending?.picked.indexOf(card) ?? -1
      item.dataset.from = order >= 0 && pending.label.startsWith('观星') ? String(order + 1) : { hand: '', cargo: '木牛', fields: '田' }[zone] ?? (zone ? '装备' : '')
      item.classList.toggle('dim', !!blocked(card))
      item.setAttribute('aria-disabled', !!blocked(card))
      item.setAttribute('aria-pressed', card === inspect || order >= 0)
      return item
    }))
    // 同一张牌的其他用法。
    const ways = []
    if (myTurn && inspect) {
      for (const way of uses(me_, inspect))
        if (way.name !== selected?.name)
          ways.push(button(way.skill ? way.skill + ' · 当【' + names[way.name] + '】' : '当【' + names[way.name] + '】本身用', () => {
            pick(inspect, way.name)
            render()
          }))
      if (canRecast(inspect)) ways.push(button('重铸 · 换一张牌', () => run(() => recast(me_, inspect))))
    }
    el('ways').replaceChildren(...ways)
    const options = []
    if (aiming) {
      // 和座位从左到右的次序一致，自己放最后。
      const at = room.players.indexOf(me_)
      for (const p of [...room.players.slice(at + 1), ...room.players.slice(0, at)].reverse().concat(me_)) {
        const ok = canAim(p)
        if (p.dead || (!ok && (pending || p === me_))) continue
        const option = button('', () => choose(p))
        option.append(node('b', p.role), node('small', !ok ? '不能选' : p === me_ ? '自己' : p.name))
        option.disabled = !ok
        option.className = 'aim'
        option.onpointerenter = () => seatEls.get(p)?.classList.add('over')
        option.onpointerleave = () => seatEls.get(p)?.classList.remove('over')
        options.push(option)
      }
    } else if (pending?.kind === 'options')
      options.push(...pending.choices.map(([value, label]) => button(label, () => answer(value))))
    else if (pending?.extras) options.push(...pending.extras.map(([value, label]) => button(label, () => answer(value))))
    else if (myTurn && !inspect)
      for (const key of Object.keys(skills))
        if (canSkill(me_, key)) options.push(button(skills[key].name, () => run(() => skills[key].run(me_))))
    if (pending?.kind === 'options') for (const option of options) option.classList.add('aim')
    el('targets').replaceChildren(...options)
    el('targets').classList.toggle('people', aiming)
    el('mentions').replaceChildren(
      ...(room.picking
        ? room.players.slice(1).map((p) => button('@' + p.name, () => mention(p)))
        : []),
    )
    // 响应时只有一种牌可出，就直接给出按钮，不必再去找牌。
    const kinds = new Set(pending?.respond ? pending.choices.map((c) => c.name) : [])
    const send = el('send')
    send.hidden = !(kinds.size === 1 || multiple || (myTurn && selected && !aiming))
    const count = pending?.picked.length || 0
    send.disabled = send.hidden || (multiple && (count < Math.max(1, pending.min) || count > pending.max))
    send.textContent = multiple
      ? pending.verb + ' ' + count + (pending.min === pending.max ? '/' + pending.max : '') + ' 张'
      : kinds.size === 1
        ? '打出' + names[pending.choices[0].name]
        : selected
          ? '使用' + names[selected.name]
          : ''
    el('cancel').hidden = !(myTurn && inspect)
  }
  el('pass').onclick = () => {
    if (room.pending) return answer(null)
    if (room.ended) return setupRoom(room.identity)
    room.playPhase = false
    run(async () => {
      await finish(hero())
      await start()
    })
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
    const text = room.draft.trim()
    speak(hero(), text)
    room.draft = ''
    render()
    // 被点名的群友一定会回，没点名时偶尔有人接话。
    const table = room
    const crowd = others(hero())
    const named = crowd.find((p) => text.includes('@' + p.name))
    const next = named || sample(crowd)
    setTimeout(() => {
      if (destroyed || room !== table || !next) return
      if (named) chatted = 0
      banter(next, 'reply', named ? 1 : 0.7)
      render()
    }, 1100)
  }
  el('send').onclick = () => {
    const { pending } = room
    if (pending) answer(pending.respond ? [pending.choices[0]] : pending.picked)
    else play()
  }
  el('cancel').onclick = () => {
    resetChoice()
    render()
  }
  function showAtlas(tab) {
    const catalog = el('catalog')
    catalog.replaceChildren()
    el('detail').textContent = ''
    el('detailArt').replaceChildren()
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
            el('detail').textContent = name + ' · ' + help[key]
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
        '武将图鉴 · ' +
        packs.map((name) => name + ' ' + atlas.filter((h) => h.pack === name).length).join(' · ') +
        ' · 开新桌时可以选'
      let current
      for (const hero of atlas) {
        const item = button(
          hero.name,
          () => {
            current = item
            el('detailArt').replaceChildren(artButton(hero.name, () => item.click()))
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
              (playable.includes(hero) ? '' : ' · 技能未开放') +
              '\n' +
              hero.skills
                .map(
                  (sk) =>
                    sk.name +
                    '：' +
                    sk.info,
                )
                .join('\n')
            for (const other of catalog.children)
              other.setAttribute('aria-pressed', item === other)
          },
        )
        item.prepend(facePic(hero.name), node('b', hero.group, 'duel-group ' + hero.group))
        item.append(node('small', hero.skills.map((sk) => sk.name).join(' ')))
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
  // 消息区从底部往上排，scrollTop 为 0 就是最新一条，往上翻是负数。
  el('feed').onscroll = () => {
    if (panel.hidden || !el('feed').clientHeight) return
    follow = el('feed').scrollTop > -40
    if (follow) el('latest').hidden = true
  }
  el('latest').onclick = () => {
    follow = true
    el('latest').hidden = true
    el('feed').scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' })
  }
  // ---- 牌桌聊天。它浮在自己的占位上往上长，展开、收起和弹出键盘都不会挤动牌桌。
  const isOpen = () => el('log').classList.contains('open')
  const body = panel.querySelector('.duel-body')
  let held = null
  let release = 0
  function fitTable() {
    const { clientWidth: width, clientHeight: height } = panel
    // 展开时锁住牌桌高度，键盘只会盖住下半截；转屏或窗口变大时重新排。
    if (held && (held.width !== width || height > held.height)) held = null
    if (!held) {
      panel.classList.toggle('mid', height <= 800)
      panel.classList.toggle('tiny', height <= 600)
      const short = panel.classList.contains('short')
      if (panel.classList.toggle('short', height <= 740) !== short && room) render()
      panel.style.setProperty('--dock', Math.max(74, Math.min(168, height * 0.17)) + 'px')
      body.style.height = ''
      if (isOpen()) hold()
    }
    fitLog()
  }
  function hold() {
    clearTimeout(release)
    if (held) return
    held = { width: panel.clientWidth, height: panel.clientHeight }
    body.style.height = body.offsetHeight + 'px'
  }
  function fitLog() {
    const outer = panel.getBoundingClientRect()
    const bottom = el('slot').getBoundingClientRect().bottom - outer.top
    const lift = Math.max(0, bottom - panel.clientHeight + 6)
    // 够高就停在对手座位下面，座位还能看、还能点；不够高才盖过去。
    const under = el('roster').getBoundingClientRect().bottom - outer.top + 6
    const top = bottom - lift - under >= 240 ? under : 50
    el('log').style.setProperty('--lift', lift + 'px')
    el('log').style.setProperty('--tall', Math.max(120, bottom - lift - top) + 'px')
  }
  function toggleLog(open) {
    const log = el('log')
    if (isOpen() === open) return
    if (open) {
      // 聊天里已经有这些话，座位上的气泡就先收掉。
      for (const item of el('fx').querySelectorAll('.fx-say')) item.remove()
      hold()
      fitLog()
    } else
      release = setTimeout(() => {
        held = null
        fitTable()
      }, 450)
    follow = true
    el('feed').scrollTop = 0
    el('latest').hidden = true
    // 展开后会多出摸牌、扣血等小字，让原来的几行滑到新位置，不要闪过去。
    const tail = [...el('lines').children].slice(-16)
    const base = () => el('lines').getBoundingClientRect().bottom
    const from = base()
    const old = tail.map((line) => (line.offsetHeight ? from - line.getBoundingClientRect().bottom : null))
    log.classList.toggle('open', open)
    el('grip').setAttribute('aria-expanded', open)
    watchBack(open)
    const to = base()
    tail.forEach((line, i) => {
      if (!line.offsetHeight) return
      if (old[i] === null) return animate(line, [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], 360)
      const shift = to - line.getBoundingClientRect().bottom - old[i]
      if (shift) animate(line, [{ transform: 'translateY(' + shift + 'px)' }, { transform: 'none' }], 360)
    })
    if (!open) {
      if (room.picking) {
        room.picking = false
        controls()
      }
      el('draft').blur()
    }
  }
  el('draft').onfocus = () => toggleLog(true)
  // 按住聊天往上拉就跟着手指长高，往下拉收起；轻点直接展开或收起。
  let tug = null
  function pullStart(event) {
    const grip = event.target.closest('[data-part=grip]')
    // 展开后整条顶栏都能拖；手指从消息列表往下拉，列表已经到顶时也能收起。
    const list = !grip && isOpen()
    if (event.button || (!grip && event.target.closest('textarea,button')) || (list && !(event.pointerType === 'touch' && event.target.closest('[data-part=feed]') && atTop()))) return
    fitLog()
    const log = el('log')
    tug = {
      id: event.pointerId,
      y: event.clientY,
      last: event.clientY,
      time: event.timeStamp,
      speed: 0,
      height: log.offsetHeight,
      moved: false,
      list,
    }
  }
  function pullMove(event) {
    if (!tug || event.pointerId !== tug.id) return
    const log = el('log')
    if (!tug.moved) {
      if (tug.list && event.clientY < tug.y - 3) return void (tug = null)
      if (Math.abs(event.clientY - tug.y) < 6) return
      tug.moved = true
      log.setPointerCapture(tug.id)
      log.classList.add('pulling')
    }
    const dt = event.timeStamp - tug.time
    if (dt > 0) tug.speed = (event.clientY - tug.last) / dt
    tug.last = event.clientY
    tug.time = event.timeStamp
    const tall = parseFloat(log.style.getPropertyValue('--tall'))
    const low = el('slot').offsetHeight
    log.style.height = Math.max(low, Math.min(tall, tug.height + tug.y - event.clientY)) + 'px'
  }
  function pullEnd(event) {
    if (!tug || event.pointerId !== tug.id) return
    const { moved, speed } = tug
    tug = null
    if (!moved) return
    const log = el('log')
    const tall = parseFloat(log.style.getPropertyValue('--tall'))
    const low = el('slot').offsetHeight
    const open = Math.abs(speed) > 0.35 ? speed < 0 : log.offsetHeight > (tall + low) / 2
    log.classList.remove('pulling')
    log.style.height = ''
    toggleLog(open)
    // 拖动结束时浏览器还会补一次点击，别让它又切回去。
    pulledAt = event.timeStamp
  }
  let pulledAt = -1e3
  // 消息列表是倒着排的，滚到顶时 scrollTop 是负的最大值。
  function atTop() {
    const feed = el('feed')
    return feed.scrollHeight - feed.clientHeight + feed.scrollTop < 2
  }
  // 列表到顶还往下拉时，别让浏览器接管成滚动。
  let touchY = 0
  el('feed').addEventListener('touchstart', (event) => (touchY = event.touches[0].clientY), { passive: true })
  el('feed').addEventListener('touchmove', (event) => {
    if (isOpen() && tug?.list && event.cancelable && (tug.moved || event.touches[0].clientY > touchY)) event.preventDefault()
  }, { passive: false })
  // 聊天展开时，点外面任何地方都只负责收起，不会顺手出牌或选人。
  let hushed = -1e3
  panel.addEventListener('pointerdown', (event) => {
    if (!isOpen() || event.target.closest('[data-part=log],.duel-head button,dialog')) return
    event.preventDefault()
    event.stopPropagation()
    hushed = event.timeStamp
    toggleLog(false)
  }, true)
  panel.addEventListener('click', (event) => {
    if (event.detail && event.timeStamp - hushed < 700) {
      hushed = -1e3
      event.preventDefault()
      event.stopPropagation()
    }
  }, true)
  // 轮到自己出牌或回应时，聊天自动收成小条；没发出去的字留在输入框里。
  let yielded = null
  function yieldTable() {
    const step = room.pending ? (room.pending.id ?? room.pending) : (room.playPhase && !room.busy && !room.ended && hero()?.playerid === room.turn ? 'play' + room.round : null)
    if (step === yielded) return
    yielded = step
    if (step && isOpen()) queueMicrotask(() => isOpen() && toggleLog(false))
  }
  // 手机的返回手势先收聊天，不退出牌桌。
  let unwatch = null
  function watchBack(on) {
    const win = pane.ownerDocument.defaultView
    if (!on) {
      const stop = unwatch
      unwatch = null
      return stop?.()
    }
    if (unwatch) return
    if (win.CloseWatcher) {
      const watcher = new win.CloseWatcher()
      watcher.onclose = () => {
        unwatch = null
        toggleLog(false)
      }
      unwatch = () => watcher.destroy()
      return
    }
    if (!win.matchMedia('(pointer: coarse)').matches) return
    win.history.pushState({ ...win.history.state, duelChat: true }, '')
    const back = (event) => {
      win.removeEventListener('popstate', back, true)
      event.stopImmediatePropagation()
      if (!unwatch) return
      unwatch = null
      toggleLog(false)
    }
    win.addEventListener('popstate', back, true)
    unwatch = () => {
      if (win.history.state?.duelChat) win.history.back()
      else win.removeEventListener('popstate', back, true)
    }
  }
  // 只看不选的弹窗，点外面就关。
  panel.addEventListener('click', (event) => {
    const dialog = event.target
    if (dialog.localName !== 'dialog' || !['menu', 'guide', 'seat', 'record', 'roles', 'look'].includes(dialog.dataset.part)) return
    const r = dialog.getBoundingClientRect()
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close()
  })
  el('log').addEventListener('pointerdown', pullStart)
  panel.addEventListener('pointermove', pullMove)
  panel.addEventListener('pointerup', pullEnd)
  panel.addEventListener('pointercancel', pullEnd)
  el('grip').onclick = (event) => {
    if (event.timeStamp - pulledAt > 300) toggleLog(!isOpen())
  }
  el('feed').onclick = (event) => {
    if (event.timeStamp - pulledAt > 300 && !event.target.closest('button')) toggleLog(true)
  }
  el('menuOpen').onclick = () => el('menu').showModal()
  el('close').onclick = () => el('guide').close()
  return { open, close, destroy }
}
