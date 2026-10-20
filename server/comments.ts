/** Moderated plain-text comments. No email, phone or raw IP is stored with a comment. */
import { posts } from '../content/blog'
import type { Env, KVNamespace } from './env'
export type CommentState = 'pending' | 'approved' | 'rejected'
export type CommentRecord = { id: string; target: string; name: string; text: string; createdAt: string; status: CommentState; reply?: string }
export type PublicComment = Pick<CommentRecord, 'id' | 'name' | 'text' | 'createdAt' | 'reply'>
const topics = new Set(['experience', ...posts.map(post => 'blog:' + post.slug)])
export const validTarget = (v: unknown): v is string => typeof v === 'string' && topics.has(v)
const digits = (s: string) => s.replace(/[۰-۹٠-٩]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.includes(c) ? '۰۱۲۳۴۵۶۷۸۹'.indexOf(c) : '٠١٢٣٤٥٦٧٨٩'.indexOf(c)))
const privateData = (s: string) => /\b[^\s@]+@[^\s@]+\.[^\s@]+\b/.test(s) || /(?:\d[\s().+-]*){8,}/.test(digits(s))
export function validateComment(v: unknown): {target:string;name:string;text:string} | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null
  const b = v as Record<string,unknown>
  if (!validTarget(b.target) || typeof b.name !== 'string' || typeof b.text !== 'string' || b.consent !== true || (b.website !== undefined && b.website !== '')) return null
  const name=b.name.trim(), text=b.text.trim()
  if (name.length<2 || name.length>60 || text.length<15 || text.length>2000 || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(name+text) || /[\r\n]/.test(name) || /https?:\/\/|www\./i.test(name+text) || privateData(name+text)) return null
  return {target:b.target,name,text}
}
const prefix = (target?:string) => 'comment:v1:' + (target ? target+':' : '')
export const commentKey = (target:string,id:string) => prefix(target)+id
export const validCommentId = (id:unknown): id is string => typeof id==='string' && /^\d{13}-[a-f0-9-]{36}$/.test(id)
export async function createComment(kv:KVNamespace,input:{target:string;name:string;text:string}):Promise<void> {
  const record:CommentRecord={...input,id:String(9999999999999-Date.now()).padStart(13,'0')+'-'+crypto.randomUUID(),createdAt:new Date().toISOString(),status:'pending'}
  await kv.put(commentKey(record.target,record.id),JSON.stringify(record),{expirationTtl:30*86400})
}
export async function listComments(kv:KVNamespace,target?:string,cursor?:string,status?:string):Promise<{comments:CommentRecord[];cursor?:string}> {
  const page=await kv.list({prefix:prefix(target),limit:30,...(cursor?{cursor}:{})})
  const values=await Promise.all(page.keys.map(k=>kv.get(k.name)))
  const comments:CommentRecord[]=[]
  for(const raw of values){try{if(!raw)continue;const r=JSON.parse(raw) as CommentRecord;if(!validTarget(r.target)||!validCommentId(r.id)||!['pending','approved','rejected'].includes(r.status)||typeof r.name!=='string'||typeof r.text!=='string'||!Number.isFinite(Date.parse(r.createdAt))||r.name.length>60||r.text.length>2000||(r.reply!==undefined&&(typeof r.reply!=='string'||r.reply.length>2000)))continue;if(status&&r.status!==status)continue;comments.push(r)}catch{/* Ignore corrupt record, never leak raw data. */}}
  return {comments,...(!page.list_complete&&page.cursor?{cursor:page.cursor}:{})}
}
export const publicComment = (r:CommentRecord):PublicComment=>({id:r.id,name:r.name,text:r.text,createdAt:r.createdAt,...(r.reply?{reply:r.reply}:{})})
/** Best-effort KV abuse throttling, NOT atomic. Cloudflare WAF rate limiting can supplement it. */
export async function commentRateAllowed(env:Env,request:Request):Promise<boolean> {
  const ip=request.headers.get('cf-connecting-ip') ?? (env.ENVIRONMENT==='development'?'local':null)
  if(!ip||!env.PRICING_KV)return false
  const hour=new Date().toISOString().slice(0,13)
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('sirvan-comments:'+hour+':'+ip))),b=>b.toString(16).padStart(2,'0')).join('')
  const key='comment-rate:v1:'+hash
  const used=Number(await env.PRICING_KV.get(key)??'0')
  if(!Number.isSafeInteger(used)||used<0||used>=3)return false
  await env.PRICING_KV.put(key,String(used+1),{expirationTtl:3600})
  return true
}
export async function moderateComment(kv:KVNamespace,b:unknown):Promise<'ok'|'invalid'|'missing'> {
  if(!b||typeof b!=='object'||Array.isArray(b))return 'invalid'
  const data=b as Record<string,unknown>
  if(!validTarget(data.target)||!validCommentId(data.id)||!['approve','reject','delete','reply'].includes(String(data.action)))return 'invalid'
  const key=commentKey(data.target,data.id),raw=await kv.get(key)
  if(!raw)return 'missing'
  const record=JSON.parse(raw) as CommentRecord
  if(record.id!==data.id||record.target!==data.target)return 'invalid'
  if(data.action==='delete'){await kv.delete(key);return 'ok'}
  if(data.action==='reply'){
    if(record.status!=='approved'||typeof data.reply!=='string'||data.reply.trim().length>2000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(data.reply)||privateData(data.reply)||/https?:\/\/|www\./i.test(data.reply))return 'invalid'
    record.reply=data.reply.trim()
  }else record.status=data.action==='approve'?'approved':'rejected'
  await kv.put(key,JSON.stringify(record),{expirationTtl:(record.status==='approved'?365:7)*86400})
  return 'ok'
}
