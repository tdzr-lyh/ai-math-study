import { env } from 'cloudflare:workers'
import { digest, pages } from '../../device'
import { progress } from '../../progress'

export const dynamic='force-dynamic'
const origin=new URL(pages).origin
const cors={
  'Access-Control-Allow-Origin':origin,
  'Access-Control-Allow-Headers':'Content-Type, X-Study-Client, X-Study-Device',
  'Access-Control-Allow-Methods':'GET, POST, DELETE, OPTIONS',
  'Access-Control-Max-Age':'3600',
  'Cache-Control':'private, no-store',
  'Vary':'Origin'
}
async function device(request:Request){
  if(request.headers.get('origin')!==origin)return new Response(null,{status:403})
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
  const value=request.headers.get('x-study-device')
  const denied=()=>new Response(null,{status:401,headers:cors})
  if(!value||!/^([a-f0-9-]{36})\.([a-f0-9]{64})$/.test(value))return denied()
  const [deviceId,secret]=value.split('.')
  const id=await digest(deviceId+await digest(secret))
  const db=env.DB
  if(!db)throw new Error('Missing D1 binding')
  if(request.method==='DELETE'){
    await db.prepare('DELETE FROM study_devices WHERE id=?').bind(id).run()
    return new Response(null,{status:204,headers:cors})
  }
  const row=await db.prepare('SELECT owner FROM study_devices WHERE id=? AND expires>?')
    .bind(id,Date.now()).first<{owner:string}>()
  if(!row)return denied()
  const response=await progress(request,row.owner)
  for(const [key,value] of Object.entries(cors))response.headers.set(key,value)
  return response
}
export { device as OPTIONS,device as POST,device as GET,device as DELETE }
