const roomName = '地狱修罗'
export const abyssJoinCopy = '本群聊每日清空成员、清空消息。每天首次入群时随机获得一个地狱身份，累计等级加一级。为 XP 高涨、压抑不得已的地狱腹黑变态开放的专属场所。希望不要截图、不要留痕，一切都在地狱里就好了。'
const labels = {login_days:'累计登录',messages:'群聊发言总数',posts:'发帖',participation:'评论与短回应',received:'收到的互动',contribution:'社区贡献分'}
const units = {login_days:'天',messages:'条',posts:'帖',participation:'条',received:'次',contribution:'分'}
const rank = ['未评级','基础 1 级','基础 2 级','基础 3 级','特殊 4 级','特殊 5 级']
const number = new Intl.NumberFormat('zh-CN')
const count = (value,key) => number.format(value ?? 0)+' '+units[key]
const asset = '/chat-abyss/'

export function abyssBadge(h,visits,identity) {
  if (!visits || !identity) return null
  return h('span',{class:'abyss-title',title:identity+' · 累计 '+number.format(visits)+' 天成功入群'},
    h('img',{src:asset+'badge.webp',alt:'',width:23,height:22}),
    h('span',{class:'abyss-badge-name'},identity),h('span',{class:'abyss-badge-level'},'Lv.'+number.format(visits)))
}

const milestones=[1,3,7,15,30,50,100]
export function abyssLevelTable(h,visits=0,identity=null) {
  const next=milestones.find(level=>level>visits)
  return h('details',{class:'abyss-levels'},
    h('summary',null,'地狱修罗等级表',visits>0&&h('span',{class:'abyss-badge-level'},'Lv.'+number.format(visits))),
    identity&&h('p',null,'今日身份 ',h('strong',null,identity)),
    h('p',null,'北京时间每天首次成功入群加 1 级并刷新身份。等级按入群天数累计。'),
    h('table',null,
      h('thead',null,h('tr',null,h('th',{scope:'col'},'等级里程碑'),h('th',{scope:'col'},'累计入群'))),
      h('tbody',null,...milestones.map(level=>h('tr',null,h('th',{scope:'row'},'Lv.'+level),h('td',null,level+' 天'))))),
    next&&visits>0&&h('p',{class:'muted'},'距 Lv.'+next+' 还差 '+(next-visits)+' 个入群日。'),
    h('p',{class:'muted'},'到达 Lv.100 后仍可继续升级。'))
}

export function renderActivity(host,{h,api,filter}={}) {
  const keys=Object.keys(labels)
  async function load() {
    host.replaceChildren(h('p',{role:'status',class:'muted'},'正在读取活跃等级…'))
    try {
      const {activity:a,requirements,abyss_visits,abyss_identity}=await api('/me/activity')
      const next=requirements.find(r=>r.level>a.level)
      const metrics=(filter?.length?filter:keys).filter(k=>Object.hasOwn(labels,k))
      const row=(target)=>h('li',null,h('strong',null,rank[target.level]),h('span',null,
        Object.entries(target).filter(([k])=>k!=='level').map(([k,min])=>labels[k]+' '+count(min,k)).join(' · ')))
      host.replaceChildren(
        h('div',{class:'abyss-activity-heading'},h('h2',null,a.name)),
        h('dl',{class:'abyss-metrics'},...metrics.map(k=>h('div',null,h('dt',null,labels[k]),h('dd',null,count(a[k],k))))),
        next && h('p',{class:'abyss-next'},'升到 '+rank[next.level]+' 还需 '+Object.entries(next)
          .filter(([k,v])=>k!=='level'&&a[k]<v).map(([k,v])=>labels[k]+' '+count(v-a[k],k)).join('、')),
        h('details',null,h('summary',null,'等级门槛和统计口径'),
          h('ol',{class:'abyss-rules'},...requirements.map(row)),
          h('p',{class:'muted'},'登录日按北京时间去重。群聊发言统计所有群的普通消息；通知和机器人消息不计。历史登录日按可核实的访问与发言记录补计。'),
          h('p',{class:'muted'},'每篇发帖 10 分，评论或短回应每条 2 分。点赞和表情回应按帖子合并，每帖 1 分，最多 30 分。自己的帖子每位互动成员计 2 分，已上线的社区建议每条 25 分。自评与自赞不计。')),
        abyssLevelTable(h,abyss_visits,abyss_identity))
    } catch (e) {
      host.replaceChildren(h('p',{role:'alert'},e.message),h('button',{class:'btn btn-ghost',type:'button',onclick:load},'重试'))
    }
  }
  void load()
}

