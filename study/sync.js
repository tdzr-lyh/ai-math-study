const onlineUrl='https://math-study-2632368.tdzr522lyh.chatgpt.site/'
const guestKey=key+'.guest'
const loginUrl='/signin-with-chatgpt?return_to='+encodeURIComponent('/study.html?merge=1')
let guest=false,importingGuest
const sectionIDs=Object.keys(byId)
const completionIDs=[...sectionIDs,'quick:5','quick:6']
const answerIDs=new Set(allQs.map(q=>q.id))
const pending=new Map()
const versions=new Map()
let owner,offset=0,inFlight=null,redraw=false,lastContact,cloudStatus='正在连接',previous

function flatten(s){
  const out={last:s.last}
  for(const n of [5,6])out['scope/'+n]=s.scope.includes(n)
  for(const id of completionIDs)out['done/'+id]=s.done.includes(id)
  for(const [id,value] of Object.entries(s.answers))out['answer/'+id]=value
  return out
}
function restoreRows(rows){
  const done=[],answers={},scope=new Set([5,6])
  let last=null
  for(const [id,value] of rows){
    const [kind,k]=id.split('/')
    if(kind==='done'&&value)done.push(k)
    if(kind==='answer')answers[k]=value
    if(kind==='scope'&&!value)scope.delete(Number(k))
    if(kind==='last')last=value
  }
  return {done:done.sort(),answers,scope:[...scope],last}
}
function setStatus(label){
  cloudStatus=label
  for(const el of document.querySelectorAll('[data-sync-status]'))el.textContent=label
  const stamp=$('#lastContact')
  if(stamp)stamp.textContent=statusText()
  const reconnect=$('#reconnect')
  if(reconnect)reconnect.style.display=label==='登录已过期'?'inline-flex':'none'
}
function statusText(){
  if(cloudStatus==='同步中'&&pending.size)return '正在上传 '+pending.size+' 条记录，请等到显示「已同步」再切换设备。'
  if(cloudStatus==='登录已过期')return '请重新登录原账号，保留本机尚未上传的记录。'
  if(cloudStatus==='等待重试')return '连接中断。网络恢复后，页面会自动重试。'
  if(!backed)return '浏览器禁用了本地存储，请在同步完成后再关闭页面。'
  return lastContact?'最近同步于 '+lastContact.toLocaleTimeString('zh-CN',{hour12:false}):'正在连接个人学习记录。'
}
function syncControl(){
  const text=hosted?cloudStatus:'手机同步'
  return btn('sync',I(hosted?'Cloud':'Smartphone',18)+'<span data-sync-status>'+text+'</span>','cloud-button','设备同步')
}
function syncCounts(){
  return `已复习 ${completed(items)} 个考点　·　已答 ${questions.filter(q=>q.id in state.answers).length} 道题`
}
function guestRecord(){
  try{
    const raw=localStorage.getItem(guestKey)
    if(!raw)return null
    const record=JSON.parse(raw)
    validateProgress(record)
    return record
  }catch{
    backed=false
    return null
  }
}
function enterGuest(){
  guest=true
  cloudStatus='登录同步'
  const record=guestRecord()
  if(record)state=record
  render()
}
function mergeGuest(){
  const record=guestRecord()
  if(!owner||!record)return
  importingGuest=JSON.stringify(record)
  mergeProgress(flatten(record))
}
function syncDialog(){
  const title=`<div class="meta"><h2 id="dialogTitle">设备同步</h2>${btn('close',I('X',20),'icon','关闭')}</div>`
  const summary=`<p class="sync-counts">${syncCounts()}</p>`
  if(guest)return `${title}${summary}
    <p>${backed?'游客进度只保存在当前浏览器。登录后可选择将本机进度合并到账号。':'浏览器未允许本地存储，请先登录再学习。'}</p>
    <p>手机、平板和电脑使用同一 ChatGPT 账号登录，即可同步掌握进度、答题结果和错题。</p>
    ${github?btn('connect-device',I('Cloud',18)+'登录并连接设备','primary wide'):`<a class="primary wide" href="${loginUrl}" target="_top">${I('Cloud',18)}使用 ChatGPT 登录</a>`}`
  const record=hosted?guestRecord():null
  const offer=record?`<p>本机有游客进度，已答 ${Object.keys(record.answers).length} 道题。确认是你的记录后再合并。云端已有记录会保留。</p>
    ${btn('merge-guest',I('Upload',17)+'合并本机游客进度','secondary wide')}`:''
  const buttons=hosted?`<div class="sync-row"><strong data-sync-status>${cloudStatus}</strong>${btn('sync-now',I('RefreshCw',16)+'立即同步','textbtn')}</div>
    <p>账号标识尾号 <strong id="accountSuffix"></strong>，请核对手机和平板是否一致。</p>
    <p id="lastContact">${statusText()}</p><a href="${loginUrl}" target="_top" id="reconnect" style="display:${cloudStatus==='登录已过期'?'inline-flex':'none'}">重新登录</a>`:''
  const migration=hosted?`<p>旧版记录可从原电脑导入。先用原浏览器打开更新后的离线版，点击「手机同步」导出文件，再在这里选择文件。云端已有的记录会保留。</p>
    <input type="file" id="progress-file" accept=".json,application/json" hidden>
    ${btn('import',I('Upload',17)+'导入旧版进度','secondary wide')}<div id="fileMessage" role="alert"></div>
    ${github?btn('disconnect-device','断开本机同步','textbtn wide'):'<a class="textbtn wide" href="/signout-with-chatgpt?return_to=%2F" target="_top">退出登录</a>'}`:
    `<p>继续使用这份离线文件时，记录只保存在本机。先导出进度，再用电脑打开同步版，点「已同步」导入文件，以后在所有设备使用同步版。</p>
    ${btn('export',I('Download',18)+'导出本机进度','secondary wide')}
    <a class="primary wide" href="${onlineUrl}" target="_blank" rel="noopener">打开同步版</a>`
  return `${title}${buttons}${summary}${offer}
    <div class="qr-panel"><img src="${syncQR}" width="122" height="122" alt="数学自习室同步版二维码">
      <div><strong>手机或平板扫码</strong><p>用同一 ChatGPT 账号登录，复习进度、答题结果和错题会自动同步。</p></div></div>
    ${migration}`
}
function exportProgress(){
  const blob=new Blob([JSON.stringify({book:key,progress:state})],{type:'application/json'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='人工智能数学基础-学习进度.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function parseBackup(text){
  const backup=JSON.parse(text),s=backup?.progress
  if(backup?.book!==key)throw Error('Invalid book')
  validateProgress(s)
  return flatten(s)
}
function validateProgress(s){
  if(!Array.isArray(s?.done)||!s.done.every(id=>completionIDs.includes(id))||
    !Array.isArray(s.scope)||!s.scope.every(n=>n===5||n===6)||
    (s.last!==null&&!sectionIDs.includes(s.last))||!s.answers||typeof s.answers!=='object'||Array.isArray(s.answers)||
    !Object.entries(s.answers).every(([id,v])=>answerIDs.has(id)&&typeof v==='boolean'))throw Error('Invalid progress file')
}
async function importProgress(file){
  const message=$('#fileMessage')
  let backup
  try{
    if(file.size>32000)throw Error('Size')
    backup=parseBackup(await file.text())
  }catch{
    message.textContent='文件无效，请选择离线版导出的学习进度 JSON 文件。'
    return
  }
  await mergeProgress(backup)
}
async function mergeProgress(backup){
  for(const [id,value] of Object.entries(backup)){
    if(versions.has(id)||pending.has(id)||id==='last'&&value===null||id.startsWith('done/')&&!value)continue
    // Old backups lack timestamps. They only fill fields never edited online.
    enqueue(id,value,1)
  }
  modal.close()
  notify('已读取备份，正在合并进度')
  await syncNow()
}

const queueKey=id=>key+'.pending.'+owner+'.'+id
function enqueue(id,value,stamp){
  const row=[id,value,stamp]
  pending.set(id,row)
  try{localStorage.setItem(queueKey(id),JSON.stringify(row))}catch{backed=false}
}
function loadQueue(){
  const fields=[...Object.keys(flatten(state)),...[...answerIDs].map(id=>'answer/'+id)]
  try{
    for(const field of fields){
      const raw=localStorage.getItem(queueKey(field))
      if(raw)pending.set(field,JSON.parse(raw))
    }
  }catch{backed=false}
}
function queueChanges(answerId){
  const next=flatten(state)
  for(const [id,value] of Object.entries(next)){
    if(previous[id]===value&&id!=='answer/'+answerId)continue
    const seen=Math.max(versions.get(id)||0,pending.get(id)?.[2]||0)
    enqueue(id,value,Math.max(Date.now()+offset,seen+1))
  }
  previous=next
  if(pending.size){
    setStatus('同步中')
    syncNow()
  }
}
function mergeSnapshot(data,sent){
  const rows=new Map()
  for(const row of data.rows){
    const [id,,stamp]=row
    rows.set(id,row)
    versions.set(id,stamp)
  }
  for(const row of sent){
    const id=row[0]
    if(pending.get(id)!==row)continue
    pending.delete(id)
    try{
      if(localStorage.getItem(queueKey(id))===JSON.stringify(row))localStorage.removeItem(queueKey(id))
    }catch{backed=false}
  }
  for(const [id,row] of pending){
    if(!rows.has(id)||row[2]>rows.get(id)[2])rows.set(id,row)
  }
  const merged=restoreRows(rows.values()),next=flatten(merged)
  const changed=!previous||Object.keys(next).some(id=>previous[id]!==next[id])
  state=merged
  previous=next
  return changed
}
function updateView(){
  if(!redraw)return
  if(modal.open){
    const counts=$('.sync-counts')
    if(counts){
      refresh()
      counts.textContent=syncCounts()
    }
    return
  }
  redraw=false
  if(route==='quiz'&&quiz){refresh();head();return}
  render(!route,true)
}
function requestProgress(opts){
  return github?deviceRequest(opts):fetch('/api/progress',opts)
}
function writeOptions(updates){
  return {method:'POST',headers:{'Content-Type':'application/json','X-Study-Client':'1'},body:JSON.stringify({owner,updates}),keepalive:true,redirect:'manual'}
}
function flushBeforeSleep(){
  if(!pending.size)return
  if(!inFlight){syncNow();return}
  // The browser may freeze the current request's callback. Replay only unsent
  // changes and retain the local queue until a normal sync confirms them.
  const unsent=[...pending.values()].filter(row=>!inFlight.includes(row))
  if(unsent.length)requestProgress(writeOptions(unsent)).catch(()=>{
    if(pending.size)setStatus('等待重试')
  })
}
async function syncNow(){
  if(!hosted||guest||inFlight)return
  const sent=[...pending.values()]
  inFlight=sent
  const first=!owner
  if(sent.length||first||cloudStatus!=='已同步')setStatus('同步中')
  const abort=new AbortController()
  const timeout=setTimeout(()=>abort.abort(),12000)
  let ok=false
  try{
    const opts={cache:'no-store',signal:abort.signal,redirect:'manual'}
    if(sent.length)Object.assign(opts,writeOptions(sent))
    const response=await requestProgress(opts)
    if(github&&response.status===401){
      if(localStorage.getItem(deviceStore)===linkedDevice)localStorage.removeItem(deviceStore)
      if(!first){location.reload();return}
      enterGuest()
      notify('设备授权已过期，请重新登录同步')
      return
    }
    if(first&&response.status===401){enterGuest();return}
    if(response.type==='opaqueredirect'||[401,403].includes(response.status))throw Error('auth')
    if(!response.ok)throw Error('network')
    const data=await response.json()
    if(!data.owner)throw Error('auth')
    if(owner&&owner!==data.owner){location.reload();return}
    owner=data.owner
    offset=data.now-Date.now()
    if(first)loadQueue()
    if(mergeSnapshot(data,sent))redraw=true
    lastContact=new Date()
    setStatus(pending.size?'同步中':'已同步')
    ok=true
  }catch(error){
    if(!first&&error.message==='auth'){location.reload();return}
    setStatus(error.message==='auth'?'登录已过期':'等待重试')
  }finally{
    clearTimeout(timeout)
    inFlight=null
  }
  if(!ok&&first){
    main.innerHTML=`<section class="paper empty"><h2>${cloudStatus}</h2><p>${statusText()}</p><div class="actions"><a href="${github?'./':'/'}" class="primary">重新连接</a></div></section>`
    return
  }
  updateView()
  if(ok&&first&&(github?justLinked:new URLSearchParams(location.search).has('merge'))){
    history.replaceState(null,'',location.pathname+location.hash)
    if(guestRecord())popup('sync')
  }
  if(ok&&importingGuest&&!pending.size){
    try{
      if(localStorage.getItem(guestKey)===importingGuest)localStorage.removeItem(guestKey)
    }catch{backed=false}
    importingGuest=null
    notify('已合并游客进度')
  }
  if(ok&&pending.size)syncNow()
}
function startSync(){
  if(!hosted){render();return}
  main.className='shell'
  main.innerHTML='<section class="paper empty"><h2>正在同步学习进度</h2></section>'
  modal.addEventListener('close',updateView)
  window.addEventListener('offline',()=>{if(owner)setStatus('等待重试')})
  window.addEventListener('online',syncNow)
  window.addEventListener('pageshow',syncNow)
  window.addEventListener('pagehide',flushBeforeSleep)
  document.addEventListener('visibilitychange',()=>document.hidden?flushBeforeSleep():syncNow())
  setInterval(()=>{if(!document.hidden)syncNow()},5000)
  syncNow()
}
if(github)openPages()
else startSync()
