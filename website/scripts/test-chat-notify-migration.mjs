import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { initializeChatRealtimeTestDb, applyChatRealtimeTestMigrations } from './chat-realtime-test-db.mjs'

test('0249 backfills visible, addressed messages without queuing historical device pushes', t => {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  initializeChatRealtimeTestDb(db, 248)
  const now = Math.floor(Date.now() / 1000)
  const day = 86400, group = 700, other = 701, anon = 1
  const sender = 801, ann = 802, anna = 803, late = 804, blocked = 805, outsider = 806
  const addUser = db.prepare('INSERT INTO users(id, username, created_at, updated_at) VALUES(?,?,?,?)')
  const addGroup = db.prepare('INSERT OR IGNORE INTO chat_groups(id,name,created_at) VALUES(?,?,?)')
  const join = db.prepare('INSERT INTO chat_members(group_id,user_id,joined_at) VALUES(?,?,?)')
  for (const [id, name] of [[sender,'sender'], [ann,'Ann'], [anna,'Anna'], [late,'late'], [blocked,'blocked'], [outsider,'outsider']]) {
    addUser.run(id, name, now - 60 * day, now)
  }
  for (const gid of [group, other, anon]) {
    addGroup.run(gid, 'fixture-'+gid, now - 60 * day)
    for (const uid of [sender, ann, anna, blocked]) join.run(gid, uid, now - 50 * day)
  }
  db.prepare('INSERT INTO chat_bans(group_id,user_id,created_at) VALUES(?,?,?)').run(group,blocked,now-day)
  const insert = db.prepare('INSERT INTO chat_messages(group_id,user_id,body,reply_to,deleted,created_at,updated_at) VALUES(?,?,?,?,?,?,?) RETURNING id')
  function send(body, { gid = group, uid = sender, reply = null, at = now - day, deleted = 0 } = {}) {
    return insert.get(gid, uid, body, reply, deleted, at, at).id
  }
  const original = send('one', { uid: ann })
  const otherOriginal = send('other group', { gid: other, uid: ann })
  const direct = send('前 [quote=s]@Ann[/quote] [quote]@Ann[/quote] @AnNa. 谢谢！')
  send('only @AnnExtra should be addressed')
  send('mail@ann a.@ann @@ann')
  send('[quote=legacy]@Ann[/quote] no mentions')
  send('repeated @missing followed by ' + Array.from({ length: 20 }, (_, i) => '@missing'+i).join(' ') + ' @Ann')
  send('@' + 'a'.repeat(33))
  send('no cross group replies', { reply: otherOriginal })
  send('@Ann', { at: now - 31 * day })
  send('@Ann', { deleted: 1 })
  send('@outsider @blocked @sender')
  const mixed = send('@ANN @ann @ann', { reply: original })
  const reply = send('reply', { reply: original })
  const recent = send('@ann', { at: now - 29 * day })
  const joined = now - 3600
  send('@late', { at: joined - 1 })
  send('@late', { at: joined })
  join.run(group, late, joined)
  const afterJoin = send('@late', { at: joined })
  const anonParent = send('匿名消息', { gid: anon, uid: ann })
  const anonAt = send('＠当时的角色', { gid: anon })
  db.prepare('INSERT INTO anon_mentions(message_id,user_id) VALUES(?,?)').run(anonAt, anna)
  send('@Ann', { gid: anon }) // 当前用户名无法证明这条旧消息点名的是谁。
  const anonReply = send('reply', { gid: anon, reply: anonParent })
  db.prepare('UPDATE chat_members SET last_read=? WHERE group_id=? AND user_id=?').run(mixed, group, ann)
  db.prepare("INSERT INTO notif_reads(user_id,kind,meme_id,actor_id,at) VALUES(?,'chat_reply',?,?,?)").run(ann,reply,sender,now-day)
  db.prepare('UPDATE users SET notif_read=? WHERE id=?').run(now-28*day,ann)

  assert.deepEqual(applyChatRealtimeTestMigrations(db, 249), ['0249_chat_relevance_notify.sql'])
  const rows = db.prepare('SELECT user_id,message_id,kind,seen_at,created_at,pushed_at FROM chat_relevance ORDER BY message_id,user_id').all()
  assert.deepEqual(rows.map(r => [r.user_id,r.message_id,r.kind]), [
    [anna,direct,'at'], [ann,mixed,'at'], [ann,reply,'reply'], [ann,recent,'at'],
    [late,afterJoin,'at'], [anna,anonAt,'at'], [ann,anonReply,'reply'],
  ])
  assert.deepEqual(rows.filter(r => r.seen_at !== null).map(r => r.message_id), [mixed,reply,recent])
  assert.ok(rows.every(r => r.pushed_at === r.created_at))
  assert.deepEqual(applyChatRealtimeTestMigrations(db, 249), [])
})
