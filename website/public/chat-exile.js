const clock = new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Shanghai'})

export function exileVoteCard(m,{h,icon,api,toast,onRemoval}) {
  if(m.deleted) return h('div',{class:'cm-welcome',role:'note'},'驱逐投票已撤回')
  const content=h('div',{class:'chat-exile-details'})
  const root=h('div',{class:'ca-message chat-exile-card'},
    h('div',{class:'ca-message-body'},icon('vote'),h('div',null,h('small',null,'驱逐投票'),h('strong',null,m.body))),content)
  let data=m.exile
  let timer
  onRemoval(root,()=>clearTimeout(timer))
  function draw() {
    clearTimeout(timer)
    if(!data) {content.replaceChildren();return}
    const left=data.expires_at*1000-Date.now()
    const approved=data.state==='approved'
    const open=data.state==='open'&&left>0
    const footer=approved?'投票通过 · 本群禁言 10 分钟':open?'北京时间 '+clock.format(data.expires_at*1000)+' 截止':'投票已结束'
    const receipt=data.my_vote===1?'你已投同意':data.my_vote===0?'你已投不同意':''
    const voteButton=(agree,label)=>h('button',{type:'button',class:'btn btn-ghost sm',onclick:async ()=>{
      const buttons=content.querySelectorAll('button')
      buttons.forEach(button=>{button.disabled=true})
      try {
        data=await api('/chat/groups/'+m.group_id+'/exile/'+m.id+'/vote',{method:'POST',body:{agree}})
        draw()
      } catch(e) {
        toast(e.message,'err')
        buttons.forEach(button=>{button.disabled=false})
      }
    }},label)
    content.replaceChildren(
      h('p',{role:'status'},'同意 '+data.yes+' / 4 · 不同意 '+data.no),
      h('p',{class:'muted'},footer,receipt?' · '+receipt:null),
      ...(open&&data.my_vote===null?[h('div',{class:'chat-exile-vote-actions'},voteButton(true,'同意'),voteButton(false,'不同意'))]:[]))
    if(open) timer=setTimeout(draw,left+50)
  }
  draw()
  return root
}
