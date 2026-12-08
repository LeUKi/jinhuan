import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseDrawCard, serializeDrawCard } from '../public/draw-card-embed.js'

export async function testPortraits({api,db,d1,login,svc,viewer,website,root,origin,ok}) {
  const member = await login('draw-portrait',{group1:false})
  db.exec("INSERT OR IGNORE INTO chat_groups(id,name,created_at) VALUES(8,'测试群',unixepoch())")
  db.prepare('INSERT OR IGNORE INTO chat_members(group_id,user_id,joined_at) VALUES(8,?,unixepoch())').run(member.id)
  db.prepare('DELETE FROM chat_members WHERE group_id=1 AND user_id=?').run(member.id)
  db.exec('DELETE FROM draw_opt_in')
  const manifestPath=join(root,'portraits.json'), assetDir=join(root,'draw-portraits','fixture')
  mkdirSync(assetDir,{recursive:true})
  const editions = ['n','r','sr','ssr','ur','special'], names = ['普通','稀有','史诗','传说','炫彩','神圣']
  const kinds = ['tap','hold','trace','swipe','align','pulse'], images = ['game','china','anime','myth','tech','world']
  const set={key:'fixture',user_id:member.id,group_id:8,label:'模拟星台',cards:editions.map((edition,i) => {
    copyFileSync(join(website,'public','draw-bg',images[i]+'.webp'),join(assetDir,edition+'.webp'))
    return {edition,title:'测试卡'+i,story:'星台短篇'+i,art:'/draw-portraits/fixture/'+edition+'.webp',
      interaction:{kind:kinds[i],label:'打开'+i,result:'星台亮起'+i,color:'#765543'}}
  })}
  const save=(sets) => writeFileSync(manifestPath,JSON.stringify({version:1,sets}))
  const importData=(...args) => spawnSync(process.execPath,[join(website,'scripts/import-draw-portraits.mjs'),
    '--db',join(root,'data/db/meme-hall.sqlite'),'--manifest',manifestPath,'--assets',root,'--apply-migration',...args],{encoding:'utf8'})
  save([set])
  const dry=importData('--dry-run'); assert.equal(dry.status,0,dry.stderr)
  assert.equal(db.prepare('SELECT count(*) AS n FROM draw_portrait_sets').get().n,0)
  const imported=importData(); assert.equal(imported.status,0,imported.stderr)
  assert.equal(JSON.parse(importData().stdout).changed_rows,0)
  save([{...set,user_id:viewer.id}])
  assert.notEqual(importData().status,0)
  assert.equal(db.prepare("SELECT user_id FROM draw_portrait_sets WHERE set_key='fixture'").get().user_id,member.id)
  ok('六幅图与卡文事务导入，预演回滚、重跑幂等，拒绝重绑定')
  const book=()=>api('/draw/portraits',200,{user:viewer})
  assert.deepEqual((await book()).cards.map(c=>c.edition_name),names)
  assert.equal((await api('/draw/my-profile',200,{user:member})).me.in_outer_pool,true)
  assert.deepEqual((await api('/draw/pool-members?q=portrait',200,{user:viewer})).members.map(m=>m.id),[member.id])
  ok('纯 8 群成员无需报名即可进入已绑定套卡，图鉴六种形态可查询')

  db.prepare(`INSERT INTO draw_pack_inventory(user_id,pack_id,qty,updated_at) VALUES(?,'theme-jinhuan',6,unixepoch())
    ON CONFLICT(user_id,pack_id) DO UPDATE SET qty=6`).run(viewer.id)
  db.prepare('UPDATE draw_players SET pity_ssr=0 WHERE user_id=?').run(viewer.id)
  const obtained=[]
  for (const [i,first] of [0,.77,.95,.99,.9999,.9999].entries()) {
    const request={uid:viewer.id,requestId:randomUUID(),packId:'theme-jinhuan',useInventory:true,ownerIds:[],t:Math.floor(Date.now()/1000)}
    const rolls=[first,i===5?.249:.25]
    const draw=await svc.openDrawPack(d1,request,()=>rolls.shift()??.5,()=>0)
    const card=draw.cards[0]
    assert.equal(card.char_key,'portrait:fixture:'+editions[i])
    assert.equal(card.portrait.edition_name,names[i]);assert.equal(card.portrait.kind,kinds[i])
    assert.equal(card.title,set.cards[i].title);assert.equal(card.blurb,set.cards[i].story)
    assert.equal(card.target_user_id,member.id);assert.ok(card.is_new)
    assert.equal((await svc.openDrawPack(d1,request)).cards[0].id,card.id)
    const art=await fetch(origin+card.portrait.art,{headers:{cookie:viewer.cookie}})
    assert.equal(art.status,200);assert.equal(art.headers.get('content-type'),'image/webp')
    assert.equal(Buffer.from(await art.arrayBuffer()).toString('ascii',8,12),'WEBP')
    obtained.push(card)
  }
  assert.deepEqual((await book()).cards.map(c=>c.best_card_id),obtained.map(c=>c.id))
  assert.equal(db.prepare("SELECT qty FROM draw_pack_inventory WHERE user_id=? AND pack_id='theme-jinhuan'").get(viewer.id).qty,0)
  ok('真实开包逐一获得六张，炫彩与神圣各自计数，按边界 75%/25% 分流，幂等重试不再扣库存')
  const card=obtained[5],detail=()=>api('/draw/cards/'+card.id,200,{user:viewer})
  const share=serializeDrawCard(card,'测试')
  assert.equal(share,'[draw-card:v2:'+card.id+']\n测试');assert.equal(parseDrawCard(share).live,true)
  const legacy='[draw-card:v1:'+card.id+':UR:jinhuan:99]\n旧姓名\n旧标题\n旧天赋'
  const old=parseDrawCard(legacy)
  assert.equal(old.live,true);assert.ok(!JSON.stringify(old).includes('旧姓名'))
  db.prepare('INSERT OR IGNORE INTO chat_members(group_id,user_id,joined_at) VALUES(8,?,unixepoch()-10)').run(viewer.id)
  assert.equal((await api('/draw/my-profile',200,{user:viewer})).me.in_outer_pool,false)
  const insertMsg=db.prepare('INSERT INTO chat_messages(group_id,user_id,body,reply_to,created_at,updated_at) VALUES(8,?,?,?,unixepoch(),unixepoch())')
  const msg=Number(insertMsg.run(viewer.id,legacy,null).lastInsertRowid)
  const reply=Number(insertMsg.run(viewer.id,'回复',msg).lastInsertRowid)
  db.prepare('INSERT INTO chat_message_favorites(user_id,message_id,created_at) VALUES(?,?,unixepoch())').run(viewer.id,msg)
  const message=id=>api('/chat/groups/8/messages/'+id,200,{user:viewer})
  assert.equal((await message(msg)).message.body,'[draw-card:v2:'+card.id+']')
  assert.equal((await message(reply)).message.reply_to.text,'[尽欢群像卡]')
  assert.equal((await api('/chat/favorites',200,{user:viewer})).items.find(i=>i.id===msg).body,'[尽欢群像卡]')
  const prepared=await api('/chat/favorites/'+msg+'/prepare',200,{user:viewer,method:'POST',body:{nonce:randomUUID()}})
  assert.equal(prepared.body,'[draw-card:v2:'+card.id+']')
  const sent=await api('/chat/groups/8/messages',200,{user:viewer,method:'POST',body:prepared})
  assert.equal(sent.message.body,prepared.body)
  assert.notEqual(sent.message.id,msg)
  for (const body of ['普通聊天内容','[draw-card:v1:'+card.id+':UR:myth:99]\n神话\n标题\n天赋']) {
    const n=Number(insertMsg.run(viewer.id,body,null).lastInsertRowid)
    assert.equal((await message(n)).message.body,body)
  }
  assert.equal(db.prepare('SELECT body FROM chat_messages WHERE id=?').get(msg).body,legacy)
  ok('历史群像在聊天、回复引用、收藏预览均移除旧身份快照，原聊天记录完整保留')
  const race=Object.create(d1)
  race.batch=async stmts => {
    db.prepare('INSERT OR IGNORE INTO draw_opt_out(user_id,at) VALUES(?,unixepoch())').run(member.id)
    return d1.batch(stmts)
  }
  db.prepare("UPDATE draw_pack_inventory SET qty=1 WHERE user_id=? AND pack_id='theme-jinhuan'").run(viewer.id)
  await assert.rejects(svc.openDrawPack(race,{uid:viewer.id,packId:'theme-jinhuan',useInventory:true,
    requestId:randomUUID(),ownerIds:[],t:Math.floor(Date.now()/1000)},()=>.1,()=>0),e=>e.status===409)
  assert.equal(db.prepare("SELECT qty FROM draw_pack_inventory WHERE user_id=? AND pack_id='theme-jinhuan'").get(viewer.id).qty,1)
  ok('扣库存前成员刚退出，整包回滚且不扣背包')
  const ensureHidden=async() => {
    assert.equal((await book()).cards.length,0)
    const current=(await detail()).card
    assert.equal(current.char_key,'user:hidden');assert.equal(current.target_user_id,null);assert.equal(current.portrait,undefined)
    assert.equal((await fetch(origin+card.portrait.art,{headers:{cookie:viewer.cookie}})).status,404)
    const binder=(await api('/draw/collection',200,{user:viewer})).binder
    assert.equal(binder.find(c=>c.best_card_id===card.id).char_key,'user:hidden')
  }
  await api('/draw/opt-out',200,{user:member,method:'PUT',body:{on:true}}); await ensureHidden()
  await api('/draw/opt-out',200,{user:member,method:'PUT',body:{on:false}})
  db.prepare('DELETE FROM draw_opt_in WHERE user_id=?').run(member.id)
  assert.equal((await detail()).card.portrait.edition,'special')
  db.prepare('INSERT INTO chat_bans(group_id,user_id,created_at) VALUES(8,?,unixepoch())').run(member.id);await ensureHidden()
  db.prepare('DELETE FROM chat_bans WHERE group_id=8 AND user_id=?').run(member.id)
  db.prepare('DELETE FROM chat_members WHERE group_id=8 AND user_id=?').run(member.id);await ensureHidden()
  db.prepare('INSERT INTO chat_members(group_id,user_id,joined_at) VALUES(8,?,unixepoch())').run(member.id)
  db.prepare('UPDATE users SET disabled=1 WHERE id=?').run(member.id);await ensureHidden()
  db.prepare('UPDATE users SET disabled=2 WHERE id=?').run(member.id)
  db.prepare('INSERT INTO account_retirements(source_id,target_id,retired_at) VALUES(?,?,unixepoch())').run(member.id,viewer.id)
  await ensureHidden()
  ok('退出、来源群封禁、退群、停用及退休逐一验证：卡图、详情、群聊快照与个人卡册隐去人物')
}