export function abyssApplication(h,api,room,{onBack,onJoin,onRoulette,token}) {
  const check=h('input',{type:'checkbox'})
  const status=h('p',{class:'abyss-app-status',role:'status'},'正在检查入群资格…')
  const submit=h('button',{type:'button',class:'btn abyss-primary',disabled:true},'申请加入')
  const gate=h('dl',{class:'abyss-metrics'})
  const invite=h('p',{class:'abyss-invitation-status',role:'status',hidden:!token},'正在核对邀请…')
  let eligible=false
  const update=()=>{submit.disabled=!(eligible&&check.checked)}
  check.addEventListener('change',update)
  const root=h('div',{class:'abyss-apply'},
    h('div',{class:'abyss-apply-banner'},h('h2',null,roomName)),
    h('p',null,abyssJoinCopy),
    h('p',{class:'abyss-note'},'北京时间每天 00:00 清空。每人每天首次成功加入计一次。'),
    abyssLevelTable(h,room.abyss?.visits,room.abyss?.identity),
    invite,gate,status,
    h('label',{class:'abyss-ack'},check,'我已成年，了解清空规则，自愿加入'),
    h('div',{class:'abyss-actions'},submit,onRoulette&&h('button',{type:'button',class:'btn btn-ghost',onclick:onRoulette},'进入地狱赌桌'),onBack&&h('button',{type:'button',class:'btn btn-ghost',onclick:onBack},'返回群聊')))
  async function load() {
    try {
      const info=await api('/chat/abyss')
      if(info.id!==room.id) throw new Error('群已刷新，请重新打开')
      gate.replaceChildren(...[['login_days',15],['messages',252]].map(([k,min])=>h('div',null,
        h('dt',null,labels[k]),h('dd',null,count(info[k],k),' / '+number.format(min)))))
      eligible=!!info.open&&info.login_days>=15&&info.messages>=252
      status.textContent=eligible?'基础 3 级已达标，确认后直接入群。':'需达到基础 3 级。'
      if(info.joined) onJoin()
    } catch (e) {status.textContent=e.message}
    update()
  }
  if(token) api('/chat/abyss/invite/'+encodeURIComponent(token)).then(result=>{
    invite.textContent=result.id===room.id?'今日邀请有效，达标后可自愿申请。':'邀请不适用于此群。'
  },()=>{invite.textContent='邀请已过期。仍可按公开申请条件加入今日群聊。'})
  submit.addEventListener('click',async()=>{
    submit.disabled=true
    try {
      await api('/chat/groups/'+room.id+'/join-req',{method:'POST',body:{adult_content_ack:true}})
      onJoin()
    } catch(e) {status.textContent=e.message;update()}
  })
  void load()
  return root
}

export function parseAbyssInvite(text,origin) {
  try {
    const url=new URL(text.trim(),origin)
    const match=/^\/chat\/(\d+)\?abyss=[a-f0-9]{36}$/.test(url.pathname+url.search)
    return url.origin===origin&&match&&!url.hash ? url.pathname+url.search : null
  } catch {return null}
}

export function abyssInviteCard(h,href,preview=false) {
  return h(preview?'div':'a',{class:'abyss-card',href:preview?null:href,'data-link':preview?null:''},
    h('span',null,h('strong',null,roomName),
      h('span',null,'仅当天有效 · 基础 3 级'),
      h('span',{class:'abyss-card-cta'},'查看并申请')))
}

export function abyssShareDialog(host,{h,api,groups,gid,toast,close}) {
  const targets=groups.filter(g=>g.id!==gid)
  const select=h('select',{class:'input','aria-label':'选择要发送邀请的群聊'},
    h('option',{value:''},'选择群聊'),...targets.map(g=>h('option',{value:g.id},g.name)))
  const status=h('p',{role:'status',class:'muted'},'正在生成今日邀请…')
  const copy=h('button',{class:'btn btn-ghost',type:'button',disabled:true},'复制链接')
  const send=h('button',{class:'btn abyss-primary',type:'button',disabled:true},'发送邀请卡')
  let href=''
  host.replaceChildren(h('div',{class:'abyss-share'},
    abyssInviteCard(h,null,true),h('label',null,'分享到群聊',select),status,
    h('div',{class:'abyss-actions'},send,copy)))
  api('/chat/abyss/invite',{method:'POST'}).then(result=>{
    href=new URL(result.url,location.origin).href
    copy.disabled=false
    send.disabled=!select.value
    status.textContent='接收者可以自愿申请加入。邀请北京时间 00:00 失效。'
  },e=>{status.textContent=e.message})
  select.addEventListener('change',()=>{send.disabled=!href||!select.value})
  copy.addEventListener('click',async()=>{
    try {await navigator.clipboard.writeText(href);toast('已复制今日邀请链接','ok')}
    catch {status.replaceChildren(h('input',{class:'input',value:href,readonly:true,'aria-label':'今日邀请链接',onfocus:e=>e.currentTarget.select()}))}
  })
  send.addEventListener('click',async()=>{
    if(!href||!select.value)return
    send.disabled=true
    try {
      await api('/chat/groups/'+select.value+'/messages',{method:'POST',body:{body:href,command_id:crypto.randomUUID()}})
      toast('邀请卡已发到所选群聊','ok')
      close()
    } catch (e) {status.textContent=e.message;send.disabled=false}
  })
}
