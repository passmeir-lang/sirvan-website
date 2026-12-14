"use client"
import Link from 'next/link'
import { useCallback,useEffect,useId,useRef,useState } from 'react'
import type { PublicComment } from '@/server/comments'
type Page={ok:boolean;comments:PublicComment[];cursor?:string;error?:string}
export function CommentSection({target,title='دیدگاه و پرسش شما',compact=false}:{target:string;title?:string;compact?:boolean}) {
 const id=useId(), mounted=useRef(true), generation=useRef(0)
 const [comments,setComments]=useState<PublicComment[]>([]),[cursor,setCursor]=useState<string>(),[loading,setLoading]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
 const load=useCallback(async(next?:string)=>{const run=++generation.current;setLoading(true);setError('');try{const r=await fetch('/api/comments?'+new URLSearchParams({target,...(next?{cursor:next}:{})}),{cache:'no-store'});const b:Page=await r.json();if(!r.ok||!b.ok)throw new Error(b.error||'دیدگاه‌ها دریافت نشد.');if(mounted.current&&run===generation.current){setComments(old=>next?[...old,...b.comments.filter(c=>!old.some(x=>x.id===c.id))]:b.comments);setCursor(b.cursor)}}catch(e){if(mounted.current&&run===generation.current)setError(e instanceof Error?e.message:'خطا در دریافت دیدگاه‌ها')}finally{if(mounted.current&&run===generation.current)setLoading(false)}},[target])
 useEffect(()=>{const gen=generation;mounted.current=true;void load();return()=>{mounted.current=false;gen.current++}},[load])
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(busy)return;const form=e.currentTarget,data=new FormData(form);setBusy(true);setError('');setMessage('');try{const r=await fetch('/api/comments',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({target,name:data.get('name'),text:data.get('text'),website:data.get('website'),consent:data.get('consent')==='on'})});const b=await r.json();if(!r.ok||!b.ok)throw new Error(b.error||'دیدگاه ثبت نشد.');setMessage(b.message);form.reset()}catch(e){setError(e instanceof Error?e.message:'ارتباط برقرار نشد؛ پیش از تکرار کمی صبر کنید.')}finally{setBusy(false)}}
 const Heading = compact ? 'h3' : 'h2'
 const FormContainer = compact ? 'details' : 'div'
 const input='mt-2 block w-full min-w-0 rounded-xl border border-primary-900/20 bg-white p-3 text-primary-900 focus:outline-none focus:ring-2 focus:ring-accent-500'
 return <section id="comments" aria-labelledby={id} className="comment-section min-w-0 rounded-2xl border border-primary-900/15 bg-surface p-5 md:p-8">
  <Heading id={id} className="text-2xl font-black">{title}</Heading>
  <p className="mt-3 text-sm leading-7 text-primary-500">{compact ? "دیدگاه‌ها پس از بررسی منتشر می‌شوند." : "نام نمایشی و متن پس از بررسی مدیر منتشر می‌شود. شماره تماس، پلاک و اطلاعات خصوصی ننویسید. برای درخواست فوری تماس بگیرید."}</p>
  {loading&&<p role="status" className="mt-4">در حال دریافت دیدگاه‌ها…</p>}
  {!loading&&!error&&!comments.length&&<p className="mt-5 rounded-xl border border-primary-900/10 p-4 text-sm">هنوز دیدگاهی منتشر نشده؛ تجربه یا پرسش شما می‌تواند اولین باشد.</p>}
  <ul className="mt-5 space-y-4">{(compact?comments.slice(0,2):comments).map(c=><li key={c.id} className="rounded-xl border border-primary-900/10 bg-white p-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="break-words">{c.name}</strong><time dateTime={c.createdAt} className="text-xs text-primary-500">{new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeZone:'Asia/Tehran'}).format(new Date(c.createdAt))}</time></div><p className={(compact?"comment-preview ":"")+"mt-3 whitespace-pre-wrap break-words leading-8"}>{c.text}</p>{!compact&&c.reply&&<div className="mt-4 border-r-2 border-accent-500 pr-4"><p className="text-sm font-bold">پاسخ سیروان</p><p className="mt-2 whitespace-pre-wrap break-words leading-8">{c.reply}</p></div>}</li>)}</ul>
  {!compact&&cursor&&<button type="button" disabled={loading} onClick={()=>void load(cursor)} className="mt-4 min-h-11 rounded-xl border border-primary-900/20 px-5 py-3 font-bold">نمایش دیدگاه‌های بیشتر</button>}
  {error&&<p role="alert" className="mt-4 break-words rounded-xl bg-red-50 p-4 text-red-800">{error} <button type="button" onClick={()=>void load()} className="min-h-11 underline">بارگذاری دوبارهٔ دیدگاه‌ها</button></p>}
  {message&&<p role="status" className="mt-4 rounded-xl bg-success-100 p-4 text-success-800">{message}</p>}
  {compact&&<Link href="/reviews/" className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-accent-700 underline">همه دیدگاه‌ها و پاسخ‌ها</Link>}
  <FormContainer className={compact?"mt-2 border-t border-primary-900/10":"mt-6"}>{compact&&<summary className="text-accent-700">تجربه یا پرسشتان را بنویسید</summary>}
  <form onSubmit={submit} className="mt-3 space-y-4">
   {compact&&<p className="text-sm leading-7 text-primary-500">نام و متن منتشر می‌شود؛ شماره تماس و اطلاعات خصوصی ننویسید.</p>}
   <label className="block font-bold" htmlFor={id+'-name'}>نام نمایشی<input id={id+'-name'} name="name" required minLength={2} maxLength={60} autoComplete="nickname" className={input}/></label>
   <label className="block font-bold" htmlFor={id+'-text'}>متن دیدگاه یا پرسش<textarea id={id+'-text'} name="text" required minLength={15} maxLength={2000} rows={5} className={input}/></label>
   <div className="hidden" aria-hidden="true"><label>وب‌سایت<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
   <label className="flex min-h-11 items-start gap-3 text-sm leading-7"><input name="consent" type="checkbox" required className="mt-1 h-5 w-5 shrink-0"/><span>با انتشار عمومی نام نمایشی و متن پس از بررسی مدیر موافقم. <Link href="/privacy/" className="font-bold underline">حریم خصوصی</Link></span></label>
   <button disabled={busy} className="min-h-12 rounded-full bg-accent-500 px-6 py-3 font-black text-primary-900 disabled:opacity-60">{busy?'در حال ثبت…':'ثبت دیدگاه برای بررسی'}</button>
  </form>
  </FormContainer>
 </section>
}
