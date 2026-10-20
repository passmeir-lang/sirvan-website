import assert from "node:assert/strict"
import { onRequest } from "../functions/api/admin/notification-settings"
import { saveNotificationSettings, settingsView, loadNotificationSettings, SETTINGS_KEY } from "../server/notification-settings"
import { notifyLead, notificationKey } from "../server/lead-notifications"
import type { Env, KVNamespace, PagesContext } from "../server/env"
import type { NotificationSettingsInput } from "../lib/notification-settings-types"
let passed = 0
const check = (a: unknown, b: unknown) => { assert.deepEqual(a, b); passed++ }
class KV implements KVNamespace { data = new Map<string,string>(); async get(k:string){return this.data.get(k)??null};async put(k:string,v:string){this.data.set(k,v)};async delete(k:string){this.data.delete(k)};async list(){return {keys:[],list_complete:true}} }
const kv = new KV(), accountId = "a".repeat(32), token = "cf_FIXTURE_ONLY_TOKEN_1234567890", key = btoa("K".repeat(32)), env:Env={PRICING_KV:kv,LEAD_SETTINGS_KEY:key,ENVIRONMENT:"development",ALLOW_INSECURE_LOCAL_ADMIN:"true"}
const lead={id:"aabbccddeeff",createdAt:new Date().toISOString(),phone:"09100000000",name:"TEST CLIENT"}
let input:NotificationSettingsInput={revision:"environment",email:{provider:"cloudflare",enabled:true,accountId,cloudflareToken:token,from:"forms@sirvankhodrobar.ir",recipients:["mkhaledian45@gmail.com","team@example.test"]},telegram:[]}
const calls:{url:string;init:RequestInit;body:Record<string,unknown>}[]=[]
let mode="queued", code=10102, failedRecipient=""
const diagnostics: string[] = [], originalWarn = console.warn
console.warn = (...args: unknown[]) => { diagnostics.push(args.map(String).join(" ")) }
const originalFetch=globalThis.fetch
globalThis.fetch=async(url,init)=>{const body=JSON.parse(String(init?.body));calls.push({url:String(url),init:init!,body});if(String(url).includes('resend'))return Response.json({id:"mock-resend-id"});if(mode==='timeout')return await new Promise<Response>((_,reject)=>{const signal=init!.signal!;const stop=()=>reject(new DOMException('PRIVATE '+token,'AbortError'));if(signal.aborted)stop();else signal.addEventListener('abort',stop,{once:true})});if(mode==='invalid-json')return new Response('PRIVATE '+token,{status:502});if(mode==='network')throw new Error('PRIVATE '+token);if(mode==='http-error')return Response.json({success:false,errors:[{code,message:'PRIVATE '+token}]},{status:code===10004?429:403});if(mode==='malformed')return Response.json({success:true,result:{}});if(mode==='wrong-recipient')return Response.json({success:true,result:{delivered:['other@example.test'],queued:[]}});if(mode==='bounce'||body.to===failedRecipient)return Response.json({success:true,result:{delivered:[],queued:[],permanent_bounces:[body.to]}});return Response.json({success:true,result:{delivered:mode==='delivered'?[body.to]:[],queued:mode==='queued'?[body.to]:[],permanent_bounces:[]}})}
const context=(request:Request):PagesContext=>({request,env,params:{},data:{},next:async()=>new Response(),waitUntil:()=>{}})
const req=(body:unknown)=>new Request('http://localhost/api/admin/notification-settings',{method:'POST',headers:{origin:'http://localhost','content-type':'application/json'},body:JSON.stringify(body)})
try{
 const view=await saveNotificationSettings(env,input);check(view.email.provider,'cloudflare');check(view.email.apiKeyConfigured,false);check(view.email.cloudflareTokenConfigured,true);check(JSON.stringify(view).includes(token),false);check(kv.data.get(SETTINGS_KEY)!.includes(token),false);check(kv.data.get(SETTINGS_KEY)!.includes(key),false);input.revision=view.revision
 const stored=await loadNotificationSettings(env);check(stored.email.cloudflareToken,token)
 const report=await notifyLead(env,lead);check(report.email.state,'accepted');check(calls.length,2);check(calls.every(c=>c.url===`https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`),true);check(calls.every(c=>c.init.redirect==='error'),true);check(calls.every(c=>new Headers(c.init.headers).get('authorization')==='Bearer '+token),true);check(calls.every(c=>typeof c.body.to==='string'),true);check(calls[0].body.from,'forms@sirvankhodrobar.ir');check(String(calls[0].body.text).includes(lead.phone),true);check(calls[0].body.html,undefined);check(kv.data.get(notificationKey(lead.id))!.includes(token),false)
 await notifyLead(env,lead);check(calls.length,2)
 let n=0
 for(const failure of ['network','http-error','malformed','wrong-recipient','bounce']){mode=failure;const failed=await notifyLead(env,{...lead,id:'badcase'+n++});check(failed.email.state,'failed');check(JSON.stringify(failed).includes(token),false);check(Boolean(failed.targets?.[0].message),true)}
 for(const value of [10101,10102,10103,10105,10203,10004]){mode='http-error';code=value;const failed=await notifyLead(env,{...lead,id:'code'+value});check(failed.email.state,'failed');check(Boolean(failed.targets?.[0].message),true);check(JSON.stringify(failed).includes('PRIVATE'),false)}
 mode='network';const network=await notifyLead(env,{...lead,id:'diag-network'});check(network.targets![0].message!.includes('CFMAIL_FETCH_EXCEPTION'),true);check(network.targets![0].message!.includes('PHASE=request'),true)
 mode='invalid-json';const invalid=await notifyLead(env,{...lead,id:'diag-json'});check(invalid.targets![0].message!.includes('CFMAIL_INVALID_JSON HTTP=502'),true);check(invalid.targets![0].message!.includes('PHASE=response_body'),true)
 const originalTimer=globalThis.setTimeout
 try { globalThis.setTimeout=((fn: (...args: any[])=>void,ms?:number,...args:any[])=>originalTimer(fn,ms===8000?0:ms,...args)) as typeof setTimeout;mode='timeout';const timeout=await notifyLead(env,{...lead,id:'diag-timeout'});check(timeout.targets![0].message!.includes('CFMAIL_TIMEOUT'),true) } finally {globalThis.setTimeout=originalTimer}
 check(diagnostics.some(line=>line.includes('"httpStatus":403')&&line.includes('"code":10102')),true)
 for(const secret of [token,lead.phone,lead.name,'mkhaledian45@gmail.com','team@example.test',accountId,'PRIVATE'])check(diagnostics.join('\n').includes(secret),false)
 mode='delivered';failedRecipient='team@example.test';const mixed=await notifyLead(env,{...lead,id:'partial'});check(mixed.email.state,'failed');check(mixed.targets?.[0].state,'accepted');check(mixed.targets?.[1].state,'failed');const before=calls.length;failedRecipient='';await notifyLead(env,{...lead,id:'partial'});check(calls.length,before+1)
 const bads=[{accountId:'../attacker'},{accountId:'abc'},{cloudflareToken:'<bad>'},{provider:'other'},{accountId:''},{clearCloudflareToken:true}]
 for(const patch of bads){const response=await onRequest(context(req({action:'save',settings:{...input,email:{...input.email,cloudflareToken:undefined,...patch}}})));check(response.status,422);check(JSON.stringify(await response.json()).includes(token),false)}
 const retained=await saveNotificationSettings(env,{...input,email:{...input.email,cloudflareToken:undefined}});check((await loadNotificationSettings(env)).email.cloudflareToken,token);input.revision=retained.revision
 mode='queued';const beforeTest=calls.length;const test=await onRequest(context(req({action:'test',revision:input.revision})));check(test.status,200);check(calls.length,beforeTest+2);check(calls.slice(beforeTest).every(c=>String(c.body.text).includes('پیام آزمایشی')&&!String(c.body.text).includes(lead.phone)),true);check([...kv.data.keys()].some(k=>k.startsWith('lead:')||k.startsWith('stat:')),false)
 const resend=await saveNotificationSettings(env,{...input,email:{...input.email,provider:'resend',apiKey:'re_TEST_KEY_123456',cloudflareToken:undefined}});check(resend.email.provider,'resend');check(resend.email.cloudflareTokenConfigured,true);const r=await notifyLead(env,{...lead,id:'switch-resend'});check(r.email.state,'accepted');check(calls[calls.length-1].url.includes('api.resend.com'),true)
 const old=await saveNotificationSettings(env,{revision:resend.revision,email:{enabled:true,from:'leads@example.test',recipients:['old@example.test']},telegram:[]});check(old.email.provider,'resend');check((await loadNotificationSettings(env)).email.cloudflareToken,token)
 const off=await saveNotificationSettings(env,{revision:old.revision,email:{provider:'cloudflare',enabled:false,from:'',recipients:[],clearCloudflareToken:true},telegram:[]});check(off.email.cloudflareTokenConfigured,false);check(off.email.apiKeyConfigured,true)
 const envOnly:Env={PRICING_KV:new KV(),LEAD_EMAIL_PROVIDER:'cloudflare',CLOUDFLARE_ACCOUNT_ID:accountId,CLOUDFLARE_EMAIL_TOKEN:token,LEAD_EMAIL_FROM:'forms@sirvankhodrobar.ir',LEAD_EMAIL_TO:'mkhaledian45@gmail.com'};check((await settingsView(envOnly)).email.provider,'cloudflare');check((await notifyLead(envOnly,{...lead,id:'env-config'})).email.state,'accepted')
 // Read an actual v1 encrypted record with no new provider fields.
 const legacyRecord=await loadNotificationSettings(env);delete legacyRecord.email.provider;delete legacyRecord.email.accountId;delete legacyRecord.email.cloudflareToken;legacyRecord.email.enabled=true;legacyRecord.email.from='legacy@example.test';legacyRecord.email.recipients=['owner@example.test'];legacyRecord.email.apiKey='re_OLD_STORED_KEY_123456'
 const aes=await crypto.subtle.importKey('raw',new TextEncoder().encode('K'.repeat(32)),'AES-GCM',false,['encrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12)), ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(SETTINGS_KEY)},aes,new TextEncoder().encode(JSON.stringify(legacyRecord)))
 const b64=(v:Uint8Array)=>btoa(Array.from(v,b=>String.fromCharCode(b)).join(''))
 await kv.put(SETTINGS_KEY,JSON.stringify({v:1,iv:b64(iv),data:b64(new Uint8Array(ciphertext))}))
 const oldView=await settingsView(env);check(oldView.email.provider,'resend');check(oldView.email.apiKeyConfigured,true);check(oldView.email.cloudflareTokenConfigured,false)
 const noConfig=await settingsView({PRICING_KV:new KV()});check(noConfig.email.provider,'cloudflare');check(noConfig.email.enabled,false)
 console.log(`PASS ${passed}; FAIL 0 — Cloudflare recipient-specific acceptance, errors, encryption, no redirect/secret leakage, independent failure, retries, tests and Resend compatibility`)
}finally{globalThis.fetch=originalFetch;console.warn=originalWarn}
