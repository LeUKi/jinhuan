// SPDX-License-Identifier: GPL-3.0-only
// 牌局规则：不碰界面，单机时在浏览器里跑，联机时在服务器上跑，两边用同一份。
// 每个座位只能通过 view() 拿到自己该看的内容，通过 act() 提交操作。
import { standard } from './chat-duel-standard.js'

export const { names, deck, color } = standard
export const help = {
  wugu: '按座次依次从亮出的牌中挑选一张。',
  lebu: '贴在对方面前。轮到他时翻一张牌，不是红桃，这回合就不能出牌。',
  shandian: '贴在自己面前。每次轮到谁就翻一张牌，黑桃 2 至 9 受 3 点伤害，否则传给下家。',
  chitu: '进攻坐骑 · 你到其他人的距离减一。',
  dawan: '进攻坐骑 · 你到其他人的距离减一。',
  zixin: '进攻坐骑 · 你到其他人的距离减一。',
  jueying: '防御坐骑 · 其他人到你的距离加一。',
  dilu: '防御坐骑 · 其他人到你的距离加一。',
  zhuahuang: '防御坐骑 · 其他人到你的距离加一。',
  bingliang: '贴在身边一个人面前。轮到他时翻一张牌，不是梅花，这回合就不能摸牌。',
  cixiong: '武器 · 攻击范围 2。杀异性目标时，其弃一张手牌，否则你摸一张。',
  qinglong: '武器 · 攻击范围 3。杀被闪后可再出一张杀。',
  zhangba: '武器 · 攻击范围 3。可将两张手牌当杀使用或打出。',
  guanshi: '武器 · 攻击范围 3。杀被闪后可弃两张牌令此杀仍造成伤害。',
  fangtian: '武器 · 攻击范围 4。若此杀使用了全部手牌，可额外指定至多两名目标。',
  qilin: '武器 · 攻击范围 5。杀造成伤害时可弃置目标一张坐骑。',
  hanbing: '武器 · 攻击范围 2。杀造成伤害时可改为弃置目标两张牌。',
  jiedao: '让一个有武器的人对你指定的人出杀，他不出，武器就归你。',
  muniu: '宝物 · 出牌阶段限一次，将一张手牌扣于木牛下，然后可将木牛移动给其他角色。木牛下的牌可当手牌使用或打出。',
  jiu: '每回合限一次，本回合下一张杀伤害 +1。濒死时可当桃自救。',
  huogong: '对方亮出一张手牌，你弃一张同花色的手牌，就能让他受 1 点火焰伤害。',
  tiesuo: '给至多两个人连上锁链，已经连着的就解开。连着的人里有一个受到火焰或雷电伤害，其他人跟着受伤。也可以重铸，弃掉它换一张牌。',
  guding: '武器 · 攻击范围 2。杀无手牌角色时伤害 +1。',
  zhuque: '武器 · 攻击范围 4。普通杀可改为火杀。',
  tengjia: '防具 · 南蛮、万箭和普通杀无效，火焰伤害 +1。',
  baiyin: '防具 · 伤害大于 1 时改为 1 点。失去后回复 1 点体力。',
  hualiu: '防御坐骑 · 其他人到你的距离加一。',
  huosha: '和杀一样，造成的是火焰伤害，会顺着铁索传开。',
  leisha: '和杀一样，造成的是雷电伤害，会顺着铁索传开。',
  sha: '指定攻击范围内一人出闪，否则受到 1 点伤害。每回合限一次。',
  shan: '响应杀或万箭齐发，抵消伤害。',
  tao: '橘（桃） · 自己回复 1 点体力。有人濒死时，也可以用来救人。',
  juedou: '对方先出杀，然后你们轮流出杀，先出不了的人受到 1 点伤害。',
  nanman: '其他人分别出杀，否则受到 1 点伤害。',
  wanjian: '其他人分别出闪，否则受到 1 点伤害。',
  taoyuan: '场上每位受伤的玩家回复 1 点体力。',
  wuzhong: '从牌堆摸两张牌。',
  shunshou: '拿走身边一个人的一张牌，装备、判定牌或看不见的手牌都行。',
  guohe: '弃掉对方一张牌，装备、判定牌或看不见的手牌都行。',
  wuxie: '抵消一张锦囊对一名角色的效果，也能抵消另一张【无懈可击】。',
  renwang: '防具 · 黑色杀无效。',
  bagua: '防具 · 需要闪时自动判定，红色视为出闪。',
  zhuge: '武器 · 本回合出杀不限次数。',
  qinggang: '武器 · 出杀时无视目标防具。',
}
export const equipmentSlots = ['weapon', 'armor', 'offense', 'defense', 'treasure']
export const weaponRange = {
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
export const shaNames = ['sha', 'huosha', 'leisha']
export function equipment(p) {
  return equipmentSlots.map((k) => p[k]).filter(Boolean)
}
export const slots = {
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
export const suits = { spade: '♠', heart: '♥', diamond: '♦', club: '♣' }
export const basics = ['sha', 'huosha', 'leisha', 'shan', 'tao', 'jiu']
export const tricks = [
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
export const delayed = ['lebu', 'shandian', 'bingliang']
export const atlas = [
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
  // 强将：开局时打开「强将」才会出现在候选里。base 是普通版的武将，没有自己的原画时先借他的。
  {name:"神关羽",pack:"强将",group:"神",sex:"男",hp:5,lord:false,strong:true,base:"关羽",skills:[{name:"武神",info:"锁定技，①你的红桃手牌均视为【杀】。②你使用红桃【杀】无距离和次数限制且不可被响应。"},{name:"武魂",info:"锁定技，当你受到伤害后，伤害来源获得X个“梦魇”标记（X为伤害点数）。当你死亡时，你选择一名“梦魇”标记数量最多的其他角色。该角色进行判定：若判定结果不为【桃】或【桃园结义】，则该角色死亡。"}]},
  {name:"神吕蒙",pack:"强将",group:"神",sex:"男",hp:3,lord:false,strong:true,base:"吕蒙",skills:[{name:"涉猎",info:"摸牌阶段，你可以改为从牌堆顶亮出五张牌，然后获得不同花色的牌各一张。"},{name:"攻心",info:"出牌阶段限一次，你可以观看一名其他角色的手牌，并可以展示其中一张红桃牌，然后将其弃置或置于牌堆顶。"}]},
  {name:"神周瑜",pack:"强将",group:"神",sex:"男",hp:4,lord:false,strong:true,base:"周瑜",skills:[{name:"业炎",info:"限定技，出牌阶段，你可以对一至三名角色造成至多共3点火焰伤害。若你将对一名角色分配2点或更多的火焰伤害，你须先弃置四张不同花色的手牌再失去3点体力。"},{name:"琴音",info:"弃牌阶段结束时，若你于此阶段内弃置过两张或更多的牌，则你可以选择一项：1.令所有角色各回复1点体力；2.令所有角色各失去1点体力。"}]},
  {name:"神诸葛亮",pack:"强将",group:"神",sex:"男",hp:3,lord:false,strong:true,base:"诸葛亮",skills:[{name:"七星",info:"游戏开始时，你将牌堆顶的七张牌置于你的武将牌上，称之为“星”。然后和每个摸牌阶段结束后，你可用任意数量的手牌等量交换这些“星”。"},{name:"狂风",info:"结束阶段，你可以弃置一张“星”并指定一名角色：直到你的下回合开始，该角色受到火焰伤害时，此伤害+1。"},{name:"大雾",info:"结束阶段，你可以弃置X张“星”并指定等量的角色：直到你的下回合开始，当这些角色受到非雷电伤害时，防止此伤害。"}]},
  {name:"神曹操",pack:"强将",group:"神",sex:"男",hp:3,lord:false,strong:true,base:"曹操",skills:[{name:"归心",info:"当你受到1点伤害后，你可以按照你选择的区域优先度随机获得每名其他角色区域里的一张牌，然后你翻面。"},{name:"飞影",info:"锁定技，其他角色计算与你的距离时+1。"}]},
  {name:"神吕布",pack:"强将",group:"神",sex:"男",hp:5,lord:false,strong:true,base:"吕布",skills:[{name:"狂暴",info:"锁定技，游戏开始时，你获得两枚“暴怒”标记；当你造成或受到1点伤害后，你获得1枚“暴怒”标记。"},{name:"无谋",info:"锁定技，当你使用普通锦囊牌时，你选择一项：1.弃置1枚“暴怒”标记；2.失去1点体力。"},{name:"无前",info:"出牌阶段，你可以弃置2枚“暴怒”标记并选择一名本回合内未选择过的其他角色，你获得技能「无双」并令其防具无效直到回合结束。"},{name:"神愤",info:"出牌阶段限一次，你可以弃置6枚“暴怒”标记，对所有其他角色各造成1点伤害。然后这些角色先各弃置其装备区里的牌，再各弃置四张手牌。最后你将你的武将牌翻面。"}]},
  {name:"神赵云",pack:"强将",group:"神",sex:"男",hp:2,lord:false,strong:true,base:"赵云",skills:[{name:"绝境",info:"锁定技，①你的手牌上限+2。②当你进入或脱离濒死状态时，你摸一张牌。"},{name:"龙魂",info:"你可以将同花色的一至两张牌按下列规则使用或打出：红桃当【桃】，方块当【火杀】，梅花当【闪】，黑桃当【无懈可击】。若你以此法转化了两张：红色牌，则此牌回复值或伤害值+1；黑色牌，则你弃置当前回合角色一张牌。"}]},
  {name:"神司马懿",pack:"强将",group:"神",sex:"男",hp:4,lord:false,strong:true,base:"司马懿",skills:[{name:"忍戒",info:"锁定技，当你受到1点伤害后，你获得一枚“忍”标记；当你于弃牌阶段内弃置牌后，你获得等量的“忍”标记。"},{name:"拜印",info:"觉醒技，准备阶段开始时，若你的“忍”标记数不小于4，你减1点体力上限，然后获得「极略」。"},{name:"连破",info:"一名角色的回合结束时，若你本回合内杀死过角色，则你可以进行一个额外的回合。"}]},
  {name:"势魏延",pack:"强将",group:"蜀",sex:"男",hp:4,lord:false,strong:true,base:"魏延",skills:[{name:"忠傲",info:"使命技，①游戏开始时，你获得「狂骨·势」。②成功：你杀死一名角色后，「狂骨·势」升级为「狂骨·二级」，然后若「壮誓」的弃牌效果还有剩余，你摸一张牌；若「壮誓」的失去体力效果还有剩余，你回复1点体力（体力已满则改为摸一张牌）。③失败：你进入濒死状态，或出牌阶段开始时没有发动「壮誓」，你失去「壮誓」并获得「困奋」。"},{name:"壮誓",info:"出牌阶段开始时，你可以执行任意项：1.弃置任意张手牌，令你此阶段使用的前等量张牌无距离限制且不可被响应；2.失去任意点体力，令你此阶段使用的前等量张牌不计入次数限制。"},{name:"饮战",info:"锁定技，你使用【杀】对一名角色造成伤害时，若：1.你的体力值小于等于其，此伤害+1；2.你的手牌数小于等于其，你于此【杀】结算结束后弃置其一张牌。两项都满足，你回复1点体力，并获得弃置的牌。"}]},
]
export const packs = [...new Set(atlas.map((info) => info.pack))]
export const playable = atlas
// 不印在武将牌上、打着打着才得到的技能。
export const gained = [
  // 斗地主里地主多出的两个技能，不会被别的技能夺走。
  { name: '飞扬', fixed: true, info: '判定阶段开始时，若你的判定区有牌，则你可以弃置两张牌，然后弃置你判定区的所有牌。' },
  { name: '跋扈', fixed: true, info: '锁定技，准备阶段开始时，你摸一张牌。出牌阶段，你可以多使用一张【杀】。' },
  { name: '急袭', info: '你可以将一张“田”当【顺手牵羊】使用。' },
  { name: '极略', info: '一名角色的判定牌生效前，你可以弃1枚“忍”标记，打出一张牌代替之；当你受到伤害后，你可以弃1枚“忍”标记并发动「放逐」；当你使用锦囊牌时，你可以弃1枚“忍”标记并摸一张牌，若为基本牌，你可以弃置之并令本回合手牌上限+1；出牌阶段限一次，你可以弃1枚“忍”标记并发动「制衡」，若弃置了所有手牌则多摸一张；出牌阶段，你可以弃1枚“忍”标记并获得「完杀」直到回合结束。' },
  { name: '狂骨·势', info: '你对距离1以内的一名角色造成伤害后，可以选择一项：1.回复1点体力；2.摸一张牌。' },
  { name: '狂骨·二级', info: '你对距离1以内的一名角色造成伤害后，可以选择一项：1.回复1点体力；2.摸一张牌；3.两项都执行，然后弃置一张牌，并令你此阶段使用【杀】的次数+1。' },
  { name: '困奋', info: '锁定技，结束阶段，你失去1点体力，然后摸两张牌。' },
  { name: '缠怨', info: '锁定技。你不能质疑「蛊惑」。当你的体力值为1时，你的其他技能失效。' },
  // 觉醒后得到的是这三个技能的界限突破版，和原版写法不同，单独列出来。
  { name: '界观星', info: '准备阶段，你可以观看牌堆顶的五张牌（存活角色小于4时改为三张），并将其以任意顺序置于牌堆顶或牌堆底，若你此次将观看的牌都置于牌堆底，则你可以在结束阶段再次发动此技能。' },
  { name: '界英姿', info: '锁定技，摸牌阶段摸牌时，你额外摸一张牌；你的手牌上限为你的体力上限。' },
  { name: '界激将', info: '主公技。①当你需要使用或打出【杀】时，你可以令其他蜀势力角色依次选择是否打出一张【杀】。若有角色响应，则你视为使用或打出了此【杀】。②每回合限一次。当有蜀势力角色于回合外使用或打出【杀】时，其可以令你摸一张牌。' },
]
export const lordSkills = new Set(['护驾', '激将', '救援', '黄天', '血裔', '颂威', '暴虐', '若愚', '制霸', '界激将'])
// 左慈不能声明限定技、觉醒技和主公技；周泰按规则来源也不进化身牌。
export const morphable = (info) => info.skills.filter((skill) => !/^(限定技|觉醒技|主公技)/.test(skill.info))
export const morphNames = playable.filter((info) => !info.strong).map((info) => info.name).filter((name) => !['左慈', '周泰', '于吉'].includes(name) && morphable(heroByName(name)).length)
// 电脑玩左慈时的偏好：回合开始挑能进攻和攒牌的，回合结束挑能防守的。
export const morphRank = {
  in: ['制衡', '英姿', '集智', '仁德', '再起', '洛神', '观星', '反间', '烈弓', '铁骑', '无双', '咆哮', '离间', '强袭', '驱虎', '突袭', '好施', '双雄', '鞬出', '神速', '奇袭', '武圣', '苦肉', '青囊', '挑衅'],
  out: ['闭月', '据守', '遗计', '节命', '天香', '八阵', '奸雄', '反馈', '刚烈', '倾国', '龙胆', '雷击', '流离', '享乐', '帷幕', '急救', '屯田', '空城', '悲歌', '放逐', '连营'],
}
export const multi = ['wugu', 'taoyuan', 'nanman', 'wanjian']
export const targeted = ['lebu', 'bingliang', 'sha', 'huosha', 'leisha', 'juedou', 'shunshou', 'guohe', 'huogong', 'jiedao', 'tiesuo']
export const hostile = targeted.filter((name) => name !== 'tiesuo')
export function heroByName(name) {
  return atlas.find((info) => info.name === name)
}
// 各人数的身份配置。
export const identities = {
  2: ['主公', '反贼'],
  3: ['主公', '反贼', '内奸'],
  4: ['主公', '忠臣', '反贼', '内奸'],
  5: ['主公', '忠臣', '反贼', '反贼', '内奸'],
  6: ['主公', '忠臣', '反贼', '反贼', '反贼', '内奸'],
  7: ['主公', '忠臣', '忠臣', '反贼', '反贼', '反贼', '内奸'],
  8: ['主公', '忠臣', '忠臣', '反贼', '反贼', '反贼', '反贼', '内奸'],
}
// 组队时能选的队伍。怎么分由玩家自己商量，两边人数不用一样。
export const teamNames = ['红队', '蓝队', '绿队', '黄队']
export const goals = {
  主公: '消灭所有反贼和内奸',
  忠臣: '保护主公，消灭反贼和内奸',
  反贼: '击败主公',
  内奸: '先清掉其他人，最后击败主公',
  地主: '击败两个农民',
  农民: '和另一个农民联手击败地主',
  ...Object.fromEntries(teamNames.map((name) => [name, '和队友一起打到场上只剩自己这一队'])),
}
// 每一步给真人多少秒。
export const limits = { hero: 45, play: 45, respond: 18, quiet: 9, other: 25 }
export const limitOf = (pending) => limits[pending.quiet ? 'quiet' : pending.respond ? 'respond' : pending.kind] || limits.other
// 可重放的随机数：同一个种子永远得到同一串。
export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
// 界面要显示花色点数时用。
export function face(card) {
  if (!card.suit) return ''
  return suits[card.suit] + ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[card.rank] || card.rank)
}

// seats：[{ name, human, role, want, skin, team }]，role 不填就在开局时选将，want 一定会出现在他的候选里。
// mode：'team' 按 seats 里的 team 分队，打到只剩一队；'landlord' 是三人斗地主。两种玩法里身份都公开。
// strong 打开后，每个人的候选里至少有一名强将。
// 不传 seats 时只提供规则查询，界面用它判断哪些牌能用、能打谁。
export function createDuel({ seats = [], identity = false, mode = '', roles = [], choices = 5, strong = false, random = Math.random, sleep = (ms) => new Promise((done) => setTimeout(done, ms)), onChange = () => {} } = {}) {
  if (mode === 'landlord' && seats.length !== 3) throw Error('斗D主要三个人')
  if (mode) identity = false
  let room = {
    identity,
    mode,
    players: [],
    pile: [],
    discard: [],
    log: [],
    seq: 0,
    step: 0,
    asked: 0,
    laid: 0,
    round: 0,
    turn: 0,
    next: 0,
    queue: [],
    phase: 'hero',
    playPhase: false,
    ended: false,
    result: null,
    action: null,
    table: [],
    stance: {},
  }
  const flush = () => onChange()
  room.players = seats.map(createPlayer)
  function shuffle(cards) {
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[cards[i], cards[j]] = [cards[j], cards[i]]
    }
    return cards
  }
  function sample(items) {
    return items[Math.floor(random() * items.length)]
  }
  const nothing = { no: 0, suit: 'spade', rank: 1, name: 'sha' }
  function pull() {
    if (!room.pile.length && room.discard.length) {
      room.pile = shuffle(room.discard.splice(0))
      note('弃牌堆重新洗入牌库')
    }
    // 牌全在大家手里，一张都摸不出来：按平局收场。
    if (!room.pile.length && !room.ended) end([], '牌都摸完了，平局')
    return room.pile.pop() || nothing
  }
  // 记录里既有文字也有动效，按序号往后加。看的人记住自己看到哪一条，断线回来接着要。
  function say(msg) {
    if (msg.from) msg.hp = msg.from.hp
    room.log.push({ seq: ++room.seq, ...msg })
    if (room.log.length > 900) room.log.splice(0, 300)
  }
  function emit(fx, data) {
    say({ fx, ...data })
  }
  function note(text) {
    say({ text })
  }
  // 只有这个人看得到的话。
  function whisper(player, text) {
    say({ text, only: [player.playerid] })
  }
  // 发动技能：写进记录，并在座位上亮出技能名。
  function cast(player, skill, text = '') {
    note(player.name + ' 发动「' + skill + '」' + text)
    emit('flash', { player, text: skill })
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
    if (player.human || player.dead || room.ended) return
    const now = Date.now()
    if (now - chatted < 4000 || Math.random() > chance) return
    chatted = now
    // 闲聊不占用牌局的随机数，重放时才不会错位。
    const lines = chatter[kind].filter((line) => line !== player.said)
    player.said = lines[Math.floor(Math.random() * lines.length)]
    speak(player, player.said)
  }
  function speak(player, text) {
    say({ from: player, text, talk: true })
  }
  // 单机时桌上的电脑群友会接话：被点名的一定回，没点名时偶尔有人搭腔。
  function heckle(seat, text) {
    const from = room.players[seat]
    speak(from, text)
    flush()
    const crowd = others(from).filter((p) => !p.human)
    const named = crowd.find((p) => text.includes('@' + p.name))
    const next = named || crowd[Math.floor(Math.random() * crowd.length)]
    if (!next) return
    setTimeout(() => {
      if (named) chatted = 0
      banter(next, 'reply', named ? 1 : 0.7)
      flush()
    }, 1100)
  }
  // 当前是谁在对谁出手，座位据此亮起。
  function announce(from = null, targets = []) {
    room.action = { from, targets }
  }
  // 留出看清楚的时间。桌上没有活着的真人时加快。
  function pause(ms) {
    room.step++
    flush()
    return sleep(room.players.some((p) => p.human && !p.dead) ? ms : ms / 3)
  }
  function steered(player) {
    return player.human && !player.auto
  }
  function brief() {
    return { lent: [], stripped: false, sure: 0, loose: 0, extra: 0, roomy: 0, slain: false }
  }
  function createPlayer({ name, role, human = false, want = '', skin = '', team = 0 }, playerid) {
    const player = {
      name,
      role: '',
      playerid,
      human,
      auto: false,
      // 稳赚的技能默认自动发动；打开后每次先问一声。
      wary: false,
      // 开局前点名想玩的武将，和自己选的卡面。
      want,
      skin,
      quitting: false,
      pending: null,
      sex: 'male',
      group: '',
      hp: 0,
      maxHp: 0,
      skills: [],
      identity: mode === 'team' ? teamNames[team] || teamNames[0] : '',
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
      // 神诸葛亮的星，和几种标记：暴怒、忍、梦魇。gale、fog 记着狂风和大雾是谁给的。
      stars: [],
      marks: { nu: 0, ren: 0, yan: 0 },
      gale: [],
      fog: [],
      // 只到回合结束的技能和效果：借来的技能、防具无效、壮誓剩下的张数、多出杀的次数、多留手牌的张数。
      ...brief(),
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
          if (card !== nothing) this.hand.push(card)
        }
      },
      isDamaged() {
        return this.hp < this.maxHp
      },
    }
    if (role) become(player, role)
    return player
  }
  // 定下武将。五人以上的身份场，主公多一点体力上限。
  function become(player, role) {
    const info = heroByName(role)
    player.role = role
    player.sex = info.sex === '女' ? 'female' : 'male'
    player.group = info.group
    player.hp = player.maxHp = info.hp + Number((player.identity === '主公' && room.players.length > 4) || player.identity === '地主')
    player.skills = info.skills.slice()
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
      Boolean(player?.skills.some((skill) => skill.name === name) || player?.lent.includes(name)) &&
      !(player.hp === 1 && name !== '缠怨' && player.skills.some((skill) => skill.name === '缠怨')) &&
      (!lordSkills.has(name) || player.identity === '主公')
    )
  }
  function grant(player, name) {
    if (player.skills.some((skill) => skill.name === name)) return
    player.skills.push([...gained, ...atlas.flatMap((h) => h.skills)].find((skill) => skill.name === name))
  }
  // ---- 牌的归属。所有失去牌的地方都走 shed，装备、连营、屯田等后续只在这里处理。
  function handOf(player) {
    return player.hand.concat(player.cargo)
  }
  function ownOf(player) {
    return player.hand.concat(equipment(player))
  }
  // 能拿来使用或打出的牌。木牛流马下的牌算在内，但不能拿去付代价，也不算手牌数。
  function usable(player) {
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
        await recover(player)
      }
      if (has(player, '枭姬') && (await willing(player, '枭姬', '摸两张牌'))) {
        player.draw(2)
        cast(player, '枭姬', '，摸两张牌')
      }
    }
    if (hand || gear.length) await parted(player, hand && !player.hand.length)
  }
  // 失去手牌或装备之后的技能。emptied 表示失去的是最后的手牌。
  async function parted(player, emptied) {
    if (emptied && has(player, '连营') && (await willing(player, '连营', '摸一张牌'))) {
      player.draw(1)
      cast(player, '连营', '，摸一张牌')
    }
    if (has(player, '屯田') && player.playerid !== room.turn && !room.ended && (await willing(player, '屯田', '判定，不是红桃就当作“田”')))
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
    // 武神：红桃手牌只能当【杀】。
    const holy = held && suit === 'heart' && has(player, '武神')
    const out = holy ? [{ name: 'sha', skill: card.name === 'sha' ? '' : '武神' }] : held ? [{ name: card.name, skill: '' }] : []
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
    add('龙魂', souls[suit], true)
    add('急救', 'tao', tone === 'red' && player.playerid !== room.turn)
    return out
  }
  const souls = { heart: 'tao', diamond: 'huosha', club: 'shan', spade: 'wuxie' }
  // 龙魂：同花色的两张牌一起用。返回能凑成一对的牌。
  function twins(player, type) {
    if (!has(player, '龙魂')) return []
    const pool = usable(player).filter((card) => souls[suitOf(player, card)] === (type === 'sha' ? 'huosha' : type))
    return pool.length > 1 ? pool : []
  }
  const twinWay = (player, type) => ['twin', '龙魂 · 两张 ' + suits[suitOf(player, twins(player, type)[0])] + ' 当【' + names[type === 'sha' ? 'huosha' : type] + '】']
  async function pickTwins(player, type, skip) {
    const cards = await chooseCards(player, { label: '龙魂 · 选两张同花色的牌', cards: twins(player, type), min: 2, skip })
    return cards.length < 2 ? null : Object.assign(make(player, cards, type === 'sha' ? 'huosha' : type, '龙魂'), { twin: true })
  }
  // 武神的红桃【杀】：不限距离和次数，也不能被响应。
  const holySha = (player, play) => isSha(play) && play.suit === 'heart' && has(player, '武神')
  // 用掉一张牌时，记下它能不能被响应、算不算次数。
  function spend(player, play) {
    if (holySha(player, play)) play.sure = play.loose = true
    if (!room.playPhase || player.playerid !== room.turn) return
    if (player.sure > 0) {
      player.sure--
      play.sure = true
    }
    if (player.loose > 0) {
      player.loose--
      play.loose = true
    }
  }
  // 出牌阶段能怎么用这张牌。
  function uses(player, card) {
    return forms(player, card)
      .map(({ name, skill }) => make(player, [card], name, skill))
      .filter((play) => legal(player, play))
  }
  function shaLimit(player) {
    if (player.weapon?.name === 'zhuge' || has(player, '咆哮')) return Infinity
    return 1 + (player.tianyi === 'win' ? 1 : 0) + (player.qimou || 0) + player.extra + Number(has(player, '跋扈'))
  }
  function legal(player, play) {
    if (player.dead || room.ended) return false
    const { name } = play
    if (name === 'shan' || name === 'wuxie') return false
    if (isSha(play) && (player.tianyi === 'lose' || (player.attacks >= shaLimit(player) && !player.loose && !holySha(player, play)))) return false
    if (name === 'tao') return player.isDamaged()
    if (name === 'jiu') return !player.used.jiu || player.loose > 0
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
        Number(!!target.defense) +
        Number(has(target, '飞影')) -
        Number(!!horse) -
        Number(has(player, '马术')) -
        player.fields.filter((c) => !play?.raws.includes(c)).length * Number(has(player, '屯田')) -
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
    if (player === target) return name === 'tiesuo' || (name === 'huogong' && player.hand.some((c) => !play.raws.includes(c)))
    if (has(target, '空城') && !target.hand.length && (isSha(play) || name === 'juedou')) return false
    if (has(target, '谦逊') && ['shunshou', 'lebu'].includes(name)) return false
    const distance = distanceTo(player, target, play)
    if (player.sure > 0) far = true
    if (isSha(play))
      return (
        far ||
        holySha(player, play) ||
        player.tianyi === 'win' ||
        distance <= attackRange(player, play) ||
        (has(player, '烈弓') && distance <= play.rank)
      )
    const close = far || distance <= 1 || has(player, '奇才')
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
  // ---- 选择。真人等他自己选，电脑和托管走 ai 回调。返回空表示不发动。
  function ask(player, pending, ai) {
    if (!steered(player)) return Promise.resolve(ai())
    room.step++
    return new Promise((resolve) => {
      const id = ++room.asked
      player.pending = {
        id, ...pending, ai,
        done(value) {
          if (player.pending?.id !== id) return
          player.pending = null
          pending.settled?.(value)
          resolve(value)
        },
      }
      flush()
    })
  }
  // 时间到：能放弃就放弃，不能放弃就替他选一个。
  function expire(player) {
    const { pending } = player
    if (!pending) return
    pending.done(pending.fallback ?? (pending.skip ? null : pending.ai()))
  }
  // 托管：之后都由电脑替他打，正在等他的那一步也马上替他选。
  function setAuto(player, on) {
    if (player.auto === on || room.ended || (!on && player.quitting)) return
    player.auto = on
    note(player.name + (on ? ' 由电脑托管' : ' 回来自己打了'))
    if (on && player.pending) player.pending.done(player.pending.ai())
    flush()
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
    const auto = () => (ai ? ai() : cheapest(cards, min)) || []
    return (await ask(player, { kind: 'cards', label, choices: cards, min, max, skip, verb, fallback: skip ? null : cheapest(cards, min) }, auto)) || []
  }
  async function choosePlayer(player, { label, options, skip = '不发动', gift, ai }) {
    if (!options.length) return null
    return ask(player, { kind: 'players', label, choices: options, skip, gift }, () => (ai ? ai() : bestFoe(player, options)) || (skip ? null : options[0]))
  }
  async function chooseOption(player, { label, options, skip = '不发动', ai }) {
    return ask(player, { kind: 'options', label, choices: options, skip, fallback: skip ? null : options[0][0] }, ai)
  }
  async function confirm(player, label, ai = true) {
    return Boolean(await chooseOption(player, { label, options: [[true, '发动']], ai: () => ai }))
  }
  // 可以不发动、但几乎总是划算的技能：默认直接发动，本人关掉自动发动后才逐次问。
  async function willing(player, name, gain) {
    return !player.wary || !steered(player) || confirm(player, name + ' · ' + gain + '？')
  }
  function setWary(player, on) {
    player.wary = on
    flush()
  }
  // 从摆开的牌里挑一张。groups 的每组是 [区域名, 牌, 是否暗选]；looks 里的只给看，不能选。
  function pickCard(player, label, groups, verb, skip = null, ai, looks) {
    const shown = groups.filter(([, cards]) => cards.length)
    return ask(player, { kind: 'pick', label, groups: shown, choices: shown.flatMap(([, cards]) => cards), verb, skip, looks: looks?.filter(([, cards]) => cards.length) }, ai)
  }
  // ---- 响应：闪、杀、桃、无懈可击。
  function answers(player, type, victim) {
    const out = []
    for (const card of usable(player)) {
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
  // 能替主公出【杀】的人。
  function rally(player) {
    return has(player, '激将') || has(player, '界激将') ? orderedAfter(player).filter((p) => p.group === '蜀') : []
  }
  async function respond(player, type, { label, victim, helping = false, skip = '放弃', eager = true } = {}) {
    if (player.dead || room.ended) return null
    const options = answers(player, type, victim)
    const pair = type === 'sha' && canPair(player)
    const call = helping ? '' : type === 'shan' && has(player, '护驾') ? '护驾' : type === 'sha' && rally(player).length ? '激将' : ''
    const bluff = canBluff(player)
    const helpers = call === '护驾' ? orderedAfter(player).filter((p) => p.group === '魏') : call ? rally(player) : []
    if (!options.length && !pair && !helpers.length && !bluff) {
      // 真人没有牌可出时也停一下，免得别人从快慢看出他手里有没有。
      if (steered(player) && handOf(player).length && !helping) await pause(700)
      return null
    }
    const extras = []
    if (pair) extras.push(['pair', '丈八蛇矛 · 两张当杀'])
    if (helpers.length) extras.push(['call', call])
    if (twins(player, type).length) extras.push(twinWay(player, type))
    if (bluff) extras.push(bluffWay(type))
    // 电脑只在一张不够救自己，或者牌多又能拆对手时才用两张。
    const pairUp = () => twins(player, type).length && (type === 'tao' ? victim === player && victim.hp < 0 : type === 'shan' && player.hand.length > 3 && hostility(player, room.players[room.turn]) > 0)
    let choice = await ask(
      player,
      {
        kind: 'cards', respond: type, label, choices: options.map((o) => o.card), min: 1, max: 1, skip, extras,
        fallback: type === 'tao' && victim === player && options.length ? [options[0].card] : null,
      },
      () => (eager ? (pairUp() && 'twin') || options[0]?.card || (helpers.length ? 'call' : pair ? 'pair' : bluff && (type === 'tao' || random() < 0.5) ? 'bluff' : null) : null),
    )
    if (Array.isArray(choice)) [choice] = choice
    if (!choice) return null
    if (choice === 'call') {
      cast(player, call)
      for (const p of helpers) {
        const ask_ = '「' + call + '」· 要替 ' + player.name + ' 打出【' + names[type] + '】吗？'
        const how = { helping: true, eager: hostility(p, player) < 0 }
        const play = type === 'shan' ? await dodge(p, ask_, false, how) : await respond(p, type, { label: ask_, ...how })
        if (play) return play
      }
      return steered(player) && (options.length || pair) ? respond(player, type, { label, victim, helping: true, skip }) : null
    }
    const play = await playOut(player, choice, options, { type, victim, skip })
    return play === 'void' ? respond(player, type, { label, victim, helping, skip, eager }) : play
  }
  // 蛊惑：扣一张手牌，说它是什么就当什么用。别人依次决定信不信，有人质疑就翻开。
  function canBluff(player) {
    return has(player, '蛊惑') && !player.used.bluff && handOf(player).length > 0
  }
  function bluffWay(type) {
    return ['bluff', '蛊惑 · 扣一张手牌当【' + names[type] + '】']
  }
  async function trust(player, play, targets, reply) {
    const [card] = play.raws
    const title = '【' + names[play.name] + '】'
    player.used.bluff = true
    if (!reply) room.table = []
    // 桌上先扣着，翻开前谁都只知道他声明了什么。
    lay({ card: { name: play.name, raws: play.raws, masked: true }, by: player, to: reply ? [] : targets, reply })
    const claim_ = '声明' + (targets.length ? '对 ' + targets.map((p) => p.name).join('、') + ' ' : '') + (reply ? '打出' : '使用') + title
    cast(player, '蛊惑', '，扣下一张牌，' + claim_)
    await shed(player, play.raws, null)
    play.lifted = true
    let doubter = null
    for (const p of circle()) {
      if (p === player || p.dead || has(p, '缠怨')) continue
      const sure = await chooseOption(p, {
        label: player.name + ' 扣着一张牌，' + claim_ + '。你信吗？', options: [[true, '质疑，翻开看看']], skip: '相信',
        ai: () => p.hp > 1 && hostility(p, player) > 0 && random() < (targets.includes(p) ? 0.5 : 0.25),
      })
      if (room.ended) return false
      if (sure) {
        doubter = p
        break
      }
    }
    room.table = room.table.filter((entry) => !entry.card.masked)
    if (!doubter) {
      note('没有人质疑 ' + player.name)
      return true
    }
    emit('flash', { player: doubter, text: '质疑' })
    if (card.name !== play.name) {
      note(doubter.name + ' 质疑成功，翻开是【' + names[card.name] + '】，' + title + '作废')
      return false
    }
    note(doubter.name + ' 质疑失败，真的是' + title)
    grant(doubter, '缠怨')
    cast(doubter, '缠怨', '，不能再质疑，剩 1 点体力时其他技能失效')
    return true
  }
  // 把选好的响应牌打出来。
  async function playOut(player, choice, options, { type, victim, skip } = {}) {
    let play
    if (choice === 'bluff') {
      const [card] = await chooseCards(player, { label: '蛊惑 · 扣下哪张手牌当【' + names[type] + '】？', cards: handOf(player), skip })
      if (!card) return null
      play = make(player, [card], type, '蛊惑')
      const ok = await trust(player, play, victim ? [victim] : [], true)
      room.discard.push(card)
      room.dumped?.push(card)
      if (!ok) return 'void'
    } else if (choice === 'pair') {
      const cards = await chooseCards(player, { label: '丈八蛇矛 · 选两张手牌当【杀】', cards: handOf(player), min: 2, skip })
      if (cards.length < 2) return null
      play = make(player, cards, 'sha', '丈八蛇矛')
    } else if (choice === 'twin') {
      play = await pickTwins(player, type, skip)
      if (!play) return null
    } else {
      const { name, skill } = options.find((o) => o.card === choice)
      play = make(player, [choice], name, skill)
    }
    play.by = player
    if (['wuxie', 'tao', 'jiu'].includes(play.name)) spend(player, play)
    launch(player, play, [], true)
    say({ from: player, card: play, targets: victim ? [victim] : [] })
    if (play.skill) convertNote(player, play, '打出')
    if (isSha(play) && player.playerid === room.turn && room.playPhase) player.slashed = true
    if (!play.lifted) await shed(player, play.raws)
    await pause(380)
    if (isSha(play)) await loyal(player)
    const now = room.players[room.turn]
    if (play.twin && ['shan', 'wuxie'].includes(play.name) && now !== player && !now.dead && ownCount(now)) await takeFrom(player, now, { title: '龙魂' })
    if (play.name === 'shan') {
      banter(player, 'dodge')
      await leiji(player)
    }
    return play
  }
  // 界激将：蜀势力角色在回合外出【杀】时，可以让主公摸一张牌，每回合一次。
  async function loyal(player) {
    const lord = others(player).find((p) => has(p, '界激将'))
    if (!lord || player.group !== '蜀' || player.dead || player.playerid === room.turn || lord.used.loyal || room.ended) return
    if (!(await confirm(player, '激将 · 让 ' + lord.name + ' 摸一张牌？', hostility(player, lord) < 0))) return
    lord.used.loyal = true
    lord.draw(1)
    cast(lord, '激将', '，摸一张牌')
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
      await recover(player)
      await hurt(target, { source: player, nature: 'thunder' })
    } else if (result.suit === 'spade') await hurt(target, { source: player, num: 2, nature: 'thunder' })
  }
  // 需要一张闪。八卦阵和八阵先判定。
  async function dodge(target, label, piercing = false, how = {}) {
    if (target.dead) return false
    const shield = target.stripped ? '' : target.armor?.name === 'bagua' ? '八卦阵' : !target.armor && has(target, '八阵') ? '八阵' : ''
    if (shield && !piercing && (await willing(target, shield, '判定，红色视为出【闪】'))) {
      const result = await judge(target, shield, (c) => color(c) === 'red')
      if (color(result) === 'red') {
        note(target.name + ' 的' + shield + '生效，视为出【闪】')
        banter(target, 'dodge')
        await leiji(target)
        return true
      }
    }
    return respond(target, 'shan', { label, ...how })
  }
  // 任何人都可以对任何锦囊出无懈可击，无懈可击也能被抵消。
  async function nullified(source, play, victim) {
    if (play.sure) return false
    let off = false
    let last = null
    for (;;) {
      // 刚出过无懈的人不会抵消自己；自己用的单体锦囊也不必问自己要不要拦。
      const able = circle().filter(
        (p) => p !== last && (answers(p, 'wuxie').length || canBluff(p)) && !play.mute?.includes(p) && !(p === source && !off && (['wuzhong', 'taoyuan', 'wugu'].includes(play.name) ? victim === p : !multi.includes(play.name))),
      )
      const trick = '【' + names[play.name] + '】'
      const label = (p) => {
        const who = (q) => (q === p ? '你' : q.name)
        return off
          ? trick + '对 ' + who(victim) + ' 的效果要被抵消了，用无懈可击保住它吗？'
          : (source ? who(source) + ' 对 ' : '') + who(victim) + (source ? ' 使用' + trick : ' 的' + trick + '即将生效') + '，要抵消吗？'
      }
      const hit = await race(able, play, label, (p) => wantsNull(p, source, play, victim, off))
      if (!hit) break
      last = hit
      off = !off
      note(off ? trick + '对 ' + victim.name + ' 的效果被抵消' : trick + '重新生效')
      tell(victim, off ? '抵消了' : '重新生效')
      await scheme(hit, play.last)
      if (room.ended || play.last.sure) break
    }
    return off
  }
  // 用锦囊时的技能：集智、极略、无谋。
  async function scheme(player, play) {
    if (!isTrick(play) || stopped(player)) return
    const plain = tricks.includes(play.name)
    if (plain && has(player, '集智') && (await willing(player, '集智', '摸一张牌'))) {
      player.draw(1)
      cast(player, '集智', '，摸一张牌')
    }
    if (!play.viewedAs && has(player, '极略') && player.marks.ren && (await confirm(player, '极略 · 弃 1 枚“忍”，摸一张牌？', player.marks.ren > 2))) {
      player.marks.ren--
      player.draw(1)
      cast(player, '极略', '，摸一张牌')
      const card = player.hand.at(-1)
      if (card && basics.includes(card.name) && (await confirm(player, '极略 · 摸到' + face(card) + '【' + names[card.name] + '】，弃掉它让本回合手牌上限 +1？', false))) {
        await shed(player, [card])
        player.roomy++
      }
    }
    if (plain && has(player, '无谋')) {
      const pay = player.marks.nu > 0 && (await chooseOption(player, {
        label: '无谋 · 选择一项', options: [[true, '弃 1 枚“暴怒”，还剩 ' + (player.marks.nu - 1)], [false, '失去 1 点体力']], skip: null,
        ai: () => !(player.marks.nu > 6 && player.hp > 3),
      }))
      cast(player, '无谋', pay ? '，弃 1 枚“暴怒”' : '')
      if (pay) player.marks.nu--
      else await loseHp(player)
    }
  }
  // 有【无懈可击】的真人同时收到询问，谁先出算谁的，其余人的询问随即收回；没有真人出，再按座次轮到电脑。
  async function race(able, play, label, wants) {
    const group = multi.includes(play.name)
    const humans = able.filter(steered)
    let winner = null
    let choice = null
    if (humans.length) {
      room.step++
      await new Promise((resolve) => {
        let left = humans.length
        for (const p of humans) {
          const options = answers(p, 'wuxie')
          const spec = {
            kind: 'cards', respond: 'wuxie', label: label(p), choices: options.map((o) => o.card), min: 1, max: 1, skip: '不出', quiet: true,
            extras: [...(twins(p, 'wuxie').length ? [twinWay(p, 'wuxie')] : []), ...(canBluff(p) ? [bluffWay('wuxie')] : []), ...(group ? [['mute', '这张牌都不出']] : [])],
          }
          // 有人出了就当场收回别人的询问，同一刻到的第二张不会也算数。
          spec.settled = (value) => {
            if (value === 'mute') {
              ;(play.mute ||= []).push(p)
              value = null
            }
            if (value && !winner) {
              winner = p
              choice = Array.isArray(value) ? value[0] : value
              for (const q of humans) if (q !== p) q.pending?.respond === 'wuxie' && q.pending.done(null)
            }
            if (!--left) resolve()
          }
          void ask(p, spec, () => (wants(p) ? options[0]?.card || 'bluff' : null))
        }
      })
    }
    if (!winner) {
      winner = able.find((p) => !steered(p) && wants(p) && (answers(p, 'wuxie').length || random() < 0.3))
      if (winner) choice = answers(winner, 'wuxie')[0]?.card || 'bluff'
    }
    if (!winner || room.ended) return null
    const out = await playOut(winner, choice, answers(winner, 'wuxie'), { type: 'wuxie' })
    if (out === 'void') return race(able.filter((p) => !p.dead && (answers(p, 'wuxie').length || canBluff(p))), play, label, wants)
    if (out) play.last = out
    return out && winner
  }
  // 电脑要不要出无懈：先看自己盼不盼这张牌生效，再看值不值得花一张。
  function wantsNull(player, source, play, victim, off) {
    if (play.name === 'tiesuo') return false
    const feeling = hostility(player, victim)
    const boon = ['taoyuan', 'wugu', 'wuzhong'].includes(play.name)
    const hope = boon ? -feeling : feeling
    if (off) return hope > 0 && (player === source || (source && hostility(player, source) < 0)) && random() < (player === source ? 0.7 : 0.4)
    if (boon) return hope <= -2 && random() < 0.3
    return player === victim || hope <= -2 || (hope < 0 && ['lebu', 'juedou', 'bingliang'].includes(play.name) && random() < 0.6)
  }
  function lay(entry) {
    // 响应再多，被响应的那张牌也一直留在桌上。
    const [first, ...rest] = room.table
    room.table = [...(first ? [first, ...rest.slice(-1)] : []), { id: ++room.laid, ...entry }]
  }
  // 牌落到桌面正中。响应牌叠在原牌旁边。
  function launch(player, card, targets, reply = false) {
    if (!reply) room.table = []
    lay({ card, by: player, to: reply ? [] : card.victim ? [...targets, card.victim] : targets, reply })
  }
  // 在座位上冒一行字，说清楚一张锦囊的结果。
  function tell(player, text) {
    emit('tell', { player, text })
  }
  function pop(player, delta) {
    emit('pop', { player, delta })
  }
  // 牌从一个人飞到另一个人。只有经手的两个人看得到牌面。
  function fly(card, from, to, open = false) {
    emit('fly', { card, from, to, open })
  }
  // 判定。good 从被判定者的角度说明什么结果有利；keep 返回真值表示牌归他。
  async function judge(player, label, good = () => true, keep = null) {
    let card = pull()
    const view = (c) => ({ ...c, suit: suitOf(player, c) })
    for (const p of circle()) {
      for (const skill of ['鬼才', '鬼道', '极略']) {
        if (!has(p, skill) || (skill === '极略' && !p.marks.ren)) continue
        const pool = skill === '极略' ? usable(p) : skill === '鬼才' ? handOf(p) : usable(p).filter((c) => toneOf(p, c) === 'black')
        const [swap] = await chooseCards(p, {
          label: player.name + ' 的「' + label + '」判定是 ' + face(card) + '，用「' + skill + '」' + (skill === '极略' ? '（弃 1 枚“忍”）' : '') + '换掉它吗？',
          cards: pool,
          skip: '不换',
          ai: () => {
            const wanted = (c) => good(view(c)) === hostility(p, player) < 0
            return wanted(card) ? [] : cheapest(pool.filter((c) => wanted(c) && worth(c) < 7))
          },
        })
        if (!swap) continue
        if (skill === '极略') p.marks.ren--
        await shed(p, [swap], null)
        if (skill === '鬼道') p.hand.push(card)
        else room.discard.push(card)
        card = swap
        cast(p, skill, '，判定牌改为 ' + face(swap))
      }
    }
    const result = view(card)
    note(player.name + ' 的「' + label + '」判定为 ' + face(result))
    lay({ card: { ...result, tone: color(result) }, by: player, to: [], verdict: true })
    await pause(650)
    const kept = !player.dead && keep?.(result)
    if (kept) player[kept === 'fields' ? 'fields' : 'hand'].push(card)
    else if (!player.dead && has(player, '天妒') && (await willing(player, '天妒', '拿走判定牌 ' + face(card)))) {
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
  async function recover(player, count = 1) {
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
    if (card && isSha(card) && source && has(source, '饮战')) {
      const tough = source.hp <= victim.hp
      if (tough) {
        num++
        cast(source, '饮战', '，伤害 +1')
      }
      if (!chained && source.hand.length <= victim.hand.length) (card.quaff ||= []).push({ victim, tough })
    }
    if (victim.fog.length && nature !== 'thunder') {
      note('「大雾」护住了 ' + victim.name + '，防止这次伤害')
      tell(victim, '大雾')
      return false
    }
    if (victim.gale.length && nature === 'fire') {
      num += victim.gale.length
      note('「狂风」使 ' + victim.name + ' 受到的火焰伤害 +' + victim.gale.length)
    }
    piercing ||= victim.stripped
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
    await afterHurt(victim, source, num, card, near, chained)
    if (card && isSha(card) && source) await elegy(victim, source)
    if (spread && !chained)
      for (const p of circle()) {
        if (!p.linked || p.dead) continue
        note('铁索传导到 ' + p.name)
        await hurt(p, { source, num, nature, card, chained: true })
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
        await recover(victim, 1 - victim.hp)
        return
      }
    }
    victim.dying = true
    if (has(victim, '绝境')) {
      victim.draw(1)
      cast(victim, '绝境', '，摸一张牌')
    }
    betray(victim)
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
          eager: p === victim || hostility(p, victim) <= -1,
        })
        if (!play) break
        const extra = play.name === 'tao' && p !== victim && p.group === '吴' && has(victim, '救援')
        if (extra) cast(victim, '救援', '，多回复 1 点')
        await recover(victim, 1 + Number(Boolean(extra)) + Number(!!play.twin && play.name === 'tao'))
      }
      if (victim.hp > 0) break
    }
    victim.dying = false
    if (victim.hp < 1) return die(victim, source)
    if (has(victim, '绝境')) {
      victim.draw(1)
      cast(victim, '绝境', '，摸一张牌')
    }
  }
  async function die(victim, source) {
    victim.dead = true
    victim.hp = 0
    victim.linked = victim.facedown = false
    note(victim.name + ' 已离场 ' + victim.identity)
    const killer = source && source !== victim ? source : null
    emit('fall', { player: victim, killer })
    if (killer && !killer.dead) killer.slain = true
    for (const p of room.players) for (const key of ['gale', 'fog']) p[key] = p[key].filter((seat) => seat !== victim.playerid)
    await nightmare(victim)
    if (room.ended) return
    if (source && source !== victim && !source.dead) {
      banter(source, 'kill', 0.8)
      if (has(victim, '断肠')) {
        source.skills = source.skills.filter((skill) => skill.fixed)
        room.discard.push(...source.wounds.splice(0))
        cast(victim, '断肠', '，' + source.name + ' 失去所有技能')
      }
    }
    // 判定区的牌和木牛流马下的牌不归行殇。
    const cards = ownOf(victim)
    let heir = cards.length && circle().find((p) => has(p, '行殇'))
    if (heir && !(await willing(heir, '行殇', '获得 ' + victim.name + ' 的 ' + cards.length + ' 张牌'))) heir = null
    if (heir) cast(heir, '行殇', '，获得 ' + victim.name + ' 的 ' + cards.length + ' 张牌')
    await shed(victim, cards, heir || 'discard')
    await shed(victim, victim.judge.slice())
    room.discard.push(...victim.cargo.splice(0), ...victim.fields.splice(0), ...victim.wounds.splice(0), ...victim.stars.splice(0))
    await settle(victim, source)
    if (killer && !stopped(killer)) await triumph(killer)
  }
  // 武魂：带走一名“梦魇”最多的人。这局因为他离场已经分出胜负时就不用了。
  async function nightmare(victim) {
    const most = Math.max(0, ...others(victim).map((p) => p.marks.yan))
    if (!has(victim, '武魂') || !most || verdict(victim)) return
    const to = await choosePlayer(victim, { label: '武魂 · 让谁判定？不是【桃】或【桃园结义】就跟你一起离场', options: others(victim).filter((p) => p.marks.yan === most), skip: null })
    if (room.ended || !to) return
    cast(victim, '武魂', '，目标 ' + to.name)
    const safe = (c) => ['tao', 'taoyuan'].includes(c.name)
    if (!safe(await judge(to, '武魂', safe)) && !to.dead) await die(to, null)
  }
  // 忠傲：使命成功或失败，都只结算一次。
  async function triumph(player) {
    if (!has(player, '忠傲') || player.limited.zhongao) return
    player.limited.zhongao = 'done'
    player.skills = player.skills.filter((skill) => skill.name !== '狂骨·势')
    grant(player, '狂骨·二级')
    cast(player, '忠傲', '，使命成功，「狂骨」升级')
    if (player.sure > 0) player.draw(1)
    if (player.loose > 0) {
      if (player.isDamaged()) await recover(player)
      else player.draw(1)
    }
  }
  function betray(player) {
    if (!has(player, '忠傲') || player.limited.zhongao) return
    player.limited.zhongao = 'fail'
    player.skills = player.skills.filter((skill) => skill.name !== '壮誓')
    grant(player, '困奋')
    cast(player, '忠傲', '，使命失败，失去「壮誓」，获得「困奋」')
  }
  function end(winners, text) {
    if (room.ended) return
    room.ended = true
    room.result = { winners: winners.map((p) => p.playerid), text }
    for (const p of room.players) p.pending?.done(null)
    note(text + (room.identity ? ' · ' + room.players.map((p) => p.name + '是' + p.identity).join('，') : ''))
    emit('end', {})
    flush()
  }
  // 这个人离场后这局是不是结束了。返回赢的人和说法，没结束返回空。
  function verdict(dead) {
    const left = alive().filter((p) => p !== dead)
    if (room.mode) {
      // 组队和斗地主：场上只剩一队就结束，这一队离场的人也算赢。
      const side = left[0]?.identity
      return left.every((p) => p.identity === side) && [room.players.filter((p) => p.identity === side), side ? side + '获胜' : '无人生还']
    }
    // 混战打到剩一个人。单机时自己离场就结束。
    if (!room.identity)
      return (left.length < 2 || !left.some((p) => p.human)) && [left.length === 1 ? left : [], left.length === 1 ? left[0].name + ' 活到了最后' : '真人都已离场，本局结束']
    let winner
    if (dead.identity === '主公') winner = left.length === 1 && left[0].identity === '内奸' ? '内奸' : '反贼'
    else if (left.every((p) => ['主公', '忠臣'].includes(p.identity))) winner = '主忠'
    if (!winner) return null
    const side = winner === '主忠' ? ['主公', '忠臣'] : [winner]
    return [room.players.filter((p) => side.includes(p.identity)), winner + '获胜']
  }
  async function settle(dead, killer) {
    if (room.ended) return
    const over = verdict(dead)
    if (over) return end(...over)
    if (room.mode) {
      const mate = room.mode === 'landlord' && dead.identity === '农民' && alive().find((p) => p.identity === '农民')
      if (mate) {
        // 一个农民离场，另一个选摸两张牌或回复 1 点体力。
        const heal = mate.isDamaged() && (await chooseOption(mate, {
          label: dead.name + ' 离场了 · 摸两张牌，还是回复 1 点体力？', options: [['draw', '摸两张牌'], ['heal', '回复 1 点体力']], skip: null,
          ai: () => (mate.hp <= 2 ? 'heal' : 'draw'),
        })) === 'heal'
        if (room.ended || mate.dead) return
        if (heal) await recover(mate)
        else mate.draw(2)
        note(mate.name + ' 的同伴离场，' + (heal ? '回复 1 点体力' : '摸两张牌'))
      }
      return
    }
    if (!room.identity || !killer || killer.dead) return
    if (dead.identity === '反贼') {
      killer.draw(3)
      note(killer.name + ' 击败反贼，摸三张牌')
    } else if (killer.identity === '主公' && dead.identity === '忠臣') {
      note('主公误伤忠臣，弃掉全部手牌和装备')
      await shed(killer, ownOf(killer))
    }
  }
  async function tianxiang(player, source) {
    const [card] = await chooseCards(player, {
      label: '你要受到伤害 · 弃一张红桃手牌发动「天香」转移？',
      cards: player.hand.filter((c) => suitOf(player, c) === 'heart'),
      ai: () => bestFoe(player, others(player)) && cheapest(player.hand.filter((c) => suitOf(player, c) === 'heart')),
    })
    if (!card) return false
    const target = await choosePlayer(player, { label: '天香 · 转移给谁？', options: others(player), skip: '取消', gift: [card] })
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
  async function afterHurt(victim, source, num, card, near, chained) {
    const gone = () => room.ended || victim.dead
    if (source && !source.dead && !room.ended) {
      if (has(source, '狂暴')) source.marks.nu += num
      if (near && (has(source, '狂骨·势') || has(source, '狂骨·二级'))) await marrow(source)
      if (near && has(source, '狂骨'))
        for (let i = 0; i < num; i++) {
          const way = source.isDamaged()
            ? await chooseOption(source, { label: '狂骨 · 选择一项', options: [['heal', '回复 1 点体力'], ['draw', '摸一张牌']], ai: () => 'heal' })
            : (await willing(source, '狂骨', '摸一张牌')) && 'draw'
          if (!way) continue
          cast(source, '狂骨', way === 'heal' ? '' : '，摸一张牌')
          if (way === 'heal') await recover(source)
          else source.draw(1)
        }
      if (has(source, '烈刃') && card && isSha(card) && !chained && !victim.dead && source.hand.length && victim.hand.length &&
        (await confirm(source, '烈刃 · 与 ' + victim.name + ' 拼点，赢了获得对方一张牌？'))) {
        cast(source, '烈刃')
        if ((await contest(source, victim)).win && ownCount(victim)) await takeFrom(source, victim, { title: '烈刃', steal: true })
      }
      const lord = room.players.find((p) => !p.dead && has(p, '暴虐'))
      if (lord && lord !== source && source.group === '群' && lord.isDamaged() &&
        (await confirm(source, '暴虐 · 判定，黑桃则 ' + lord.name + ' 回复 1 点？', hostility(source, lord) < 0))) {
        cast(lord, '暴虐')
        if ((await judge(source, '暴虐')).suit === 'spade') await recover(lord)
      }
    }
    if (gone()) return
    if (has(victim, '狂暴')) victim.marks.nu += num
    if (has(victim, '忍戒')) victim.marks.ren += num
    if (has(victim, '武魂') && source && !source.dead && source !== victim) {
      source.marks.yan += num
      cast(victim, '武魂', '，' + source.name + ' 有 ' + source.marks.yan + ' 枚“梦魇”')
    }
    if (has(victim, '奸雄') && card?.raws.length && !card.claimed &&
      (await willing(victim, '奸雄', '获得' + card.raws.map((c) => '【' + names[c.name] + '】').join(''))) && claim(card, victim))
      cast(victim, '奸雄', '，获得' + card.raws.map((c) => '【' + names[c.name] + '】').join(''))
    const foe = source && source !== victim ? source : null
    if (has(victim, '反馈') && foe && !foe.dead && ownCount(foe) && (steered(victim) || hostility(victim, foe) >= 0)) {
      if (await takeFrom(victim, foe, { title: '反馈', steal: true, skip: '不发动' })) emit('flash', { player: victim, text: '反馈' })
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
    if (has(victim, '新生') && (await willing(victim, '新生', '获得 ' + num + ' 张化身牌'))) {
      addMasks(victim, num)
      cast(victim, '新生', '，现有 ' + victim.masks.length + ' 张化身牌')
    }
    for (let i = 0; i < num && !gone(); i++) {
      if (has(victim, '遗计') && (await willing(victim, '遗计', '摸两张牌，可以分给别人'))) {
        cast(victim, '遗计')
        for (const gift of [pull(), pull()]) {
          const to = await choosePlayer(victim, {
            label: '遗计 · 把 ' + face(gift) + '【' + names[gift.name] + '】给谁？', options: alive(), skip: '自己留下', gift: [gift], ai: () => victim,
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
    for (let i = 0; i < num && !gone() && has(victim, '归心'); i++) if (!(await homage(victim, num))) break
    if (gone()) return
    const exile = has(victim, '放逐') ? '放逐' : has(victim, '极略') && victim.marks.ren ? '极略' : ''
    if (exile) {
      const count = victim.maxHp - victim.hp
      const to = await choosePlayer(victim, {
        label: exile + (exile === '极略' ? ' · 弃 1 枚“忍”，' : ' · ') + '令谁摸 ' + count + ' 张牌并翻面？', options: others(victim),
        ai: () => others(victim).find((p) => p.facedown && hostility(victim, p) < 0) || bestFoe(victim, others(victim).filter((p) => !p.facedown)),
      })
      if (to) {
        if (exile === '极略') victim.marks.ren--
        to.draw(count)
        cast(victim, exile, '，' + to.name + ' 摸 ' + count + ' 张牌' + (to.facedown ? '并翻回正面' : '并翻面'))
        await flip(to)
      }
    }
  }
  // 归心：从每个人那里随机拿一张，再翻面。
  async function homage(player, num) {
    const pools = (p) => ({ hand: p.hand, gear: equipment(p), judge: p.judge })
    const rich = others(player).filter((p) => Object.values(pools(p)).some((list) => list.length))
    if (!rich.length) return false
    const worthy = player.facedown || num > 1 || rich.filter((p) => (hostility(player, p) > 0 ? ownCount(p) : p.judge.length)).length > 1
    const first = await chooseOption(player, {
      label: '归心 · 随机拿每个人一张牌，然后翻面。先拿哪里的？', options: [['hand', '手牌'], ['gear', '装备区'], ['judge', '判定区']],
      ai: () => worthy && (others(player).some((p) => p.judge.length && hostility(player, p) < 0) ? 'judge' : sample(['hand', 'gear'])),
    })
    if (!first) return false
    cast(player, '归心', '，拿走每个人一张牌')
    const order = { hand: ['hand', 'gear', 'judge'], gear: ['gear', 'hand', 'judge'], judge: ['judge', 'hand', 'gear'] }[first]
    for (const p of orderedAfter(player)) {
      if (stopped(player)) return false
      const zone = order.find((key) => pools(p)[key].length)
      if (!zone) continue
      const card = sample(pools(p)[zone])
      fly(card, p, player, zone !== 'hand')
      note(player.name + ' 拿走 ' + p.name + ' 的' + (zone === 'hand' ? '一张手牌' : '【' + names[card.name] + '】'))
      await shed(p, [card], player)
      if (zone === 'hand') await spur(p)
    }
    await flip(player)
    return true
  }
  // 势魏延的狂骨：每次伤害选一项，二级可以两项都要。
  async function marrow(player) {
    const plus = has(player, '狂骨·二级') && ownCount(player) + 1 > 0
    const way = await chooseOption(player, {
      label: '狂骨 · 选择一项',
      options: [player.isDamaged() && ['heal', '回复 1 点体力'], ['draw', '摸一张牌'], plus && ['both', '都要，再弃一张牌，多出一张【杀】']].filter(Boolean),
      ai: () => (plus ? 'both' : player.isDamaged() ? 'heal' : 'draw'),
    })
    if (!way) return
    cast(player, '狂骨', way === 'draw' ? '，摸一张牌' : '')
    if (way !== 'draw') await recover(player)
    if (way !== 'heal') player.draw(1)
    if (way !== 'both') return
    await shed(player, await chooseCards(player, { label: '狂骨 · 弃一张牌', cards: ownOf(player), skip: null, verb: '弃掉' }))
    if (room.playPhase && player.playerid === room.turn) player.extra++
  }
  // 悲歌：有人受到【杀】的伤害后，包括铁索传导来的。
  async function elegy(target, player) {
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
      if (suit === 'heart') await recover(target)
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
  // 从别人那里拿或拆一张牌。手牌是暗的，只能盲选。
  async function takeFrom(player, target, { title, steal = false, judged = false, skip = null, quiet = false }) {
    const hand = shuffle(target.hand.slice())
    const gear = equipment(target)
    const zone = judged ? target.judge : []
    if (!hand.length && !gear.length && !zone.length) return null
    const card = await pickCard(
      player,
      title + ' · ' + (steal ? '拿走 ' : '弃掉 ') + target.name + ' 的哪张牌？',
      [['装备区', gear], ['判定区', zone], ['手牌 · 暗选', hand, true]],
      steal ? '拿走' : '弃掉',
      skip,
      () =>
        hostility(player, target) < 0
          ? zone[0] || gear.find((c) => c.name === 'baiyin' && target.isDamaged()) || hand[0] || gear[0]
          : target.armor || target.weapon || hand[0] || gear[0] || zone[0],
    )
    if (!card) return null
    const hidden = target.hand.includes(card)
    const label = steal && hidden ? '一张手牌' : '【' + face(card) + ' ' + names[card.name] + '】'
    if (steal) fly(card, target, player, !hidden)
    else fly(card, target, null, true)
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
    const spread = (room.spread = table.map((card) => ({ card, by: null })))
    flush()
    await pause(700)
    for (const p of order) {
      if (room.ended || p.dead || (await nullified(player, play, p))) continue
      // 只剩一张时没得挑，直接归他。
      const only = table.length === 1
      const card = only ? table[0] : await pickCard(p, '五谷丰登 · 挑一张归你', [['亮出的牌', table]], '获得', null, () => cheapest(table, table.length).at(-1))
      table.splice(table.indexOf(card), 1)
      p.hand.push(card)
      spread.find((slot) => slot.card === card).by = p
      fly(card, null, p, true)
      note(p.name + ' 获得【' + names[card.name] + '】')
      // 自动拿的那张多停一会儿，让全桌看清是谁拿了什么。
      await pause(only ? 1200 : 520)
    }
    room.spread = null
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
        tell(player, hit ? { shandian: '劈中了', bingliang: '跳过摸牌', lebu: '跳过出牌' }[kind] : names[kind] + ' 没中')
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
      const last = player.hand.length === play.raws.length && player.hand.every((card) => play.raws.includes(card))
      if (player.weapon?.name === 'fangtian' && last && play.raws.length && !play.raws.includes(player.weapon)) max += 2
      if (player.tianyi === 'win') max++
    }
    while (targets.length < max) {
      const pool = alive().filter((p) => !targets.includes(p) && canTarget(player, play, p))
      const next = await choosePlayer(player, {
        label: '【' + names[play.name] + '】还能再选一个目标',
        options: pool,
        skip: '就这样',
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
    // 多个目标按座次依次结算。
    if (targets.length > 1) targets = circle().filter((p) => targets.includes(p))
    // 蛊惑被识破时这张牌当没用过，不占出杀次数。
    if (play.skill === '蛊惑' && !(await trust(player, play, targets.filter((p) => p !== player)))) {
      room.discard.push(...play.raws)
      return false
    }
    spend(player, play)
    if (isSha(play)) {
      if (!free && !play.loose) player.attacks++
      if (player.playerid === room.turn && room.playPhase) player.slashed = true
    }
    if (key === 'taoyuan' || key === 'wugu') targets = circle(player.playerid)
    else if (multi.includes(key)) targets = orderedAfter(player).filter((p) => !immune(p, play))
    else if (!targets.length) targets = [player]
    const aimed = targets.filter((p) => p !== player)
    launch(player, play, aimed)
    say({ from: player, card: play, targets })
    announce(player, aimed)
    if (play.skill && play.raws.length) convertNote(player, play, '使用')
    if (hostile.includes(key)) for (const p of aimed) aggress(player, p)
    if (!play.lifted) await shed(player, play.raws, null)
    await pause(steered(player) ? 480 : 700)
    if (isSha(play)) await loyal(player)
    await scheme(player, play)
    // 无谋把自己扣到离场时，这张牌不再结算。
    if (player.dead) return void room.discard.push(...play.raws)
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
      if (!play.loose) player.used.jiu = true
      player.drunk = true
      note(player.name + ' 喝了【酒】，本回合下一张【杀】伤害 +1')
    } else if (key === 'tao') await recover(player, 1 + Number(!!play.twin))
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
    if (multi.includes(key) && key !== 'taoyuan' && victim.armor?.name === 'tengjia' && !victim.stripped) return note(victim.name + ' 的【藤甲】使' + trick + '无效')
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
        tell(victim, victim.linked ? '连上' : '解开')
        return note(victim.name + (victim.linked ? ' 被横置' : ' 解除横置'))
      case 'nanman':
        if (play.sure || !(await respond(victim, 'sha', { label: trick + ' · 打出一张【杀】，否则受到 1 点伤害' })))
          await hurt(victim, { source, card: play })
        return
      case 'wanjian':
        if (play.sure || !(await dodge(victim, trick + ' · 打出一张【闪】，否则受到 1 点伤害'))) await hurt(victim, { source, card: play })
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
          fly(victim.weapon, victim, player, true)
          await shed(victim, [victim.weapon], player)
        }
    }
  }
  // 激昂：使用或成为红色杀、决斗目标时摸牌。
  async function jiang(player, group) {
    for (const p of group)
      if (has(p, '激昂') && !p.dead && (await willing(p, '激昂', '摸一张牌'))) {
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
        const label = '与 ' + foe.name + ' 决斗 · ' + (need > 1 ? '无双，还要出 ' + (need - i) + ' 张' : '出一张') + '【杀】，否则受到伤害'
        if ((card?.sure && turn === target) || !(await respond(turn, 'sha', { label })))
          return hurt(turn, { source: foe, num: 1 + Number(!!foe.luoyi), card })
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
    lay({ card: shown, by: target, to: [], shown: true })
    const same = player.hand.filter((c) => suitOf(player, c) === suit)
    const [paid] = await chooseCards(player, {
      label: '火攻 · 弃一张 ' + suits[suit] + ' 手牌，造成 1 点火焰伤害', cards: same, skip: '放弃', ai: () => cheapest(same),
    })
    if (!paid) return tell(target, '没烧着')
    fly(paid, player, null, true)
    await shed(player, [paid])
    await hurt(target, { source: player, nature: 'fire', card: play })
  }
  // 激将：请蜀势力角色依次决定要不要替他出【杀】。
  async function borrowSha(player, victim) {
    for (const helper of rally(player)) {
      const given = await respond(helper, 'sha', {
        label: '激将 · 替 ' + player.name + ' 对 ' + victim.name + ' 出【杀】？', helping: true, eager: hostility(helper, player) < 0 && helper !== victim,
      })
      if (given) return Object.assign(make(player, [], given.name), { suit: given.suit, rank: given.rank, tone: given.tone })
    }
    return null
  }
  const canForce = (player) => answers(player, 'sha').length > 0 || canPair(player) || rally(player).length > 0 || canBluff(player)
  // 要求某人对指定目标出杀。返回是否出了。
  async function forceSha(player, victim, label, skip, eager = true, far = false, called = false) {
    const legalTo = (play) => canTarget(player, play, victim, far)
    const options = answers(player, 'sha').filter((o) => legalTo(make(player, [o.card], o.name)))
    if (player.tianyi === 'lose') return false
    const bare = legalTo(make(player, [], 'sha'))
    const helpers = bare && !called ? rally(player) : []
    const extras = []
    if (bare && canPair(player)) extras.push(['pair', '丈八蛇矛 · 两张当杀'])
    if (helpers.length) extras.push(['call', '激将'])
    if (twins(player, 'sha').length && legalTo(make(player, [], 'huosha'))) extras.push(twinWay(player, 'sha'))
    if (bare && canBluff(player)) extras.push(bluffWay('sha'))
    if (!options.length && !extras.length) return false
    let choice = await ask(
      player,
      { kind: 'cards', respond: 'sha', label, choices: options.map((o) => o.card), min: 1, max: 1, skip, extras },
      () => (eager && (options[0]?.card || (helpers.length && 'call'))) || null,
    )
    if (Array.isArray(choice)) [choice] = choice
    if (!choice) return false
    const again = (more) => !player.dead && !victim.dead && !room.ended && forceSha(player, victim, label, skip, eager, far, more)
    let play
    if (choice === 'call') {
      cast(player, '激将')
      play = await borrowSha(player, victim)
      if (!play) return again(true)
    } else if (choice === 'bluff') {
      const [card] = await chooseCards(player, { label: '蛊惑 · 扣下哪张手牌当【杀】？', cards: handOf(player), skip: '取消' })
      if (!card) return again(called)
      play = make(player, [card], 'sha', '蛊惑')
      return (await use(player, play, [victim], true)) !== false || again(called)
    } else if (choice === 'pair') {
      const cards = await chooseCards(player, { label: '丈八蛇矛 · 选两张手牌当【杀】', cards: handOf(player), min: 2, skip: '取消' })
      if (cards.length < 2) return false
      play = make(player, cards, 'sha', '丈八蛇矛')
    } else if (choice === 'twin') {
      play = await pickTwins(player, 'sha', '取消')
      if (!play) return false
    } else {
      const { name, skill } = options.find((o) => o.card === choice)
      play = make(player, [choice], name, skill)
    }
    await use(player, play, [victim], true)
    return true
  }
  async function slashAll(player, play, targets) {
    const piercing = player.weapon?.name === 'qinggang'
    const base = 1 + Number(!!player.drunk) + Number(!!player.luoyi) + Number(!!play.twin)
    if (player.drunk) note(player.name + ' 的【酒】使此【杀】伤害 +1')
    player.drunk = false
    let nature = { huosha: 'fire', leisha: 'thunder' }[play.name] || ''
    if (play.name === 'sha' && player.weapon?.name === 'zhuque' &&
      (await confirm(player, '朱雀羽扇 · 把这张【杀】当【火杀】？', !targets.some((p) => p.armor?.name !== 'tengjia' && p.linked && hostility(player, p) < 0)))) {
      nature = 'fire'
      cast(player, '朱雀羽扇', '，此【杀】改为火焰伤害')
    }
    if (play.tone === 'red') await jiang(player, [player])
    // 先给每个目标依次定好转移和加成，再逐个结算。
    const aims = []
    for (const target of targets) if (!target.dead) aims.push({ target: has(target, '流离') ? await liuli(player, target) : target, locked: false, extra: 0 })
    for (const aim of aims) if (!stopped(player) && !aim.target.dead) await press(player, aim, play)
    for (const aim of aims) if (!room.ended && !aim.target.dead) await shelter(player, aim, play)
    for (const aim of aims) {
      if (room.ended) return
      if (!aim.target.dead && !aim.off) await slash(player, aim, play, { base, nature, piercing })
    }
    for (const { victim, tough } of play.quaff || []) {
      if (stopped(player)) return
      if (!victim.dead && ownCount(victim)) await takeFrom(player, victim, { title: '饮战', steal: tough })
      if (tough) await recover(player)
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
    fly(gift[0], null, to, true)
    await pause(400)
    const blade = make(to, [], 'sha')
    const foes = red(gift) ? others(player).filter((p) => p !== to && inReach(player, p) && canTarget(to, blade, p, true)) : []
    if (!foes.length || !canForce(to)) return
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
    const next = await pickCard(
      player,
      now ? '化身 · 要换一个技能吗？' : '化身 · 选一个技能，性别和势力也会随之改变',
      [['化身牌 ' + player.masks.length, all]],
      '化身为',
      now && '保持「' + now.name + '」',
      () => all.slice().sort((a, b) => rank(a) - rank(b))[0],
    )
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
  // 成为目标的人的技能：激昂、享乐。
  async function shelter(player, aim, play) {
    const { target } = aim
    if (play.tone === 'red') await jiang(player, [target])
    if (has(target, '享乐')) {
      const pool = player.dead ? [] : player.hand.filter((c) => basics.includes(c.name))
      const [paid] = await chooseCards(player, {
        label: target.name + ' 的享乐 · 弃一张杀、闪、桃或酒，否则这张【杀】对他无效', cards: pool, skip: '不弃', ai: () => cheapest(pool.filter((c) => c.name !== 'tao')),
      })
      if (paid) return shed(player, [paid])
      aim.off = true
      cast(target, '享乐', '，此【杀】无效')
    }
  }
  // 指定目标的人的技能和武器：鞬出、烈弓、铁骑、雌雄双股剑。
  async function press(player, aim, play) {
    const { target } = aim
    if (has(player, '鞬出') && ownCount(target)) {
      const taken = await takeFrom(player, target, { title: '鞬出', skip: '不发动' })
      if (taken) {
        emit('flash', { player, text: '鞬出' })
        if (slots[taken.name]) {
          aim.locked = true
          note('弃掉的是装备，此【杀】不能被【闪】响应')
        } else if (claim(play, target)) note(target.name + ' 获得此【杀】')
      }
    }
    const few = target.hand.length <= player.hand.length
    const tough = target.hp >= player.hp
    if (has(player, '烈弓') && (few || tough)) {
      const gain = [few && '不可响应', tough && '伤害 +1'].filter(Boolean).join('、')
      if (await willing(player, '烈弓', '此【杀】' + gain)) {
        aim.locked ||= few
        aim.extra += Number(tough)
        cast(player, '烈弓', '，' + gain)
      }
    }
    if (has(player, '铁骑') && !aim.locked && (await willing(player, '铁骑', '判定，红色则 ' + target.name + ' 不能出【闪】'))) {
      cast(player, '铁骑')
      if (color(await judge(player, '铁骑', (c) => color(c) === 'red')) === 'red') {
        aim.locked = true
        note('此【杀】不可被闪避')
      }
    }
    if (player.weapon?.name === 'cixiong' && player.sex !== target.sex && !target.dead &&
      (await willing(player, '雌雄双股剑', '让 ' + target.name + ' 弃一张手牌，或你摸一张牌'))) {
      const [paid] = await chooseCards(target, {
        label: '雌雄双股剑 · 弃一张手牌，否则 ' + player.name + ' 摸一张', cards: target.hand, skip: '让对方摸',
        ai: () => target.hand.length > 2 && cheapest(target.hand),
      })
      if (paid) await shed(target, [paid])
      else player.draw(1)
      cast(player, '雌雄双股剑', paid ? '，' + target.name + ' 弃一张手牌' : '，摸一张牌')
    }
  }
  async function slash(player, { target, locked, extra }, play, { base, nature, piercing }) {
    piercing ||= target.stripped
    locked ||= play.sure
    if (!piercing && target.armor?.name === 'renwang' && play.tone === 'black') return note(target.name + ' 的【仁王盾】挡下了黑色【杀】')
    if (!piercing && target.armor?.name === 'tengjia' && !nature) return note(target.name + ' 的【藤甲】使普通【杀】无效')
    if (!locked) {
      const need = 1 + [has(player, '无双'), has(player, '肉林') && target.sex === 'female', has(target, '肉林') && player.sex === 'female'].filter(Boolean).length
      let got = 0
      while (got < need) {
        const label = player.name + ' 对你使用【' + names[play.name] + '】· ' + (need > 1 ? '需要 ' + need + ' 张【闪】，还差 ' + (need - got) + ' 张' : '打出一张【闪】')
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
    const foe = bestFoe(target, options)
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
    await hurt(target, { source: player, num, nature, card: play, piercing })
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
  // 蛊惑能声明的牌：基本牌和普通锦囊，现在用得出去的才列出来。
  const claims = (p, card) =>
    ['sha', 'huosha', 'leisha', 'tao', 'jiu', ...tricks].filter((name) => legal(p, make(p, [card], name, '蛊惑')))
  const skills = {
    bluff: {
      name: '蛊惑',
      ready: (p) => canBluff(p) && handOf(p).some((card) => claims(p, card).length > 0),
      async run(p) {
        // 电脑多半拿最没用的牌冒充，偶尔老老实实说真话。
        const honest = random() < 0.45 && handOf(p).find((c) => claims(p, c).includes(c.name))
        const spare = honest || cheapest(handOf(p))[0]
        const [card] = await chooseCards(p, { label: '蛊惑 · 扣下哪张手牌？', cards: handOf(p).filter((c) => claims(p, c).length), skip: '取消', ai: () => (claims(p, spare).length ? [spare] : []) })
        if (!card) return false
        const list = claims(p, card)
        const name = await chooseOption(p, {
          label: '蛊惑 · 把【' + names[card.name] + '】说成什么？', options: list.map((key) => [key, names[key]]), skip: '取消',
          ai: () => (honest ? card.name : p.isDamaged() && random() < 0.6 ? 'tao' : ['wuzhong', 'juedou', 'guohe'].find((key) => list.includes(key) && random() < 0.6) || 'wuzhong'),
        })
        if (!name) return false
        const play = make(p, [card], name, '蛊惑')
        let targets = []
        if (targeted.includes(name)) {
          const pool = alive().filter((q) => canTarget(p, play, q))
          const to = await choosePlayer(p, { label: '蛊惑 · 【' + names[name] + '】对谁使用？', options: pool, skip: '取消' })
          targets = to && (await aimMore(p, play, to))
          if (!targets) return false
        }
        await use(p, play, targets)
        return true
      },
    },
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
        await recover(p)
        await recover(to)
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
        fly(card, p, to)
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
        if (steered(p) ? p.hp === 1 && !(await confirm(p, '苦肉 · 你只剩 1 点体力，发动会濒死，确定吗？')) : p.hp < 3 || p.hand.length > 3) return false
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
        await recover(to)
        return true
      },
    },
    rende: {
      name: '仁德',
      ready: (p) => p.hand.length > 0,
      async run(p) {
        const cards = await chooseCards(p, {
          label: '仁德 · 选要交给别人的牌，可以选多张', cards: p.hand, max: p.hand.length, skip: '取消', verb: '交出',
          ai: () => (p.hand.length > p.hp && friend(p, others(p)) ? cheapest(p.hand, 2) : []),
        })
        const to = cards.length && (await choosePlayer(p, { label: '仁德 · 把牌交给谁？', options: others(p), skip: '取消', gift: cards, ai: () => friend(p, others(p)) }))
        if (!to) return false
        const before = p.used.rende || 0
        p.used.rende = before + cards.length
        for (const card of cards) fly(card, p, to)
        await shed(p, cards, to)
        cast(p, '仁德', '，交给 ' + to.name + ' ' + cards.length + ' 张牌')
        if (before < 2 && p.used.rende >= 2) await recover(p)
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
      ready: (p) => (p.used.qiangxi || []).length < 2 && others(p).some((t) => !p.used.qiangxi?.includes(t.playerid)),
      async run(p) {
        const pool = others(p).filter((t) => !p.used.qiangxi?.includes(t.playerid))
        const to = await choosePlayer(p, {
          label: '强袭 · 对谁造成 1 点伤害？', options: pool, skip: '取消',
          ai: () => (p.hp > 2 || ownOf(p).some((c) => slots[c.name] === 'weapon')) && bestFoe(p, pool),
        })
        if (!to) return false
        const arms = ownOf(p).filter((c) => slots[c.name] === 'weapon')
        const [arm] = await chooseCards(p, { label: '强袭 · 弃一张武器牌，或失去 1 点体力', cards: arms, skip: '失去 1 点体力', verb: '弃掉' })
        p.used.qiangxi = [...(p.used.qiangxi || []), to.playerid]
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
      ready: (p) => once('tiaoxin')(p) && others(p).some((t) => inReach(t, p) && ownCount(t)),
      async run(p) {
        const pool = others(p).filter((t) => inReach(t, p) && ownCount(t))
        const to = await choosePlayer(p, {
          label: '挑衅 · 选一个够得着你的人', options: pool, skip: '取消', ai: () => bestFoe(p, pool),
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
        if (steered(p) ? !(await confirm(p, '乱武 · 限定技，令所有其他角色对最近的人出【杀】或失去 1 点体力')) : crowdScore(p) < 2) return false
        p.limited.luanwu = true
        cast(p, '乱武')
        for (const t of orderedAfter(p)) {
          if (t.dead || room.ended) continue
          const near = Math.min(...others(t).map((q) => distanceTo(t, q)))
          const sha = make(t, [], 'sha')
          const pool = others(t).filter((q) => distanceTo(t, q) === near && canTarget(t, sha, q))
          const victim = canForce(t)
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
        const to = card && (await choosePlayer(p, { label: '直谏 · 装给谁？', options: fits(card), skip: '取消', gift: [card], ai: () => friend(p, fits(card)) }))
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
          // 能用来打到对手的人里随机挑，不总是找座位靠前的。
          ai: () => p.hand.some((c) => c.rank > 10) && sample(pool.filter((t) => bestFoe(p, prey(t).filter((q) => q !== p)))),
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
        const [card] = await chooseCards(p, { label: '木牛流马 · 把一张手牌扣在下面', cards: p.hand, skip: '取消', verb: '扣置', ai: () => (p.hand.length > p.hp ? cheapest(p.hand, p.hand.length).slice(-1) : []) })
        if (!card) return false
        p.used.muniu = true
        await shed(p, [card], null)
        p.cargo.push(card)
        cast(p, '木牛流马', '，扣置一张手牌')
        const free = others(p).filter((t) => !t.treasure)
        const to = await choosePlayer(p, { label: '木牛流马 · 连同扣着的牌移给别人？', options: free, skip: '自己留着', ai: () => null })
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
      owned: (p) => has(p, '激将') || has(p, '界激将'),
      ready: (p) => legal(p, make(p, [], 'sha')) && rally(p).length > 0 && !p.used.jijiang,
      async run(p) {
        const sha = make(p, [], 'sha')
        const to = await choosePlayer(p, { label: '激将 · 想对谁出【杀】？', options: others(p).filter((t) => canTarget(p, sha, t)), skip: '取消' })
        if (!to) return false
        // 没人响应时本回合不再重复询问。
        p.used.jijiang = true
        cast(p, '激将')
        const play = await borrowSha(p, to)
        if (!play) return true
        p.used.jijiang = false
        await use(p, play, [to])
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
        // 两人都先失去全部手牌再拿到对方的，连营和屯田照常触发。
        const [mine, yours] = [a.hand.slice(), b.hand.slice()]
        cast(p, '缔盟', '，' + a.name + ' 与 ' + b.name + ' 交换手牌')
        a.hand = []
        b.hand = []
        a.hand.push(...yours)
        b.hand.push(...mine)
        for (const [who, gone] of [[a, mine], [b, yours]]) if (gone.length) await parted(who, true)
        return true
      },
    },
    gongxin: {
      name: '攻心',
      ready: (p) => once('gongxin')(p) && others(p).some((t) => t.hand.length),
      async run(p) {
        const pool = others(p).filter((t) => t.hand.length)
        const to = await choosePlayer(p, { label: '攻心 · 看谁的手牌？', options: pool, skip: '取消' })
        if (!to) return false
        p.used.gongxin = true
        aggress(p, to)
        announce(p, [to])
        cast(p, '攻心', '，看了 ' + to.name + ' 的手牌')
        const red = to.hand.filter((c) => suitOf(to, c) === 'heart')
        const card = await pickCard(p, '攻心 · ' + to.name + ' 的手牌' + (red.length ? '，可以挑一张红桃' : '里没有红桃'), [['红桃', red]], '选', '看完了', () => cheapest(red, red.length).at(-1), [['其他手牌', to.hand.filter((c) => !red.includes(c))]])
        if (!card) return true
        const top = await chooseOption(p, { label: '攻心 · 把 ' + face(card) + '【' + names[card.name] + '】', options: [[false, '弃掉'], [true, '放到牌堆顶']], skip: null, ai: () => false })
        note(p.name + ' 展示 ' + to.name + ' 的 ' + face(card) + '【' + names[card.name] + '】，' + (top ? '放到牌堆顶' : '弃掉'))
        fly(card, to, null, true)
        await shed(to, [card], top ? null : 'discard')
        if (top) room.pile.push(card)
        else await spur(to)
        return true
      },
    },
    yeyan: {
      name: '业炎',
      ready: (p) => !p.limited.yeyan,
      async run(p) {
        const kinds = Object.keys(suits).filter((suit) => p.hand.some((c) => suitOf(p, c) === suit))
        const foes = others(p).filter((t) => hostility(p, t) > 0)
        const big = kinds.length === 4 && (await chooseOption(p, {
          label: '业炎 · 限定技，选一种', skip: '取消',
          options: [['small', '一至三人各受 1 点火焰伤害'], ['big', '弃四张不同花色、失去 3 点体力，分 3 点伤害']],
          ai: () => (p.hp > 3 && foes.some((t) => t.hp === 3 && hostility(p, t) > 2) ? 'big' : 'small'),
        }))
        if (kinds.length === 4 && !big) return false
        const heavy = big === 'big'
        const targets = []
        while (targets.length < (heavy ? 2 : 3)) {
          const pool = alive().filter((t) => !targets.includes(t))
          const to = await choosePlayer(p, {
            label: '业炎 · ' + (targets.length ? '还能再选 ' + ((heavy ? 2 : 3) - targets.length) + ' 个人' : heavy ? '第一个人受 2 或 3 点火焰伤害' : '谁受 1 点火焰伤害？'), options: pool, skip: targets.length ? '就这样' : '取消',
            ai: () => (heavy ? !targets.length && bestFoe(p, foes.filter((t) => t.hp === 3)) : (foes.length > 2 || foes.some((t) => t.hp === 1) || (p.hp < 3 && foes.length)) && bestFoe(p, pool)),
          })
          if (!to) break
          targets.push(to)
        }
        if (!targets.length) return false
        let first = 1
        if (heavy) {
          const cost = await onePerSuit(p, p.hand, '业炎 · 弃哪张', (list) => cheapest(list)[0])
          first = targets.length > 1 ? 2 : await chooseOption(p, { label: '业炎 · 对 ' + targets[0].name + ' 造成几点？', options: [[3, '3 点'], [2, '2 点']], skip: null, ai: () => 3 })
          p.limited.yeyan = true
          cast(p, '业炎', '，弃四张牌，目标 ' + targets.map((t) => t.name).join('、'))
          await shed(p, cost)
          await loseHp(p, 3)
        } else {
          p.limited.yeyan = true
          cast(p, '业炎', '，目标 ' + targets.map((t) => t.name).join('、'))
        }
        announce(p, targets)
        for (const t of targets) aggress(p, t)
        for (const t of circle().filter((q) => targets.includes(q))) await hurt(t, { source: p, num: t === targets[0] ? first : 1, nature: 'fire' })
        return true
      },
    },
    wuqian: {
      name: '无前',
      ready: (p) => p.marks.nu > 1 && others(p).some((t) => !p.used.wuqian?.includes(t.playerid)),
      async run(p) {
        const pool = others(p).filter((t) => !p.used.wuqian?.includes(t.playerid))
        const to = await choosePlayer(p, {
          label: '无前 · 弃 2 枚“暴怒”，本回合你有「无双」，谁的防具失效？', options: pool, skip: '取消',
          ai: () => p.marks.nu < 6 && answers(p, 'sha').length > 0 && p.attacks < shaLimit(p) && bestFoe(p, pool.filter((t) => inReach(p, t) && (t.armor || t.hand.length > 1))),
        })
        if (!to) return false
        p.marks.nu -= 2
        p.used.wuqian = [...(p.used.wuqian || []), to.playerid]
        if (!has(p, '无双')) p.lent.push('无双')
        to.stripped = true
        aggress(p, to)
        cast(p, '无前', '，' + to.name + ' 的防具本回合无效')
        return true
      },
    },
    shenfen: {
      name: '神愤',
      ready: (p) => once('shenfen')(p) && p.marks.nu > 5,
      async run(p) {
        if (steered(p) ? !(await confirm(p, '神愤 · 弃 6 枚“暴怒”，其他人各受 1 点伤害，再弃掉装备和四张手牌，然后你翻面')) : crowdScore(p) < 1) return false
        p.used.shenfen = true
        p.marks.nu -= 6
        cast(p, '神愤')
        const all = orderedAfter(p)
        announce(p, all)
        for (const t of all) aggress(p, t)
        for (const t of all) await hurt(t, { source: p })
        for (const t of all) if (!t.dead && !room.ended) await shed(t, equipment(t))
        for (const t of all) {
          if (t.dead || room.ended || !t.hand.length) continue
          const min = Math.min(4, t.hand.length)
          await shed(t, min === t.hand.length ? t.hand.slice() : await chooseCards(t, { label: '神愤 · 弃四张手牌', cards: t.hand, min, skip: null, verb: '弃掉' }))
        }
        if (!stopped(p)) await flip(p)
        return true
      },
    },
    longhun: {
      name: '龙魂',
      ready: (p) => ['huosha', 'tao'].some((name) => twins(p, name).length && legal(p, make(p, [], name))),
      async run(p) {
        const ways = ['huosha', 'tao'].filter((name) => twins(p, name).length && legal(p, make(p, [], name)))
        const name = await chooseOption(p, {
          label: '龙魂 · 两张同花色的牌一起用', skip: '取消', options: ways.map((key) => [key, key === 'tao' ? '两张 ♥ 当【桃】，回复 2 点' : '两张 ♦ 当【火杀】，伤害 +1']),
          ai: () => (ways.includes('tao') && p.maxHp - p.hp > 1 ? 'tao' : ways.includes('huosha') && p.hand.length > 3 ? 'huosha' : null),
        })
        const play = name && (await pickTwins(p, name, '取消'))
        if (!play) return false
        const pool = name === 'huosha' ? others(p).filter((t) => canTarget(p, play, t)) : []
        const to = name === 'huosha' && (await choosePlayer(p, { label: '龙魂 · 对谁出【火杀】？', options: pool, skip: '取消' }))
        const targets = name === 'tao' ? [] : to && (await aimMore(p, play, to))
        if (!targets) return false
        await use(p, play, targets)
        return true
      },
    },
    jilueZhiheng: {
      name: '极略 · 制衡',
      owned: (p) => has(p, '极略'),
      ready: (p) => once('jilueZhiheng')(p) && p.marks.ren > 0 && ownOf(p).length > 0,
      async run(p) {
        const pool = ownOf(p)
        const cards = await chooseCards(p, { label: '极略 · 弃 1 枚“忍”，换掉哪些牌？手牌全换就多摸一张', cards: pool, max: pool.length, skip: '取消', verb: '换掉', ai: () => p.hand.filter((c) => worth(c) < 6.5) })
        if (!cards.length) return false
        p.used.jilueZhiheng = true
        p.marks.ren--
        const all = p.hand.length > 0 && p.hand.every((c) => cards.includes(c))
        await shed(p, cards)
        p.draw(cards.length + Number(all))
        cast(p, '极略', '，换掉 ' + cards.length + ' 张牌' + (all ? '，多摸一张' : ''))
        return true
      },
    },
    jilueWansha: {
      name: '极略 · 完杀',
      owned: (p) => has(p, '极略'),
      ready: (p) => once('jilueWansha')(p) && p.marks.ren > 0 && !has(p, '完杀'),
      async run(p) {
        if (steered(p) ? !(await confirm(p, '极略 · 弃 1 枚“忍”，本回合只有濒死的人自己能用【桃】')) : !others(p).some((t) => t.hp === 1 && hostility(p, t) > 0 && inReach(p, t)) || !answers(p, 'sha').length) return false
        p.used.jilueWansha = true
        p.marks.ren--
        p.lent.push('完杀')
        cast(p, '极略', '，本回合拥有「完杀」')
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
  // 每种花色各挑一张。只有一张的花色不用问。
  async function onePerSuit(player, cards, label, best) {
    const out = []
    for (const [suit, mark] of Object.entries(suits)) {
      const list = cards.filter((c) => suitOf(player, c) === suit)
      if (list.length) out.push(list.length === 1 ? list[0] : await pickCard(player, label + '（' + mark + '）', [[mark, list]], '选', null, () => best(list)))
    }
    return out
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
  // 大于 0 表示想打，小于 0 表示想保。除自己以外，只用主公、已离场者的身份和公开行为判断。
  function hostility(player, target) {
    if (player === target) return -3
    if (room.mode) return player.identity === target.identity ? -3 : 3
    if (!room.identity) return 1
    const lord = target.identity === '主公'
    const stance = room.stance[target.playerid] || 0
    const left = (name) => room.players.filter((p) => p.identity === name && !p.dead).length
    switch (player.identity) {
      case '忠臣':
        if (lord) return -3
        // 还有别的忠臣时，帮过主公的人先当自己人。
        return left('忠臣') > 1 && stance < 0 ? -1 : left('忠臣') > 1 && !stance ? 0.5 : 2 + Math.max(0, stance)
      case '主公':
        if (!left('忠臣')) return 2 + Math.max(0, stance)
        return stance > 0 ? 1 + stance : stance < 0 ? -1 : 0.5
      case '反贼':
        if (lord) return 3
        if (left('反贼') === 1) return 1
        return stance < 0 ? 2 : stance > 0 ? -1 : 0.5
      default: {
        if (alive().length === 2) return 3
        // 内奸先压强的一边，反贼清完再收拾忠臣，主公留到最后。
        const rebels = left('反贼')
        if (lord) return -1
        if (!rebels) return 2
        const king = room.players.find((p) => p.identity === '主公')
        const weak = king.hp <= 2 || rebels > left('忠臣') + 1
        return stance > 0 ? (weak ? 3 : 1) : stance < 0 ? (weak ? -0.5 : 2) : 1
      }
    }
  }
  function bestFoe(player, options) {
    return options
      .map((p) => ({ p, score: hostility(player, p) }))
      .filter((o) => o.score > 0)
      .map((o) => ({ p: o.p, score: o.score * 2 - o.p.hp / 2 + random() }))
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
  // 武器好不好用：射程打底，手里杀多时连弩最好。
  function blade(player, name) {
    if (name === 'zhuge') return player.hand.filter(isSha).length > 1 ? 6 : 1
    return weaponRange[name] + Number(['guanshi', 'qinglong', 'qilin'].includes(name))
  }
  // 依次尝试每种用法，找不到合适目标就换下一种。
  function botPlan(player) {
    const plays = [...usable(player), ...player.fields].flatMap((card) => uses(player, card))
    plays.sort((a, b) => Boolean(a.skill) - Boolean(b.skill) || worth(a.raws[0]) - worth(b.raws[0]))
    for (const key of botOrder) {
      const play = plays.find(
        (p) => (p.name === key || (key === 'sha' && isSha(p))) && (!p.skill || worth(p.raws[0]) < 7 || p.skill === '武神' || (p.skill === '龙魂' && key === 'tao')) && !(p.skill && equipment(player).includes(p.raws[0])),
      )
      if (!play) continue
      if (has(player, '无谋') && tricks.includes(key) && !player.marks.nu && player.hp < 3) continue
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
      const old = slots[key] && player[slots[key]]
      if (old && !has(player, '枭姬') && !(slots[key] === 'weapon' && blade(player, key) > blade(player, old.name) + 1)) continue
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
    await botSkills(player, ['bluff', 'huangtian', 'shenfen', 'yeyan', 'gongxin', 'jilueWansha', 'wuqian', 'longhun', 'kurou', 'tianyi', 'qimou', 'quhu', 'zhijian', 'luanji'])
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
      'zhangba', 'jijiang', 'jieyin', 'fanjian', 'lijian', 'qiangxi', 'tiaoxin', 'qingnang', 'rende', 'dimeng', 'luanwu', 'zhiheng', 'jilueZhiheng', 'muniu',
    ])
  }
  // 选将：身份场主公先选，常备主公必在他的候选里；其余人同时选，候选互不重复。
  async function pickHeroes() {
    const used = room.players.map((p) => p.role)
    const pool = shuffle(playable.filter((info) => strong || !info.strong).map((info) => info.name).filter((name) => !used.includes(name)))
    const offer = async (player, names_) => {
      const rate = (name) => heroByName(name).hp + (player.identity === '主公' && heroByName(name).lord ? 2 : 0) + (heroByName(name).strong ? 1.5 : 0) + random()
      const best = names_.slice().sort((a, b) => rate(b) - rate(a))[0]
      const role = await ask(player, { kind: 'hero', label: '选一名武将', choices: names_, skip: null }, () => best)
      become(player, role)
      if (!player.human) player.skin = ''
      note(player.name + (player.identity === '主公' ? ' 选了主公武将 ' + role : player.identity === '地主' ? ' 选了地主武将 ' + role : ' 选好了武将'))
      flush()
    }
    const take = (list) => list.map((name) => pool.splice(pool.indexOf(name), 1)[0])
    // 点名的武将先留给本人；几个人点了同一名时，主公优先，其余抽签。
    const wishes = new Map()
    for (const p of shuffle(room.players.slice()).sort((a, b) => Number(b.identity === '主公') - Number(a.identity === '主公')))
      if (!p.role && pool.includes(p.want)) wishes.set(p, take([p.want]))
    // 先给所有人留好强将，再补齐候选，避免前排或地主额外抽走后排的保底。
    if (strong) {
      const isStrong = (name) => heroByName(name).strong
      const elites = pool.filter(isStrong)
      for (const p of room.players) {
        const wish = wishes.get(p) || []
        if (!p.role && !wish.some(isStrong) && elites.length) wishes.set(p, [...wish, ...take([elites.shift()])])
      }
    }
    const lord = room.players.find((p) => p.identity === '主公' || p.identity === '地主')
    if (lord && !lord.role) {
      const wish = wishes.get(lord) || []
      // 地主没有主公武将的优待，改成多看三张候选。
      const landlord = lord.identity === '地主'
      const kings = landlord ? [] : pool.filter((name) => heroByName(name).lord).slice(0, Math.min(choices - wish.length, choices > 5 ? 3 : 2))
      const more = pool.filter((name) => !kings.includes(name)).slice(0, Math.max(0, choices + (landlord ? 3 : 0) - kings.length - wish.length))
      await offer(lord, [...wish, ...take([...kings, ...more])])
    }
    const rest = room.players.filter((p) => !p.role)
    const hands = rest.map((p) => {
      const wish = wishes.get(p) || []
      return [...wish, ...take(pool.slice(0, choices - wish.length))]
    })
    await Promise.all(rest.map((p, i) => offer(p, hands[i])))
  }
  // 神将没有固定势力，身份场里各自选一个，影响别人的主公技。
  async function allegiance() {
    if (!room.identity) return
    const lord = room.players.find((p) => p.identity === '主公')
    await Promise.all(room.players.filter((p) => p.group === '神').map(async (p) => {
      p.group = await chooseOption(p, {
        label: p.role + ' · 这局算哪个势力？', options: ['魏', '蜀', '吴', '群'].map((name) => [name, name]), skip: null,
        ai: () => (p !== lord && lord.group !== '神' && hostility(p, lord) < 0 ? lord.group : sample(['魏', '蜀', '吴', '群'])),
      })
    }))
  }
  // 开局就生效的技能。
  async function opening() {
    for (const p of circle(room.next)) {
      if (has(p, '狂暴')) p.marks.nu = 2
      if (has(p, '忠傲')) grant(p, '狂骨·势')
      if (has(p, '七星')) {
        p.stars = Array.from({ length: 7 }, pull)
        cast(p, '七星', '，放下七张“星”')
        await swapStars(p)
      }
    }
  }
  // 七星：手牌和星等量交换。
  async function swapStars(player) {
    if (!has(player, '七星') || !player.stars.length || !player.hand.length || stopped(player)) return
    const all = [...player.stars, ...player.hand]
    const keep = player.stars.length
    const plan = await ask(player, { kind: 'sort', label: '七星 · 用手牌换“星”？', choices: all, piles: ['星 · 留 ' + keep + ' 张', '手牌'], keep, skip: '不换' }, () => {
      const list = cheapest(all, all.length)
      return { top: list.slice(0, keep), rest: list.slice(keep) }
    })
    if (!plan) return
    const count = plan.rest.filter((c) => player.stars.includes(c)).length
    if (!count) return
    player.stars = plan.top
    player.hand = plan.rest
    cast(player, '七星', '，换了 ' + count + ' 张“星”')
  }
  // 大雾和狂风：弃星，到自己下回合开始前有效。
  async function weather(player) {
    if (has(player, '大雾') && player.stars.length) {
      const shaky = () => alive().filter((p) => !p.fog.length && hostility(player, p) < 0 && p.hp < 3).sort((a, b) => a.hp - b.hp)
      const targets = []
      while (targets.length < player.stars.length) {
        const to = await choosePlayer(player, {
          label: '大雾 · 弃一张“星”护住一个人，下回合前只有雷电伤得到他' + (targets.length ? '。已选 ' + targets.map((p) => p.name).join('、') : ''),
          options: alive().filter((p) => !targets.includes(p)), skip: targets.length ? '就这样' : '不发动', ai: () => shaky().find((p) => !targets.includes(p)),
        })
        if (!to) break
        targets.push(to)
      }
      if (targets.length && (await dropStars(player, targets.length, '大雾', targets))) for (const p of targets) p.fog.push(player.playerid)
    }
    if (has(player, '狂风') && player.stars.length) {
      const to = await choosePlayer(player, { label: '狂风 · 弃一张“星”，下回合前谁受到的火焰伤害 +1？', options: alive(), ai: () => player.stars.length > 4 && others(player).some((p) => hostility(player, p) < 0) && bestFoe(player, others(player)) })
      if (to && (await dropStars(player, 1, '狂风', [to]))) to.gale.push(player.playerid)
    }
  }
  async function dropStars(player, count, title, targets) {
    const cards = await chooseCards(player, { label: title + ' · 弃 ' + count + ' 张“星”', cards: player.stars, min: count, skip: '取消', verb: '弃掉' })
    if (cards.length < count) return false
    player.stars = player.stars.filter((c) => !cards.includes(c))
    room.discard.push(...cards)
    cast(player, title, '，目标 ' + targets.map((p) => p.name).join('、'))
    return true
  }
  // 壮誓：出牌阶段开始时弃牌或失去体力。一项都不选，使命就失败。
  async function vow(player) {
    if (!has(player, '壮誓')) return
    const foes = others(player).some((p) => hostility(player, p) > 0)
    const cards = await chooseCards(player, {
      label: '壮誓 · 弃几张手牌，接下来几张牌就无距离限制、不能被响应', cards: player.hand, max: player.hand.length, skip: '不弃牌', verb: '弃掉',
      ai: () => cheapest(player.hand.filter((c) => worth(c) < 7 && !isSha(c)), foes ? Math.max(1, Math.floor(player.hand.length / 3)) : 1),
    })
    const many = player.hand.filter((c) => isSha(c) && !cards.includes(c)).length
    const count = await chooseOption(player, {
      label: '壮誓 · 失去几点体力，接下来几张牌就不计次数', skip: '不失去体力',
      options: Array.from({ length: Math.max(0, player.hp) }, (_, i) => [i + 1, String(i + 1) + ' 点' + (i + 1 === player.hp ? '（会濒死）' : '')]),
      ai: () => (foes && player.hp > 2 && many > 1) || (!cards.length && player.hp > 1) ? 1 : 0,
    })
    if (!cards.length && !count) return betray(player)
    cast(player, '壮誓', [cards.length && '，' + cards.length + ' 张牌不能被响应', count && '，' + count + ' 张牌不计次数'].filter(Boolean).join(''))
    player.sure = cards.length
    player.loose = count || 0
    if (cards.length) await shed(player, cards)
    if (count) await loseHp(player, count)
  }
  // ---- 回合流程：准备、判定、摸牌、出牌、弃牌、结束。
  async function start() {
    if (identity) {
      const cast_ = shuffle(identities[seats.length].slice())
      // 单机可以点名要某个身份。
      roles.forEach((name, i) => {
        const at = cast_.indexOf(name)
        if (at >= 0) [cast_[i], cast_[at]] = [cast_[at], cast_[i]]
      })
      room.players.forEach((p, i) => {
        p.identity = cast_[i]
        whisper(p, '你是' + p.identity + ' · ' + goals[p.identity])
      })
      const lord = room.players.find((p) => p.identity === '主公')
      note('主公是 ' + lord.name + '，由主公先手')
      room.turn = room.next = lord.playerid
      if (lord.role) become(lord, lord.role)
    }
    if (mode === 'landlord') {
      // 单机可以点名当地主或农民。
      const want = roles.indexOf('地主')
      const lord = room.players[want >= 0 ? want : roles[0] === '农民' ? 1 + Math.floor(random() * 2) : Math.floor(random() * 3)]
      for (const p of room.players) {
        p.identity = p === lord ? '地主' : '农民'
        whisper(p, '你是' + p.identity + ' · ' + goals[p.identity])
      }
      note('地主是 ' + lord.name + '，由地主先手')
      room.turn = room.next = lord.playerid
      if (lord.role) become(lord, lord.role)
    }
    if (mode === 'team') note(teamNames.map((name) => [name, room.players.filter((p) => p.identity === name)]).filter(([, list]) => list.length).map(([name, list]) => name + '：' + list.map((p) => p.name).join('、')).join('，'))
    await pickHeroes()
    await allegiance()
    for (const p of room.players) if (p.identity === '地主') for (const name of ['飞扬', '跋扈']) grant(p, name)
    note(room.players.map((p) => p.name + '·' + p.role).join('，'))
    room.phase = 'play'
    room.pile = shuffle(deck.map(([suit, rank, name], i) => ({ suit, rank, name, no: i + 1 })))
    for (const p of room.players) p.draw(4)
    room.first = room.players[room.next]
    flush()
    for (const p of room.players)
      if (has(p, '化身') && !p.masks.length) {
        addMasks(p, 2)
        await morph(p, 'in')
      }
    await opening()
    while (!room.ended) {
      const extra = room.queue.shift()
      const player = extra || room.players[room.next]
      if (!extra) {
        room.next = (room.next + 1) % room.players.length
        if (player === room.first) room.round++
      }
      await leave()
      if (room.ended) return
      if (player.dead) continue
      const state = await begin(player)
      if (state === 'play') {
        room.playPhase = true
        await vow(player)
        if (!stopped(player)) await (steered(player) ? playPhase(player) : botPlay(player))
        room.playPhase = false
        player.sure = player.loose = player.extra = 0
      }
      if (state !== 'over') await finish(player)
      for (const p of circle(player.playerid))
        if (p.slain && has(p, '连破') && !room.ended && (await confirm(p, '连破 · 你这回合击败了人，再来一个回合？'))) {
          cast(p, '连破', '，获得一个额外回合')
          room.queue.push(p)
        }
    }
  }
  // 投降的人在回合之间离场，不能被救，也不给别人算击败。
  async function leave() {
    for (const p of alive().filter((p) => p.quitting)) if (!room.ended) await die(p, null)
  }
  function quit(player) {
    if (player.dead || player.quitting || room.ended || room.phase === 'hero') return false
    note(player.name + ' 投降，这个回合结束后离场')
    player.quitting = true
    setAuto(player, true)
    flush()
    return true
  }
  const stopped = (player) => room.ended || player.dead
  // 真人的出牌阶段：一次收一个操作，结算完再等下一个。
  async function playPhase(player) {
    while (!stopped(player)) {
      const act = await ask(player, { kind: 'play', label: '轮到你了', skip: '结束回合' }, () => 'auto')
      if (act === 'auto') return botPlay(player)
      if (!act) return
      if (act.recast) await recast(player, act.recast)
      else if (act.skill) await skills[act.skill].run(player)
      else {
        const targets = await aimMore(player, act.play, act.target)
        if (targets) await use(player, act.play, targets)
      }
    }
  }
  async function begin(player) {
    room.turn = player.playerid
    room.table = []
    Object.assign(player, {
      attacks: 0, used: {}, drunk: false, luoyi: false, shuangxiong: '', tianyi: '', qimou: 0, slashed: false, rest: null, starred: false,
    })
    for (const p of room.players) {
      Object.assign(p, brief())
      for (const key of ['gale', 'fog']) p[key] = p[key].filter((seat) => seat !== player.playerid)
      delete p.used.bluff
      delete p.used.loyal
    }
    announce(player)
    note('第 ' + room.round + ' 轮 · ' + player.name + ' 的回合')
    emit('turn', { player })
    await pause(400)
    if (player.facedown) {
      note(player.name + ' 翻回正面，跳过这个回合')
      await flip(player)
      return 'over'
    }
    await morph(player, 'in')
    await awaken(player)
    if (stopped(player)) return 'over'
    if (has(player, '跋扈')) {
      cast(player, '跋扈', '，摸一张牌')
      player.draw(1)
    }
    if (has(player, '洛神')) {
      const black = (c) => color(c) === 'black'
      while (!stopped(player) && (await willing(player, '洛神', '判定，黑色归你，还可以再来'))) {
        cast(player, '洛神')
        if (!black(await judge(player, '洛神', black, black))) break
      }
    }
    if (has(player, '观星') || has(player, '界观星')) await guanxing(player)
    if (has(player, '英魂') && player.isDamaged()) await yinghun(player)
    // 神速和巧变可以跳过阶段。
    let skip = { play: false, draw: false }
    let rush = false
    if (has(player, '神速'))
      rush = await dash(player, '神速 · 跳过判定和摸牌，视为对谁出一张【杀】？', () => player.judge.length > 0)
    if (stopped(player)) return 'over'
    if (rush) skip.draw = true
    else if (!(player.judge.length && (await dodgePhase(player, '判定')))) {
      if (has(player, '飞扬') && player.judge.length) {
        const cards = ownOf(player)
        const paid = await chooseCards(player, {
          label: '飞扬 · 弃两张牌，把判定区的牌全部弃掉？', cards, min: 2, verb: '弃置',
          ai: () => (cards.length > 2 && player.judge.some((c) => kindOf(c) !== 'shandian') ? cheapest(cards, 2) : []),
        })
        if (paid.length === 2) {
          cast(player, '飞扬', '，弃掉判定区的 ' + player.judge.length + ' 张牌')
          await shed(player, paid)
          await shed(player, player.judge.slice())
        }
      }
      if (stopped(player)) return 'over'
      skip = await judgment(player)
    }
    if (stopped(player)) return 'over'
    if (skip.draw) {
      note(player.name + ' 跳过摸牌')
      missedDraw(player)
    } else await drawPhase(player)
    await swapStars(player)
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
    if (has(player, '放权') && player.hand.length && (await confirm(player, '放权 · 跳过出牌，回合结束时弃一张手牌让别人多一个回合？',
      player.hand.length > 1 && player.hand.length <= player.hp + 1 && !botPlan(player) && Boolean(friend(player, others(player)))))) {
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
    player.drunk = player.luoyi = false
    player.lent = []
    player.roomy = 0
    for (const p of room.players) p.stripped = false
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
    return others(from).filter((p) => (slot ? !p[slot] : !p.judge.some((c) => kindOf(c) === kindOf(card))))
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
    const card = (await pickCard(player, title + ' · 移动 ' + from.name + ' 的牌', groups, '移动', null, () => (kind(from) ? from.judge.find((c) => berths(from, c).length) : null) || groups[0][1][0] || groups[1][1][0]))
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
      出牌: movable().length ? '，改为移动场上一张牌' : '',
      弃牌: '',
    }[phase]
    const [paid] = await chooseCards(player, {
      label: '巧变 · 弃一张手牌，跳过' + phase + '阶段' + gain + '？',
      cards: player.hand,
      ai: () => (phase === '判定' || (phase === '弃牌' && player.hand.length - player.hp > 1)) && cheapest(player.hand),
    })
    if (!paid) return false
    await shed(player, [paid])
    cast(player, '巧变', '，跳过' + phase + '阶段')
    if (phase === '摸牌') await raid(player, await pickPrey(player, '巧变', '不拿'))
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
    await wake('志继', !player.hand.length, ['界观星'], async () => {
      if (player.isDamaged() && (await chooseOption(player, {
        label: '志继 · 选择一项', options: [[true, '回复 1 点体力'], [false, '摸两张牌']], skip: null, ai: () => player.hp < 2,
      }))) await recover(player)
      else player.draw(2)
      await loseMaxHp(player)
    })
    await wake('魂姿', player.hp === 1, ['界英姿', '英魂'], async () => {
      player.limited.hunzi = true
      await loseMaxHp(player)
    })
    await wake('拜印', player.marks.ren > 3, ['极略'], () => loseMaxHp(player))
    await wake('凿险', player.fields.length >= 3, ['急袭'], () => loseMaxHp(player))
    await wake('若愚', alive().every((p) => p.hp >= player.hp), ['界激将'], async () => {
      player.maxHp++
      await recover(player)
    })
  }
  async function guanxing(player, late = false) {
    const plus = has(player, '界观星')
    const count = plus ? (alive().length < 4 ? 3 : 5) : Math.min(5, alive().length)
    if (!(await willing(player, '观星', '看牌堆顶 ' + count + ' 张并调整顺序'))) return
    const shown = Array.from({ length: count }, pull).filter(Boolean)
    cast(player, '观星', '，看牌堆顶 ' + shown.length + ' 张')
    const plan = await ask(player, { kind: 'sort', label: '观星 · 排好牌堆顶和牌堆底', choices: shown }, () => ({ top: cheapest(shown, shown.length).reverse(), rest: [] }))
    const { top, rest } = plan
    room.pile.push(...top.slice().reverse())
    // 牌堆从末尾摸起：放底的牌里排在前面的先摸到。
    room.pile.unshift(...rest.slice().reverse())
    // 全部放到牌堆底，结束阶段可以再看一次。
    player.starred = plus && !late && !top.length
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
  // 选至多两名有手牌的其他角色。
  async function pickPrey(player, title, skip, ai) {
    const prey = []
    while (prey.length < 2) {
      const pool = others(player).filter((p) => p.hand.length && !prey.includes(p))
      const to = await choosePlayer(player, {
        label: title + (prey.length ? ' · 还能再拿一个人的' : ' · 拿谁的一张手牌？'), options: pool, skip: prey.length ? '就这样' : skip, ai,
      })
      if (!to) break
      prey.push(to)
    }
    return prey
  }
  // 获得每个人的各一张手牌。
  async function raid(player, prey) {
    for (const to of prey) {
      if (!to.hand.length) continue
      const card = sample(to.hand)
      aggress(player, to)
      fly(card, to, player)
      await shed(to, [card], player)
      note(player.name + ' 拿走 ' + to.name + ' 一张手牌')
      await spur(to)
    }
  }
  // 有人跳过摸牌阶段时，截辎摸一张。
  function missedDraw(player) {
    for (const p of others(player))
      if (has(p, '截辎')) {
        p.draw(1)
        cast(p, '截辎', '，摸一张牌')
      }
  }
  async function drawPhase(player) {
    if (await dodgePhase(player, '摸牌')) return missedDraw(player)
    const ripe = others(player).filter((p) => p.hand.length && hostility(player, p) > 0).length
    if (has(player, '突袭')) {
      const prey = await pickPrey(player, '突袭 · 不摸牌，改为拿至多两人的各一张手牌', '正常摸牌', () => ripe > 1 && bestFoe(player, others(player).filter((p) => p.hand.length)))
      if (prey.length) {
        cast(player, '突袭')
        return raid(player, prey)
      }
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
      if (red.length) await recover(player, red.length)
      room.discard.push(...red)
      player.hand.push(...shown.filter((c) => !red.includes(c)))
      return
    }
    if (has(player, '涉猎') && (await willing(player, '涉猎', '亮出五张牌，每种花色拿一张'))) {
      const shown = Array.from({ length: 5 }, pull)
      cast(player, '涉猎', '，亮出 ' + shown.map((c) => face(c) + names[c.name]).join('、'))
      room.spread = shown.map((card) => ({ card, by: null }))
      await pause(700)
      const kept = await onePerSuit(player, shown, '涉猎 · 留哪张', (list) => cheapest(list, list.length).at(-1))
      for (const slot of room.spread) if (kept.includes(slot.card)) slot.by = player
      flush()
      await pause(500)
      room.spread = null
      player.hand.push(...kept)
      room.discard.push(...shown.filter((c) => !kept.includes(c)))
      note(player.name + ' 获得 ' + kept.length + ' 张牌')
      return
    }
    let count = 2
    if (has(player, '界英姿') || (has(player, '英姿') && (await willing(player, '英姿', '多摸一张牌')))) {
      count++
      emit('flash', { player, text: '英姿' })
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
    const more = 2 * kin + 2 * Number(has(player, '绝境')) + player.roomy
    if (has(player, '不屈') && player.wounds.length) return player.wounds.length + more
    return Math.max(0, has(player, '界英姿') ? player.maxHp : player.hp) + more
  }
  async function discardPhase(player) {
    if (has(player, '克己') && !player.slashed && player.hand.length > handLimit(player) && (await willing(player, '克己', '不用弃牌')))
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
    if (has(player, '忍戒')) {
      player.marks.ren += cards.length
      cast(player, '忍戒', '，现有 ' + player.marks.ren + ' 枚“忍”')
    }
    await mourn(player, dumped)
    if (has(player, '琴音') && cards.length > 1 && !stopped(player)) await qinyin(player)
  }
  // 琴音：所有人一起回复，或一起失去 1 点体力。
  async function qinyin(player) {
    const side = (p) => -Math.sign(hostility(player, p))
    const gain = alive().reduce((sum, p) => sum + (p.isDamaged() ? side(p) * (p.hp < 2 ? 1.5 : 1) : 0), 0)
    const harm = alive().reduce((sum, p) => sum - side(p) * (p.hp < 2 ? 2 : 1), 0)
    const way = await chooseOption(player, {
      label: '琴音 · 所有人一起', options: [['heal', '各回复 1 点体力'], ['lose', '各失去 1 点体力']],
      ai: () => (Math.max(gain, harm) <= 0 || (harm > gain && player.hp < 2 && gain > 0) ? (gain > 0 ? 'heal' : null) : harm > gain && player.hp > 1 ? 'lose' : gain > 0 ? 'heal' : null),
    })
    if (!way) return
    cast(player, '琴音', way === 'heal' ? '，所有人回复 1 点体力' : '，所有人失去 1 点体力')
    for (const p of circle()) {
      if (room.ended) return
      if (way === 'heal') await recover(p)
      else await loseHp(p)
    }
  }
  // 固政：弃牌阶段弃掉的牌，还一张，拿走其余的。
  async function mourn(player, dumped) {
    const keeper = others(player).find((p) => has(p, '固政'))
    if (!keeper || room.ended) return
    const left = dumped.filter((c) => room.discard.includes(c))
    const [back] = await chooseCards(keeper, {
      label: '固政 · 选一张还给 ' + player.name + '，其余归你', cards: left, verb: '归还',
      ai: () => (hostility(keeper, player) < 0 ? cheapest(left, left.length).slice(-1) : left.length > 1 && cheapest(left)),
    })
    if (!back) return
    const rest = left.length > 1 && (await willing(keeper, '固政', '获得其余 ' + (left.length - 1) + ' 张牌'))
    for (const card of left) {
      room.discard.splice(room.discard.indexOf(card), 1)
      ;(card === back ? player : rest ? keeper : null)?.hand.push(card)
      if (card !== back && !rest) room.discard.push(card)
    }
    cast(keeper, '固政', '，还给 ' + player.name + ' 一张，获得 ' + (rest ? left.length - 1 : 0) + ' 张')
  }
  async function endPhase(player) {
    await weather(player)
    if (has(player, '困奋')) {
      cast(player, '困奋', '，失去 1 点体力，摸两张牌')
      await loseHp(player)
      if (stopped(player)) return
      player.draw(2)
    }
    if (player.starred && has(player, '界观星')) await guanxing(player, true)
    if (has(player, '闭月') && (await willing(player, '闭月', '摸一张牌'))) {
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
      const to = await choosePlayer(player, { label: '放权 · 弃一张手牌，让谁多一个回合？', options: others(player), ai: () => friend(player, others(player)) })
      const [paid] = to ? await chooseCards(player, { label: '放权 · 弃一张手牌', cards: player.hand, skip: '取消', verb: '弃掉' }) : []
      if (paid) {
        await shed(player, [paid])
        cast(player, '放权', '，' + to.name + ' 获得一个额外回合')
        room.queue.push(to)
      }
    }
  }
  // ---- 对外：每个座位看到的内容，和它能提交的操作。
  const wire = (card) => card && { no: card.no, suit: card.suit, rank: card.rank, name: card.name, viewedAs: card.viewedAs }
  const ids = (list) => (list || []).map((p) => p.playerid)
  function wireCard(play) {
    if (play?.masked) return { name: play.name, masked: true }
    return play && { name: play.name, suit: play.suit, rank: play.rank, tone: play.tone, viewedAs: play.viewedAs, no: play.no }
  }
  function wireLog(entry, seat) {
    const out = { seq: entry.seq }
    if (entry.fx) {
      out.fx = entry.fx
      for (const key of ['player', 'from', 'to', 'killer']) if (entry[key]) out[key] = entry[key].playerid
      if (entry.text) out.text = entry.text
      if (entry.delta) out.delta = entry.delta
      if (entry.fx === 'fly' && entry.card && (entry.open || seat === out.from || seat === out.to)) out.card = wire(entry.card)
      return out
    }
    if (entry.from) out.from = entry.from.playerid
    if (entry.text) out.text = entry.text
    if (entry.talk) out.talk = true
    if (entry.hp !== undefined) out.hp = entry.hp
    if (entry.card) {
      out.card = wireCard(entry.card)
      out.targets = ids(entry.targets)
    }
    return out
  }
  function wirePending(player) {
    const { pending } = player
    if (!pending) return null
    const out = {}
    for (const key of ['id', 'kind', 'respond', 'label', 'min', 'max', 'skip', 'verb', 'extras']) if (pending[key] !== undefined) out[key] = pending[key]
    for (const key of ['piles', 'keep']) if (pending[key] !== undefined) out[key] = pending[key]
    if (pending.looks) out.looks = pending.looks.map(([zone, cards]) => [zone, cards.map(wire)])
    if (pending.kind === 'cards' || pending.kind === 'sort') out.choices = pending.choices.map(wire)
    if (pending.kind === 'players') out.choices = ids(pending.choices)
    if (pending.gift) out.gift = pending.gift.map(wire)
    if (pending.kind === 'hero') out.choices = pending.choices
    if (pending.kind === 'options') out.choices = pending.choices.map(([, label]) => label)
    // 暗选的牌只告诉张数，选第几张由服务器对应。
    if (pending.kind === 'pick')
      out.groups = pending.groups.map(([zone, cards, hidden]) => [zone, hidden ? cards.length : cards.map((c) => (c.info ? c : wire(c))), Boolean(hidden)])
    out.limit = limitOf(pending)
    return out
  }
  // seat 是座位号；旁观者传 null，看到的和桌上完全公开的一样。after 之前的记录不再重发。
  function view(seat = null, after = 0) {
    const open = room.ended
    const players = room.players.map((p, i) => {
      const mine = i === seat
      const known = mine || p.identity === '主公' || p.dead || open || room.mode
      // 选将时只看得到自己和主公选了谁，等大家都选好再一起亮。
      const hero = p.role && (room.phase !== 'hero' || known)
      const out = {
        name: p.name, hp: p.hp, maxHp: p.maxHp, human: p.human,
        role: hero && p.role, sex: hero && p.sex, group: hero && p.group, skin: hero && p.skin,
        skills: hero && p.skills.map((skill) => skill.name),
        chosen: Boolean(p.role), identity: known && p.identity,
        hand: mine || open ? p.hand.map(wire) : p.hand.length,
        cargo: mine || open ? p.cargo.map(wire) : p.cargo.length,
        masks: mine || open ? p.masks : p.masks.length,
        judge: p.judge.map(wire), fields: p.fields.map(wire), wounds: p.wounds.map(wire),
        stars: mine || open ? p.stars.map(wire) : p.stars.length, marks: Object.fromEntries(Object.entries(p.marks).filter(([, n]) => n)),
        gale: p.gale.length, fog: p.fog.length, lent: p.lent, stripped: p.stripped, sure: p.sure, loose: p.loose, extra: p.extra, roomy: p.roomy,
        morph: p.morph && { role: p.morph.role, name: p.morph.name },
        used: p.used, limited: p.limited, attacks: p.attacks, qimou: p.qimou,
        auto: p.auto, wary: mine && p.wary, quitting: p.quitting, dead: p.dead, dying: p.dying, facedown: p.facedown, linked: p.linked,
        drunk: Boolean(p.drunk), luoyi: Boolean(p.luoyi), shuangxiong: p.shuangxiong, tianyi: p.tianyi,
      }
      if (!hero) out.hp = out.maxHp = 0
      for (const slot of equipmentSlots) out[slot] = wire(p[slot])
      for (const [key, value] of Object.entries(out)) if (!value || (typeof value === 'object' && !Object.keys(value).length)) delete out[key]
      return out
    })
    // 同时询问无懈时不说在等谁，免得暴露谁手里有。
    const waiting = room.players.filter((p) => p.pending && !p.pending.quiet).map((p) => p.playerid)
    return {
      seq: room.seq, phase: room.phase, identity: room.identity, mode: room.mode, round: room.round, turn: room.turn, playPhase: room.playPhase,
      ended: room.ended, result: room.result, pile: room.pile.length, discard: room.discard.length,
      action: room.action && { from: room.action.from?.playerid ?? null, targets: ids(room.action.targets) },
      table: room.table.map(({ id, card, by, to, verdict, reply, shown }) => ({ id, card: wireCard(card), by: by.playerid, to: ids(to), verdict, reply, shown })),
      spread: room.spread?.map(({ card, by }) => ({ card: wire(card), by: by?.playerid })),
      players,
      waiting,
      hush: room.players.some((p) => p.pending?.quiet),
      // 只由公开行为算出来的倾向，新手助手判断敌友时用。
      stance: room.stance,
      pending: seat === null ? null : room.players[seat] ? wirePending(room.players[seat]) : null,
      log: room.log.filter((entry) => entry.seq > after && (!entry.only || entry.only.includes(seat))).map((entry) => wireLog(entry, seat)),
    }
  }
  const refuse = (text) => {
    throw Object.assign(Error(text), { refused: true })
  }
  // 提交一个操作。每一项都按当前局面重新核对，不合法就拒绝，局面不变。
  function act(seat, move) {
    const player = room.players[seat]
    if (!player || room.ended) refuse('这局已经结束')
    const { pending } = player
    if (!pending || !move || move.id !== pending.id) refuse('这一步已经过去了')
    const at = (list, i) => (Number.isInteger(i) && i >= 0 && i < list.length ? list[i] : refuse('没有这个选项'))
    if (pending.kind === 'play') return pending.done(playMove(player, move))
    if (move.skip) return pending.skip ? pending.done(null) : refuse('这一步不能跳过')
    if (move.extra !== undefined) return pending.done(at(pending.extras || [], move.extra)[0])
    if (pending.kind === 'players') return pending.done(pending.choices.find((p) => p.playerid === move.pick) || refuse('不能选这个人'))
    if (pending.kind === 'options') return pending.done(at(pending.choices, move.pick)[0])
    if (pending.kind !== 'cards' && pending.kind !== 'sort') return pending.done(at(pending.choices, move.pick))
    const { pick } = move
    if (!Array.isArray(pick) || new Set(pick).size !== pick.length) refuse('请重新选牌')
    if (pending.kind === 'sort') {
      // pick 是全部牌的新次序，前 top 张放牌堆顶。
      const { top } = move
      if (pick.length !== pending.choices.length || !Number.isInteger(top) || top < 0 || top > pick.length || (pending.keep !== undefined && top !== pending.keep)) refuse(pending.keep !== undefined ? '“星”要正好留 ' + pending.keep + ' 张' : '请重新排牌')
      const all = pick.map((i) => at(pending.choices, i))
      return pending.done({ top: all.slice(0, top), rest: all.slice(top) })
    }
    if (pick.length < Math.max(1, pending.min) || pick.length > pending.max) refuse('选的张数不对')
    pending.done(pick.map((i) => at(pending.choices, i)))
  }
  // 换卡面只影响样子，不影响牌局。
  function dress(player, skin) {
    player.skin = skin
    flush()
  }
  function playMove(player, move) {
    if (move.skip) return null
    if (move.skill !== undefined) {
      if (!Object.hasOwn(skills, move.skill) || !canSkill(player, move.skill)) refuse('现在不能发动这个技能')
      return { skill: move.skill }
    }
    const card = [...usable(player), ...player.fields].find((c) => c.no === move.card)
    if (!card) refuse('这张牌不在你手里')
    if (move.recast) {
      if (!handOf(player).includes(card) || !forms(player, card).some((form) => form.name === 'tiesuo')) refuse('这张牌不能重铸')
      return { recast: card }
    }
    const play = uses(player, card).find((way) => way.name === move.name)
    if (!play) refuse('这张牌现在不能这样用')
    if (!targeted.includes(play.name)) return { play, target: null }
    const target = room.players[move.target]
    if (!target || !canTarget(player, play, target)) refuse('不能对这个人使用')
    return { play, target }
  }
  // 界面用：换上从 view() 还原出来的局面，再用同一套规则查询。
  function attach(next) {
    room = next
  }
  return {
    get room() {
      return room
    },
    attach, start, view, act, expire, setAuto, setWary, quit, dress, createPlayer, alive, others, has, handOf, ownOf, usable, zoneOf, suitOf, forms, uses, shaLimit, legal,
    // 新手助手：按电脑玩家的思路给这名玩家出主意。界面拿自己看得到的局面来问，所以用不到别人的手牌和没亮的身份。
    advise: (player) => { room.stance ||= {}; try { return botPlan(player) } catch { return null } },
    leaning: (player, target) => { room.stance ||= {}; try { return hostility(player, target) } catch { return 0 } },
    distanceTo, canTarget, canSkill, bladeVictims, skills, heckle,
    // 供测试直接摆局面用。
    inner: { grant, drawPhase, swapStars, weather, vow,
      shed, make, respond, judge, hurt, begin, finish, draw: drawPhase, discardPhase, handLimit, takeFrom, endPhase, judgment, aimMore, use, answers, stop: () => (room.ended = true), nullified, hostility, playPhase,
      become, dying, recover,
    },
  }
}
