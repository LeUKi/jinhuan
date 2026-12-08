import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseDrawCard, serializeDrawCard } from '../public/draw-card-embed.js'

export async function testLegacyPortraitIsolation({api,db,d1,login,svc,viewer,website,root,ok}) {
  const member = await login('draw-portrait',{group1:false})
  db.exec("INSERT OR IGNORE INTO chat_groups(id,name,created_at) VALUES(8,'测试群',unixepoch())")
  db.prepare('INSERT OR IGNORE INTO chat_members(group_id,user_id,joined_at) VALUES(8,?,unixepoch())').run(member.id)
  db.prepare('DELETE FROM chat_members WHERE group_id=1 AND user_id=?').run(member.id)
  db.exec('DELETE FROM draw_opt_in')
  const manifestPath=join(root,'portraits.json'), assetDir=join(root,'draw-portraits','fixture')
  mkdirSync(assetDir,{recursive:true})
  const editions = ['n','r','sr','ssr','ur','special']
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

  await api('/draw/portraits',404,{user:viewer})
  await api('/draw/portraits/fixture/special/art',404,{user:viewer})
  assert.equal((await api('/draw/my-profile',200,{user:member})).me.in_outer_pool,false)
  assert.deepEqual((await api('/draw/pool-members?q=portrait',200,{user:viewer})).members,[])
  ok('制作名单和纯 8 群成员不自动出现在旧池；旧六阶目录和素材地址已关闭')

  const packId='theme-jinhuan'
  db.prepare('INSERT INTO chat_members(group_id,user_id,joined_at) VALUES(1,?,unixepoch())').run(member.id)
  await api('/draw/opt-out',200,{user:member,method:'PUT',body:{on:false}})
  db.prepare(`INSERT INTO draw_pack_inventory(user_id,pack_id,qty,updated_at) VALUES(?,?,6,unixepoch())
    ON CONFLICT(user_id,pack_id) DO UPDATE SET qty=6`).run(viewer.id,packId)
  db.prepare('UPDATE draw_players SET pity_ssr=0 WHERE user_id=?').run(viewer.id)
  const regular=[]
  for (const [i,roll] of [0,.77,.95,.99,.9999].entries()) {
    const request={uid:viewer.id,requestId:randomUUID(),packId,useInventory:true,ownerIds:[],t:Math.floor(Date.now()/1000)}
    const result=await svc.openDrawPack(d1,request,()=>roll,()=>0)
    const card=result.cards[0]
    assert.equal(card.char_key,'user:'+member.id)
    assert.equal(card.rarity,['N','R','SR','SSR','UR'][i])
    assert.equal(card.portrait,undefined)
    assert.equal((await svc.openDrawPack(d1,request)).cards[0].id,card.id)
    regular.push(card)
  }
  const gift=await api('/draw/gift',200,{user:viewer,method:'POST',body:{code:'CAOSI'}})
  assert.equal(gift.card.char_key,'user:'+member.id)
  ok('同一位有成套绘卡的报名群友可正常抽得旧五档与礼物卡，重试不扣库存')

  const ordinaryShare=serializeDrawCard(regular[4],'测试')
  assert.equal(ordinaryShare,'[draw-card:v2:'+regular[4].id+']\n测试')
  assert.equal(parseDrawCard(ordinaryShare).live,true)
  const userOpts={user:viewer}
  const beforeHome=await api('/draw/home',200,userOpts)
  const beforeCollection=await api('/draw/collection',200,userOpts)
  const beforeBoard=await api('/draw/leaderboard',200,userOpts)
  const legacyBatch=randomUUID()
  const heroIds=[]
  const insertLegacy=db.prepare(`INSERT INTO draw_cards(id,user_id,batch_id,batch_idx,pack_id,theme,char_key,target_user_id,rarity,form_label,serial,score,stats,talents,is_new,favorite,created_at)
    VALUES(?,?,?,?,'theme-jinhuan','jinhuan',?,?,?,'迁移前的画卡',2,100,'[]','[]',1,1,unixepoch()+10)`)
  for (const [i,edition] of editions.entries()) {
    const id=randomUUID().replaceAll('-','').slice(0,16)
    const charKey='portrait:fixture:'+edition
    const rarity=edition==='special'?'UR':edition.toUpperCase()
    insertLegacy.run(id,viewer.id,legacyBatch,i,charKey,member.id,rarity)
    db.prepare(`INSERT INTO draw_collection(user_id,theme,char_key,rarity,count,best_score,best_card_id,first_at,last_at)
      VALUES(?,'jinhuan',?,?,1,100,?,unixepoch(),unixepoch()+10)`).run(viewer.id,charKey,rarity,id)
    heroIds.push(id)
  }
  const id=heroIds.at(-1)
  db.prepare('UPDATE draw_players SET best_card_id=?,best_score=100 WHERE user_id=?').run(id,viewer.id)
  db.exec(readFileSync(join(website,'migrations','0252_heroes.sql'),'utf8'))
  const afterHome=await api('/draw/home',200,userOpts)
  assert.deepEqual(afterHome.recent,beforeHome.recent)
  assert.deepEqual(afterHome.collection_summary,beforeHome.collection_summary)
  assert.ok(!heroIds.includes(afterHome.player.best_card_id))
  const afterCollection=await api('/draw/collection',200,userOpts)
  assert.deepEqual(afterCollection,beforeCollection)
  assert.deepEqual((await api('/draw/collection?theme=jinhuan&rarity=UR&fav=1',200,userOpts)).cards,[])
  const afterBoard=await api('/draw/leaderboard',200,userOpts)
  assert.deepEqual(afterBoard.best_cards,beforeBoard.best_cards)
  assert.deepEqual(afterBoard.collectors,beforeBoard.collectors)
  const replay=await api('/draw/open',200,{user:viewer,method:'POST',body:{request_id:legacyBatch,pack_id:packId}})
  assert.equal(replay.duplicate_request,true)
  assert.deepEqual(replay.cards,[])
  assert.equal(replay.inventory[packId],beforeHome.inventory[packId])
  db.prepare('UPDATE draw_gift_claims SET card_id=? WHERE user_id=? AND code=?').run(id,viewer.id,'CAOSI')
  await api('/draw/gift',409,{user:viewer,method:'POST',body:{code:'CAOSI'}})
  const moved=()=>api('/draw/cards/'+id,404,userOpts)
  assert.equal((await moved()).code,'hero_moved')
  assert.equal((await api('/draw/cards/'+regular[4].id,200,userOpts)).card.id,regular[4].id)
  await api('/draw/cards/'+id+'/favorite',404,{user:viewer,method:'PUT',body:{on:false}})
  assert.equal(db.prepare('SELECT favorite FROM draw_cards WHERE id=?').get(id).favorite,1)
  assert.equal(db.prepare('SELECT favorite FROM heroes_cards WHERE id=?').get(id).favorite,1)
  await api('/draw/cards/'+regular[4].id+'/favorite',200,{user:viewer,method:'PUT',body:{on:true}})
  const mixedBatch=regular[0].batch_id
  db.prepare('UPDATE draw_cards SET batch_id=?,batch_idx=1 WHERE id=?').run(mixedBatch,id)
  const mixed=await api('/draw/open',200,{user:viewer,method:'POST',body:{request_id:mixedBatch,pack_id:packId}})
  assert.deepEqual(mixed.cards.map(c=>c.id),[regular[0].id])
  assert.equal(mixed.inventory[packId],beforeHome.inventory[packId])
  ok('旧首页、藏品、星标、排行榜、已领礼物和纯绘制/混合批次回放排除绘制卡；兼容跳转复用原卡号')
  const legacy='[draw-card:v1:'+id+':UR:jinhuan:99]\n旧姓名\n旧标题\n旧天赋'
  const old=parseDrawCard(legacy)
  assert.equal(old.live,true);assert.ok(!JSON.stringify(old).includes('旧姓名'))
  db.prepare('INSERT OR IGNORE INTO chat_members(group_id,user_id,joined_at) VALUES(8,?,unixepoch()-10)').run(viewer.id)
  const insertMsg=db.prepare('INSERT INTO chat_messages(group_id,user_id,body,reply_to,created_at,updated_at) VALUES(8,?,?,?,unixepoch(),unixepoch())')
  const msg=Number(insertMsg.run(viewer.id,legacy,null).lastInsertRowid)
  const reply=Number(insertMsg.run(viewer.id,'回复',msg).lastInsertRowid)
  db.prepare('INSERT INTO chat_message_favorites(user_id,message_id,created_at) VALUES(?,?,unixepoch())').run(viewer.id,msg)
  const message=id=>api('/chat/groups/8/messages/'+id,200,{user:viewer})
  assert.equal((await message(msg)).message.body,'[draw-card:v2:'+id+']')
  assert.equal((await message(reply)).message.reply_to.text,'[尽欢群像卡]')
  assert.equal((await api('/chat/favorites',200,{user:viewer})).items.find(i=>i.id===msg).body,'[尽欢群像卡]')
  const prepared=await api('/chat/favorites/'+msg+'/prepare',200,{user:viewer,method:'POST',body:{nonce:randomUUID()}})
  assert.equal(prepared.body,'[draw-card:v2:'+id+']')
  const sent=await api('/chat/groups/8/messages',200,{user:viewer,method:'POST',body:prepared})
  assert.equal(sent.message.body,prepared.body)
  assert.notEqual(sent.message.id,msg)
  for (const body of ['普通聊天内容','[draw-card:v1:'+id+':UR:myth:99]\n神话\n标题\n天赋']) {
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
  await assert.rejects(svc.openDrawPack(race,{uid:viewer.id,packId,useInventory:true,
    requestId:randomUUID(),ownerIds:[],t:Math.floor(Date.now()/1000)},()=>.1,()=>0),e=>e.status===409)
  assert.equal(db.prepare('SELECT qty FROM draw_pack_inventory WHERE user_id=? AND pack_id=?').get(viewer.id,packId).qty,1)
  ok('普通群友在开包提交前退出，旧包整笔回滚且不消耗库存')
  const ensureHidden=async() => {
    const hidden=await moved()
    assert.notEqual(hidden?.code,'hero_moved')
    assert.ok(!JSON.stringify(hidden).includes('fixture'))
  }
  await ensureHidden()
  await api('/draw/opt-out',200,{user:member,method:'PUT',body:{on:false}})
  assert.equal((await moved()).code,'hero_moved')
  db.prepare('INSERT INTO chat_bans(group_id,user_id,created_at) VALUES(8,?,unixepoch())').run(member.id);await ensureHidden()
  db.prepare('DELETE FROM chat_bans WHERE group_id=8 AND user_id=?').run(member.id)
  db.prepare('DELETE FROM chat_members WHERE group_id=8 AND user_id=?').run(member.id);await ensureHidden()
  db.prepare('INSERT INTO chat_members(group_id,user_id,joined_at) VALUES(8,?,unixepoch())').run(member.id)
  db.prepare('UPDATE users SET disabled=1 WHERE id=?').run(member.id);await ensureHidden()
  db.prepare('UPDATE users SET disabled=2 WHERE id=?').run(member.id)
  db.prepare('INSERT INTO account_retirements(source_id,target_id,retired_at) VALUES(?,?,unixepoch())').run(member.id,viewer.id)
  await ensureHidden()
  ok('退出、来源群封禁、退群、停用和退休的历史画卡只返回普通 404，旧接口不泄露迁移状态')
}
