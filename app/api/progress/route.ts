import { env } from 'cloudflare:workers'
import { getChatGPTUser } from '../../chatgpt-auth'
import sections from '../../../db/sections.json'

export const dynamic = 'force-dynamic'
const valid = new Set(['scope/5','scope/6','done/quick:5','done/quick:6'])
for (const id of sections) {
  valid.add('done/'+id)
  valid.add('answer/'+id+'-0')
  valid.add('answer/'+id+'-1')
}
function json(data: unknown, status=200) {
  return Response.json(data, {status,headers:{'Cache-Control':'private, no-store'}})
}
async function progress(request:Request) {
  const user = await getChatGPTUser()
  if (!user) return json({error:'sign-in'},401)
  const db=env.DB
  if (!db) throw new Error('Missing D1 binding')
  const owner=user.userId
  const read=db.prepare('SELECT field,value,changed FROM progress WHERE owner=?').bind(owner)
  type Row = {field:string, value:string, changed:number}
  let rows: Row[]
  if (request.method==='POST') {
    if (request.headers.get('x-study-client')!=='1' || request.headers.get('content-type')!=='application/json') return json({error:'format'},415)
    if (Number(request.headers.get('content-length'))>32000) return json({error:'length'},413)
    const data=await request.json<{owner:string,updates:unknown[]}>().catch(()=>null)
    if (!data || data.owner!==owner) return json({error:'identity'},403)
    if (!Array.isArray(data.updates) || data.updates.length>valid.size+1) return json({error:'batch'},400)
    const updates=[]
    for(const item of data.updates){
      if(!Array.isArray(item)||item.length!==3) return json({error:'item'},400)
      const [field,value,changed]=item
      if (typeof field!=='string'||!Number.isSafeInteger(changed)||changed<1) return json({error:'key'},400)
      if (field==='last' ? value!==null&&!sections.includes(value) : !valid.has(field)||typeof value!=='boolean') return json({error:'value'},400)
      updates.push({field,value:JSON.stringify(value),changed:Math.min(changed,Date.now()+1000)})
    }
    // One transaction for merge + snapshot, even with a full offline backup.
    const write=db.prepare(`INSERT INTO progress(owner,field,value,changed)
      SELECT ?,json_extract(value,'$.field'),json_extract(value,'$.value'),json_extract(value,'$.changed')
      FROM json_each(?) WHERE 1
      ON CONFLICT(owner,field) DO UPDATE SET value=excluded.value, changed=excluded.changed
      WHERE excluded.changed>progress.changed`).bind(owner,JSON.stringify(updates))
    rows=(await db.batch<Row>([write,read]))[1].results
  } else rows=(await read.all<Row>()).results
  return json({owner,now:Date.now(),rows:rows.map(r=>[r.field,JSON.parse(String(r.value)),r.changed])})
}
export { progress as GET, progress as POST }
