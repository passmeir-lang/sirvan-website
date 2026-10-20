import assert from 'node:assert/strict'
import fs from 'node:fs'
import mailer from '../workers/lead-mailer/worker.mjs'
import { notifyLead, notificationKey } from '../server/lead-notifications'
import { settingsView, saveNotificationSettings } from '../server/notification-settings'
import type { Env, KVNamespace } from '../server/env'
let passed = 0
const check = (actual: unknown, expected: unknown) => { assert.deepEqual(actual, expected); passed++ }
class KV implements KVNamespace {
  data = new Map<string,string>()
  async get(k:string) { return this.data.get(k) ?? null }
  async put(k:string,v:string) { this.data.set(k,v) }
  async delete(k:string) { this.data.delete(k) }
  async list() { return {keys:[],list_complete:true} }
}
const from='forms@sirvankhodrobar.ir', first='mkhaledian45@gmail.com', second='passme.ir@gmail.com'
const lead={id:'servicecase1',phone:'09100000000',name:'CLIENT_FIXTURE',createdAt:new Date().toISOString()}
const sent: Record<string,string>[] = [], logs:string[]=[]
let failTo='', resultMode='ok', calls=0, externalCalls=0
const originalFetch=globalThis.fetch, originalWarn=console.warn
console.warn=(...args:unknown[])=>logs.push(args.map(String).join(' '))
globalThis.fetch=async()=>{externalCalls++;throw new Error('External REST must not be called')}
const workerEnv={ LEAD_EMAIL:{ async send(message:Record<string,string>) {
  sent.push(message)
  if(message.to===failTo)throw Object.assign(new Error('PRIVATE TOKEN_SENTINEL CLIENT_FIXTURE'),{code:'E_SENDING_DISABLED'})
  if(resultMode==='empty')return undefined
  return {messageId:'fixture-message-'+sent.length}
}}}
const service: NonNullable<Env['LEAD_MAILER']>={async fetch(input,init){calls++;return mailer.fetch(new Request(input,init),workerEnv)}}
const env:Env={PRICING_KV:new KV(),LEAD_MAILER:service,LEAD_EMAIL_PROVIDER:'cloudflare',LEAD_EMAIL_TRANSPORT:'service',LEAD_EMAIL_FROM:from,LEAD_EMAIL_TO:first+',Passme.ir@gmail.com'}
const payload={from,to:first,subject:'TEST',text:'TEST BODY'}
const request=(body:unknown=payload)=>new Request('https://internal/send',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
try {
  const view=await settingsView(env);check(view.email.serviceBindingConfigured,true);check(view.email.cloudflareTokenConfigured,false)
  const report=await notifyLead(env,lead);check(report.email.state,'accepted');check(calls,2);check(sent.length,2);check(sent[1].to,second);check(report.targets?.every(t=>t.providerId?.startsWith('fixture-message-')),true)
  check(sent.every(t=>t.from===from&&t.subject.includes('درخواست تماس')),true)
  check(sent[0].text.includes(lead.phone),true);check(sent[0].text.includes(second),false)
  await notifyLead(env,lead);check(calls,2)
  failTo=second
  const mixed=await notifyLead(env,{...lead,id:'partial'});check(mixed.targets?.[0].state,'accepted');check(mixed.targets?.[1].state,'failed');check(mixed.targets?.[1].message?.includes('E_SENDING_DISABLED'),true)
  const before=calls;failTo='';await notifyLead(env,{...lead,id:'partial'});check(calls,before+1)
  const beforeTest=sent.length
  await notifyLead(env,{...lead,id:'test'},{test:true});check(sent.length,beforeTest+2);check(sent.slice(beforeTest).every(t=>!t.text.includes(lead.phone)&&t.text.includes('پیام آزمایشی')),true);check(await env.PRICING_KV!.get(notificationKey('test')),null)
  // Service mode never falls back to the API token, even if binding is absent.
  const absent=await notifyLead({...env,LEAD_MAILER:undefined,CLOUDFLARE_EMAIL_TOKEN:'TOKEN_SENTINEL',CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32)},{...lead,id:'absent'});check(absent.email.state,'misconfigured')
  const broken:Env={...env,LEAD_MAILER:{async fetch(){throw new TypeError('PRIVATE TOKEN_SENTINEL')}}}
  const failed=await notifyLead(broken,{...lead,id:'broken'});check(failed.email.state,'failed');check(JSON.stringify(failed).includes('PRIVATE'),false)
  const badJson=await notifyLead({...env,LEAD_MAILER:{async fetch(){return new Response('TOKEN_SENTINEL')}}},{...lead,id:'bad-json'});check(badJson.email.state,'failed');check(JSON.stringify(badJson).includes('TOKEN_SENTINEL'),false)
  const timer=globalThis.setTimeout
  try {
    globalThis.setTimeout=((fn: (...args:any[])=>void,ms?:number,...args:any[])=>timer(fn,ms===15000?0:ms,...args)) as typeof setTimeout
    const timeoutEnv:Env={...env,LEAD_MAILER:{async fetch(_input,init){return new Promise<Response>((_,reject)=>{const signal=init!.signal!;const stop=()=>reject(new DOMException('PRIVATE TOKEN_SENTINEL','AbortError'));if(signal.aborted)stop();else signal.addEventListener('abort',stop,{once:true})})}}}
    const timeout=await notifyLead(timeoutEnv,{...lead,id:'timeout'});check(timeout.email.state,'failed');check(timeout.targets![0].message!.includes('MAILER TIMEOUT'),true)
  } finally {globalThis.setTimeout=timer}
  const config=JSON.parse(fs.readFileSync(new URL('../workers/lead-mailer/wrangler.jsonc',import.meta.url),'utf8'))
  check(config.workers_dev,false);check(config.preview_urls,false);check(config.routes,undefined);check(config.triggers,undefined);check(config.send_email[0].allowed_destination_addresses,[first,second]);check(config.send_email[0].name,'LEAD_EMAIL')
  // Saving encrypted panel settings can use the service without any REST credentials.
  const panelEnv={...env,LEAD_SETTINGS_KEY:btoa('K'.repeat(32))}
  const saved=await saveNotificationSettings(panelEnv,{revision:'environment',email:{provider:'cloudflare',enabled:true,from,recipients:[first,second]},telegram:[]})
  check(saved.source,'panel');check(saved.email.serviceBindingConfigured,true)
  check((await notifyLead(panelEnv,{...lead,id:'panel'})).email.state,'accepted')
  const count=sent.length
  check((await mailer.fetch(new Request('https://internal/send'),workerEnv)).status,405)
  check((await mailer.fetch(new Request('https://internal/other',{method:'POST'}),workerEnv)).status,404)
  check((await mailer.fetch(request(),{})).status,503)
  check((await mailer.fetch(new Request('https://internal/send',{method:'POST',body:'{}'}),workerEnv)).status,400)
  for(const patch of [{to:'outsider@example.com'},{to:[first,second]},{from:'attacker@example.com'},{subject:'bad\r\nBcc: x'},{text:'x'.repeat(16001)},{text:''},{subject:''}])check((await mailer.fetch(request({...payload,...patch}),workerEnv)).status,400)
  check((await mailer.fetch(new Request('https://internal/send',{method:'POST',headers:{'content-type':'application/json'},body:'not json'}),workerEnv)).status,400)
  check((await mailer.fetch(request({...payload,text:'x'.repeat(33000)}),workerEnv)).status,413)
  check(sent.length,count)
  resultMode='empty';const unconfirmed=await mailer.fetch(request(),workerEnv);check(unconfirmed.status,502);check((await unconfirmed.json()).code,'UNCONFIRMED');resultMode='ok'
  failTo=first;const rejected=await mailer.fetch(request(),workerEnv);check(rejected.status,502);check((await rejected.json()).code,'E_SENDING_DISABLED');failTo=''
  for(const privateValue of ['TOKEN_SENTINEL','PRIVATE',lead.phone,lead.name,first,second])check(logs.join('\n').includes(privateValue),false)
  check(externalCalls,0)
  console.log(`PASS ${passed}; FAIL 0 - internal binding, no REST fallback, native send, privacy, allowlists, panel, partial retry and test isolation`)
} finally {globalThis.fetch=originalFetch;console.warn=originalWarn}
