import type { PagesContext } from '../../../server/env'
import { requireAdmin } from '../../../server/guard-request'
import { guarded,jsonResponse,jsonError,readJsonBody,methodNotAllowed } from '../../../server/http'
import { listComments,moderateComment } from '../../../server/comments'
export const onRequest=(ctx:PagesContext):Promise<Response>=>guarded(async()=>{
 const {request,env}=ctx
 if(!['GET','POST'].includes(request.method))return methodNotAllowed(['GET','POST'])
 const guard=await requireAdmin(request,env);if(!guard.ok)return guard.response
 if(!env.PRICING_KV)return jsonError('kv_unavailable')
 if(request.method==='GET'){
  const url=new URL(request.url),status=url.searchParams.get('status')??'pending',cursor=url.searchParams.get('cursor')??undefined
  if(!['pending','approved','rejected','all'].includes(status)||(cursor&&cursor.length>2048))return jsonError('validation_failed')
  return jsonResponse({ok:true,...await listComments(env.PRICING_KV,undefined,cursor,status==='all'?undefined:status)})
 }
 if(request.headers.get('origin')!==new URL(request.url).origin||request.headers.get('sec-fetch-site')==='cross-site')return jsonError('unauthorized')
 if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return jsonError('validation_failed')
 const body=await readJsonBody(request,12000);if(!body.ok)return body.response
 const result=await moderateComment(env.PRICING_KV,body.value)
 return result==='ok'?jsonResponse({ok:true}):jsonError(result==='missing'?'not_found':'validation_failed')
})
