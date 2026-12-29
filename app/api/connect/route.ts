import { env } from 'cloudflare:workers'
import { chatGPTSignInPath, getChatGPTUser } from '../../chatgpt-auth'
import { digest, pages } from '../../device'

export const dynamic='force-dynamic'
const headers={'Cache-Control':'no-store','Referrer-Policy':'same-origin','X-Frame-Options':'DENY'}
function redirect(location:string){
  return new Response(null,{status:303,headers:{...headers,Location:location}})
}
async function connect(request:Request){
  const url=new URL(request.url)
  const challenge=url.searchParams.get('challenge')
  if(!challenge||!/^[a-f0-9]{64}$/.test(challenge))return new Response('请从 GitHub 复习网站发起同步。',{status:400})
  const user=await getChatGPTUser()
  if(!user)return redirect(chatGPTSignInPath(url.pathname+url.search))
  if(request.method==='POST'){
    const site=request.headers.get('sec-fetch-site')
    const origin=request.headers.get('origin')
    if(site ? site!=='same-origin' : origin!==url.origin){
      return new Response('无法验证授权来源，请从 GitHub 复习网站重新连接。',{status:403,headers})
    }
    const db=env.DB
    if(!db)throw new Error('Missing D1 binding')
    const device=crypto.randomUUID()
    const now=Date.now()
    await db.batch([
      db.prepare('DELETE FROM study_devices WHERE expires<=?').bind(now),
      db.prepare('INSERT INTO study_devices (id,owner,expires) VALUES (?,?,?)')
        .bind(await digest(device+challenge),user.userId,now+30*86400000)
    ])
    return redirect(pages+'#connect='+device+'.'+challenge)
  }
  const suffix=user.userId.slice(-8).replace(/[^a-z0-9_-]/ig,'')
  return new Response(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>连接设备 · 数学自习室</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:20px;background:#f5f8ff;font:16px/1.75 system-ui,sans-serif;color:#142039}
main{max-width:440px;background:white;border:1px solid #dce5f4;padding:clamp(22px,6vw,36px);border-radius:22px;box-shadow:0 12px 40px #1230660d;animation:show .28s ease-out}
b,a{color:#2356d7}h1{font-size:24px;margin:12px 0}p{color:#53627b}button,a{font:inherit;display:grid;place-items:center;min-height:48px;width:100%;transition:transform .15s;cursor:pointer}button{background:#215bea;border:0;color:white;border-radius:12px;font-weight:600}a{text-decoration:none;margin-top:6px}button:active,a:active{transform:scale(.98)}
@keyframes show{from{opacity:0;transform:translateY(8px)}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style></head><body><main><b>数学自习室</b><h1>连接这台设备</h1>
<p>同步账号尾号 <strong>${suffix}</strong></p>
<p>允许 tdzr-lyh.github.io 上的复习网站在这台设备读写你的学习进度和答题记录，授权 30 天。请仅在自己的设备上连接。</p>
<form method="post"><button>确认同步并返回 GitHub</button></form>
<a href="${pages}">取消</a>
</main></body></html>`,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"}})
}
export {connect as GET,connect as POST}
