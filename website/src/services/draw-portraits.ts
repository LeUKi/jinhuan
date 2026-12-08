export const EDITIONS = ['n','r','sr','ssr','ur','special'] as const
export type Edition = typeof EDITIONS[number]
export const EDITION_LABEL: Record<Edition,string> = {n:'普通',r:'稀有',sr:'史诗',ssr:'传说',ur:'炫彩',special:'神圣'}

// 展示已有作品也要重新核验出镜者的资格。来源群中的匿名角色与此处无关。
export const visiblePortrait = `u.kind='user' AND u.disabled=0
  AND EXISTS (SELECT 1 FROM chat_members pcm WHERE pcm.group_id=ps.group_id AND pcm.user_id=ps.user_id)
  AND NOT EXISTS (SELECT 1 FROM chat_bans pcb WHERE pcb.group_id=ps.group_id AND pcb.user_id=ps.user_id)
  AND NOT EXISTS (SELECT 1 FROM draw_opt_out o WHERE o.user_id=u.id)
  AND NOT EXISTS (SELECT 1 FROM account_retirements r WHERE r.source_id=u.id)`
