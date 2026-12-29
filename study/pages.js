// Only the GitHub Pages build includes this file. Keep the device secret off URLs.
const deviceStore='math.9787302632368.device'
const apiUrl='https://math-study-2632368.tdzr522lyh.chatgpt.site/api/device'
let linkedDevice,justLinked=false
function hex(bytes){
  return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}
async function challengeFor(secret){
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret))))
}
async function connectDevice(){
  try{
    const secret=hex(crypto.getRandomValues(new Uint8Array(32)))
    sessionStorage.setItem(deviceStore,secret)
    localStorage.setItem(deviceStore+'.check','1')
    localStorage.removeItem(deviceStore+'.check')
    const challenge=await challengeFor(secret)
    location.assign(onlineUrl+'api/connect?challenge='+challenge)
  }catch{
    notify('请允许浏览器保存网站数据，再连接设备')
  }
}
async function openPages(){
  const result=location.hash.match(/^#connect=([0-9a-f-]{36})\.([0-9a-f]{64})$/)
  if(result)history.replaceState(null,'',location.pathname)
  try{
    if(result){
      const secret=sessionStorage.getItem(deviceStore)
      if(secret&&await challengeFor(secret)===result[2]){
        localStorage.setItem(deviceStore,result[1]+'.'+secret)
        sessionStorage.removeItem(deviceStore)
        justLinked=true
      }else notify('连接已失效，请在当前浏览器重新登录')
    }
    linkedDevice=localStorage.getItem(deviceStore)
  }catch{backed=false}
  window.addEventListener('storage',e=>{
    if(e.key===deviceStore&&e.newValue!==linkedDevice)location.reload()
  })
  if(linkedDevice)startSync()
  else enterGuest()
}
function deviceRequest(options){
  return fetch(apiUrl,{...options,credentials:'omit',referrerPolicy:'no-referrer',
    headers:{...options.headers,'X-Study-Device':linkedDevice}})
}
async function disconnectDevice(){
  if(pending.size){
    notify('还有进度未上传，请先完成同步')
    return
  }
  try{
    const response=await deviceRequest({method:'DELETE'})
    if(!response.ok&&response.status!==401)throw Error('disconnect')
    localStorage.removeItem(deviceStore)
    history.replaceState(null,'',location.pathname)
    location.reload()
  }catch{
    notify('断开失败，请联网后再试')
  }
}
