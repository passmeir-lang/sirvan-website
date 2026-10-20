import type { PagesContext } from '../../server/env'
import { guarded,jsonResponse,jsonError,readJsonBody,methodNotAllowed } from '../../server/http'
import { validTarget,validateComment,createComment,listComments,publicComment,commentRateAllowed } from '../../server/comments'
export const onRequest=(ctx:PagesContext):Promise<Response>=>guarded(async()=>{
 const {request,env}=ctx
 if(!['GET','POST'].includes(request.method))return methodNotAllowed(['GET','POST'])
 if(!env.PRICING_KV)return jsonError('kv_unavailable','بخش دیدگاه‌ها موقتاً در دسترس نیست.')
 if(request.method==='GET'){
  const url=new URL(request.url),target=url.searchParams.get('target'),cursor=url.searchParams.get('cursor')??undefined
  if(!validTarget(target)||(cursor&&cursor.length>2048))return jsonError('validation_failed')
  const page=await listComments(env.PRICING_KV,target,cursor,'approved')
  return jsonResponse({ok:true,comments:page.comments.map(publicComment),cursor:page.cursor})
 }
 if(request.headers.get('origin')!==new URL(request.url).origin||request.headers.get('sec-fetch-site')==='cross-site')return jsonError('unauthorized')
 if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return jsonError('validation_failed')
 const body=await readJsonBody(request,12000);if(!body.ok)return body.response
 const input=validateComment(body.value)
 if(!input)return jsonError('validation_failed','نام ۲ تا ۶۰ نویسه و دیدگاه ۱۵ تا ۲۰۰۰ نویسه لازم است. لینک، شماره تماس و ایمیل ننویسید و رضایت انتشار را تأیید کنید.')
 if(!await commentRateAllowed(env,request))return jsonResponse({ok:false,error:'تعداد ارسال‌ها زیاد است یا امکان بررسی درخواست نیست؛ بعداً تلاش کنید.'},429,{'retry-after':'3600'})
 await createComment(env.PRICING_KV,input)
 return jsonResponse({ok:true,message:'دیدگاه ثبت شد و فقط پس از بررسی مدیر منتشر می‌شود.'},201)
})
