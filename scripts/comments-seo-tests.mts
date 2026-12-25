import assert from 'node:assert/strict'
import fs from 'node:fs'
import {onRequest as publicApi} from '../functions/api/comments'
import {onRequest as adminApi} from '../functions/api/admin/comments'
import {validateComment,validTarget,commentKey,createComment,listComments} from '../server/comments'
import {tehranGuides} from '../content/articles/tehran-guides'
import {posts} from '../content/blog'
import {neighborhoods,coverageAreas} from '../content/cities'
import {defaultCityTariffs} from '../pricing/data/city-tariffs'
import type {Env,KVNamespace,PagesContext} from '../server/env'
let passed=0
const check=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);passed++}
class KV implements KVNamespace{
 data=new Map<string,string>();ttls=new Map<string,number|undefined>()
 async get(k:string){return this.data.get(k)??null}
 async put(k:string,v:string,o?:{expirationTtl?:number}){this.data.set(k,v);this.ttls.set(k,o?.expirationTtl)}
 async delete(k:string){this.data.delete(k)}
 async list(o?:{prefix?:string;limit?:number;cursor?:string}){const keys=[...this.data.keys()].filter(k=>k.startsWith(o?.prefix??'')).sort(),start=Number(o?.cursor??0),limit=o?.limit??30;return {keys:keys.slice(start,start+limit).map(name=>({name})),list_complete:start+limit>=keys.length,...(start+limit<keys.length?{cursor:String(start+limit)}:{})}}
}
const kv=new KV(),env:Env={PRICING_KV:kv,ENVIRONMENT:'development',ALLOW_INSECURE_LOCAL_ADMIN:'true'}
const base='http://localhost',input={target:'experience',name:'کاربر آزمایشی',text:'پرسش آزمایشی درباره هماهنگی حمل در تهران',consent:true,website:''}
const req=(path:string,body?:unknown,origin=base)=>new Request(base+path,{method:body===undefined?'GET':'POST',headers:{origin,'content-type':'application/json','cf-connecting-ip':'192.0.2.44'},...(body===undefined?{}:{body:JSON.stringify(body)})})
const ctx=(request:Request,e=env):PagesContext=>({request,env:e,params:{},data:{},next:async()=>new Response(),waitUntil:()=>{}})
const pub=(body:unknown=input)=>publicApi(ctx(req('/api/comments',body)))
const admin=(body:unknown)=>adminApi(ctx(req('/api/admin/comments',body)))
check(validTarget('experience'),true);check(validTarget('blog:'+tehranGuides[0].slug),true);check(validTarget('../admin'),false)
for(const patch of [{name:'x'},{name:'x'.repeat(61)},{text:'short'},{text:'x'.repeat(2001)},{text:'شماره من ۰۹۱۲۳۴۵۶۷۸۹ است تماس بگیرید'},{text:'email user@example.com در این پیام است'},{text:'لینک سایت https://example.com را ببینید'},{website:'bot'},{consent:false},{target:'unknown'}])check(validateComment({...input,...patch}),null)
check((await publicApi(ctx(req('/api/comments',input,'https://evil.example')))).status,401)
check((await pub()).status,201)
let publicPage=await publicApi(ctx(req('/api/comments?target=experience')));let body=await publicPage.json();check(body.comments,[])
const records=await listComments(kv);check(records.comments.length,1);const record=records.comments[0];check(record.status,'pending');check(kv.ttls.get(commentKey(record.target,record.id)),30*86400)
const unauth=await adminApi(ctx(req('/api/admin/comments'),{...env,ENVIRONMENT:'production',ALLOW_INSECURE_LOCAL_ADMIN:undefined}));check([401,503].includes(unauth.status),true)
check((await adminApi(ctx(req('/api/admin/comments',{id:record.id,target:record.target,action:'approve'},'https://evil.example')))).status,401)
check((await admin({id:record.id,target:record.target,action:'approve'})).status,200)
publicPage=await publicApi(ctx(req('/api/comments?target=experience')));body=await publicPage.json();check(body.comments.length,1);check(Object.keys(body.comments[0]).sort(),['createdAt','id','name','text']);check(publicPage.headers.get('cache-control')?.includes('no-store'),true);check(publicPage.headers.get('x-robots-tag')?.includes('noindex'),true);check(publicPage.headers.get('access-control-allow-origin'),null)
check((await admin({id:record.id,target:'experience',action:'reply',reply:'پاسخ آزمایشی تیم سیروان'})).status,200)
body=await (await publicApi(ctx(req('/api/comments?target=experience')))).json();check(body.comments[0].reply,'پاسخ آزمایشی تیم سیروان')
check((await admin({id:record.id,target:'experience',action:'reply',reply:'شماره 09123456789'})).status,422)
check((await admin({id:record.id,target:'experience',action:'reject'})).status,200)
body=await (await publicApi(ctx(req('/api/comments?target=experience')))).json();check(body.comments.length,0);check(kv.ttls.get(commentKey(record.target,record.id)),7*86400)
check((await admin({id:record.id,target:'experience',action:'delete'})).status,200);check(await kv.get(commentKey(record.target,record.id)),null)
check((await pub()).status,201);check((await pub()).status,201);check((await pub()).status,429)
for(const [key,value] of kv.data){check(key.includes('192.0.2.44'),false);check(value.includes('192.0.2.44'),false)}
check((await publicApi(ctx(new Request(base+'/api/comments',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({...input,text:'x'.repeat(13000)})})))).status,413)
check((await publicApi(ctx(req('/api/comments?target=unknown')))).status,422)
check((await publicApi(ctx(req('/api/comments?target=experience&cursor='+'x'.repeat(2050))))).status,422)
check((await admin({id:'../lead',target:'experience',action:'delete'})).status,422)
check((await publicApi(ctx(req('/api/comments?target=experience'),{...env,PRICING_KV:undefined}))).status,503)
// Every new article is substantive, distinct, dated honestly and linked into existing routes.
check(tehranGuides.length,4)
for(const p of tehranGuides){check(posts.filter(x=>x.slug===p.slug).length,1);check(p.sections.length>=7,true);check(p.sections.flatMap(s=>s.paragraphs).join(' ').split(/\s+/).length>=700,true);check(p.publishDate,'2026-10-20');check((p.metaTitle?.length??0)<=60,true);check(p.metaDescription.length<=160,true);check(p.faqs!.length>=2,true);for(const slug of p.relatedPosts??[])check(posts.some(x=>x.slug===slug),true)}
// Kish entry-rules guide: substantive, linked to route/pricing/estimate, Kish CTA on, stated price matches the tariff sheet.
{const k=posts.find(x=>x.slug==='madarek-vorood-khodro-be-kish')!;check(posts.filter(x=>x.slug===k.slug).length,1);check(k.sections.length>=7,true);check(k.sections.flatMap(s=>s.paragraphs).join(' ').split(/\s+/).length>=700,true);check((k.metaTitle?.length??0)<=60,true);check(k.metaDescription.length<=160,true);check(k.faqs!.length>=3,true);const links=k.sections.flatMap(s=>s.links??[]);check(links.some(l=>l.href==='/routes/tehran-kish/'&&l.label==='حمل خودرو تهران به کیش'),true);check(links.some(l=>l.href.startsWith('/pricing/')),true);check(links.some(l=>l.href==='/estimate/'),true);check(k.conversionCta?.variant,'kish');check(defaultCityTariffs.find(c=>c.city==='\u06a9\u06cc\u0634')?.basePrice,90_000_000);check(JSON.stringify(k).includes('۹۰ میلیون تومان'),true);for(const slug of k.relatedPosts??[])check(posts.some(x=>x.slug===slug),true)}
// Tehran neighborhood pages: 12, unique slugs, quadrant parent, phone + price title <=66, unified ETA, local scenarios + fare km, no fleet-presence claims, distinct landmarks.
{const Q=['shargh-tehran','shomal-tehran','gharb-tehran','jonub-tehran'];check(neighborhoods.length,12);check(new Set(coverageAreas.map(c=>c.slug)).size,coverageAreas.length);const words=(n)=>[...n.intro,...(n.scenarios??[]).map(s=>s.text),...n.localFaqs.map(f=>f.a)].join(' ').split(' ').filter(Boolean).length;for(const n of neighborhoods){check(Q.includes(n.parent),true);check(n.metaTitle.includes('۰۹۱۰۲۵۵۷۰۹۲'),true);check(n.metaTitle.includes('قیمت'),true);check(n.metaTitle.length<=66,true);check(n.metaDescription.length<=160,true);check(n.responseTime,'معمولاً ۲۰ تا ۴۵ دقیقه');check((n.scenarios?.length??0)>=3,true);check((n.fareExample?.km??0)>0,true);check(n.landmarks.length>=5,true);check(n.localFaqs.length>=3,true);check(words(n)>=300,true);check(/مستقر|شعبه|پایگاه ما/.test(JSON.stringify(n)),false)}const lm=new Map();for(const n of neighborhoods)for(const l of n.landmarks)lm.set(l,(lm.get(l)??0)+1);check([...lm.values()].every(v=>v<=2),true);check(new Set(neighborhoods.map(n=>n.intro[0])).size,12);check(new Set(neighborhoods.map(n=>n.metaTitle)).size,12);for(const q of Q)check(neighborhoods.some(n=>n.parent===q),true);const cp=fs.readFileSync('app/coverage/[slug]/page.tsx','utf8');check(cp.includes('NeighborhoodTariff'),true);check(cp.includes('childAreas('),true);check(fs.readFileSync('app/coverage/page.tsx','utf8').includes('childAreas('),true);check(fs.readFileSync('app/sitemap.ts','utf8').includes('neighborhoods'),true);check(fs.readFileSync('content/routes.ts','utf8').includes('/blog/madarek-vorood-khodro-be-kish/'),true)}
const css=fs.readFileSync('app/globals.css','utf8'),hero=fs.readFileSync('components/sections/Hero.tsx','utf8')
check((hero.match(/<WhatsAppButton/g)??[]).length,0);check(hero.includes('data-analytics="call-click-hero"'),true);check(hero.includes('href="/estimate/"'),true);check((hero.match(/<h1/g)??[]).length,1);check(hero.includes('sm:hidden'),false);check(css.includes('.glass-copy .hero-actions > a'),false)
check(fs.readFileSync('server/lead-notifications.ts','utf8').includes('postMailer'),true)
check(fs.readFileSync('workers/lead-mailer/wrangler.jsonc','utf8').includes('"workers_dev": false'),true)
check(fs.readFileSync('lib/schema.ts','utf8').includes('aggregateRating:'),false)
check(fs.readFileSync('app/admin/comments/page.tsx','utf8').includes('index:false'),true)
check(fs.readFileSync('app/sitemap.ts','utf8').includes('path: "/reviews/"'),true)
check(fs.readFileSync('components/comments/CommentSection.tsx','utf8').includes('dangerouslySetInnerHTML'),false)
check(fs.readFileSync('components/admin/CommentsAdmin.tsx','utf8').includes('dangerouslySetInnerHTML'),false)
// Pagination bounded to 30 KV reads; pending content is never returned by public endpoint.
for(let i=0;i<35;i++)await createComment(kv,{target:'blog:'+tehranGuides[0].slug,name:'نام آزمایشی',text:'متن آزمایشی برای بررسی صفحه‌بندی'})
const first=await listComments(kv,'blog:'+tehranGuides[0].slug);check(first.comments.length,30);check(Boolean(first.cursor),true);const next=await listComments(kv,'blog:'+tehranGuides[0].slug,first.cursor);check(next.comments.length,5)
check([...kv.data.keys()].some(k=>k.startsWith('lead:')),false)
console.log(`PASS ${passed}; FAIL 0 - moderated comments, privacy, CSRF, Access, bounds, rates, pagination, Tehran content and mailer preservation`)
