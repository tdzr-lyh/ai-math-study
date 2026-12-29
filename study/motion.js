const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const snap=[.18,.76,.24,1]
function tween(node,frames,duration=.28,delay=0){
  if(!node||reduced.matches)return
  return Motion.animate(node,frames,{duration,delay,ease:snap})
}
const translation=(x,y)=>`translate(${x}px,${y}px)`
const scene={index:0,t:.13,paused:reduced.matches,visible:false,frame:0,last:0}
const plotButtons=()=>`<div class="plot-buttons" aria-label="图形演示">
  ${btn('diagram:-1',I('ChevronLeft',17),'icon','上一幅图')}
  ${btn('play',I(scene.paused?'Play':'Pause',15),'icon',scene.paused?'播放演示':'暂停演示')}
  ${btn('diagram:1',I('ChevronRight',17),'icon','下一幅图')}</div>`
function sceneMarkup(){
  return `<div class="figure">
    <div class="plot-area" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(scene.t*100)}" aria-label="${diagramNames[scene.index]}演示进度" title="左右拖动或用方向键控制演示">
      ${graphic(scene.index)}
    </div><span class="diagram-name">${diagramNames[scene.index]}</span>${plotButtons()}
  </div>`
}
// Preselect SVG layers once. A frame only moves, scales or fades them.
function bindDiagram(plot){
  const find=s=>plot.querySelector('.'+s)
  const move=(e,x,y)=>e.style.transform=translation(x,y)
  const glow=find('aura')
  const pulse=t=>{
    const f=(3*t)%1
    glow.style.transform='scale('+(.55+1.25*f)+')'
    glow.style.opacity=.65*(1-f)
  }
  if(scene.index===0){
    const mesh=find('mesh-sway'),ball=find('traveller'),dash=find('projection'),tail=[...find('trail').children]
    return t=>{
      const a=t*2*Math.PI, u=.97*Math.sin(a),[x,y]=track(u)
      const base=197+31*u+49*(.12+.23*Math.sin(4*u-2.26))
      mesh.style.transform=`translateY(${6*Math.sin(a)}px) skewX(${3.4*Math.cos(a)}deg)`
      move(ball,x,y)
      dash.style.transform=translation(x,y)+' scaleY('+(base-y)+')'
      tail.forEach((c,i)=>move(c,...track(.97*Math.sin(a-(i+1)*.039))))
      pulse(t)
    }
  }
  if(scene.index===1){
    const arrow=name=>{
      const [shaft,tip]=find(name).children
      return (x,y)=>{
        const rotate='rotate('+Math.atan2(y,x)+'rad)'
        shaft.style.transform=rotate+' scaleX('+Math.hypot(x,y)+')'
        tip.style.transform=translation(x,y)+' '+rotate
      }
    }
    const b=arrow('vb'),sum=arrow('vc'),lb=find('label-b'),lc=find('label-c')
    const area=find('parallelogram'),edge=find('opposite'),trace=find('trace-v')
    arrow('va')(191,-36)
    return t=>{
      const a=t*2*Math.PI,x=116+87*Math.sin(a),y=-124-32*Math.cos(a)
      area.style.transform=edge.style.transform=`matrix(191,-36,${x},${y},0,0)`
      b(x,y);sum(x+191,y-36);move(lb,x,y);move(lc,x+191,y-36)
      move(trace,(x+191)*.57,(y-36)*.57);pulse(t)
    }
  }
  const bell=find('bell'),left=find('sigma-left'),right=find('sigma-right'),top=find('summit')
  return t=>{
    const k=1.08-.32*Math.cos(2*Math.PI*t)
    bell.style.transform=`scale(${k},${1/k})`
    move(top,0,-145/k);move(left,-50.6*k,0);move(right,50.6*k,0);pulse(t)
  }
}
function tick(now){
  if(scene.last)scene.t=(scene.t+Math.min(now-scene.last,70)/7500)%1
  scene.last=now
  scene.draw(scene.t)
  const pct=Math.round(scene.t*100)
  if(scene.progress!==pct){
    scene.area.setAttribute('aria-valuenow',pct)
    scene.progress=pct
  }
  scene.frame=requestAnimationFrame(tick)
}
function playback(){
  cancelAnimationFrame(scene.frame)
  scene.last=0
  if(scene.visible&&!scene.paused&&!document.hidden&&!modal.open)scene.frame=requestAnimationFrame(tick)
}
const plotObserver=new IntersectionObserver(entries=>{
  const entry=entries.at(-1)
  if(!entry.target.isConnected)return
  scene.visible=entry.isIntersecting
  playback()
})
function stopScene(){
  plotObserver.disconnect()
  scene.visible=false
  playback()
  scene.draw=null
  scene.area=null
}
function mountScene(){
  const plot=$('.plot')
  if(!plot)return
  scene.draw=bindDiagram(plot)
  scene.draw(scene.t)
  const area=plot.parentElement
  scene.area=area
  const scrub=t=>{
    if(!scene.paused)togglePlay()
    scene.t=Math.max(0,Math.min(1,t))
    area.setAttribute('aria-valuenow',Math.round(scene.t*100))
    scene.draw(scene.t)
  }
  const seek=e=>{
    const box=area.getBoundingClientRect()
    scrub((e.clientX-box.left)/box.width)
  }
  area.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    area.setPointerCapture(e.pointerId)
    seek(e)
  }
  area.onpointermove=e=>{if(area.hasPointerCapture(e.pointerId))seek(e)}
  area.onkeydown=e=>{
    if(e.key===' '){e.preventDefault();togglePlay();return}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){
      e.preventDefault()
      scrub(e.key==='Home'?0:e.key==='End'?1:scene.t+(['ArrowRight','ArrowUp'].includes(e.key)?.04:-.04))
    }
  }
  plotObserver.observe(plot)
}
function togglePlay(){
  scene.paused=!scene.paused
  const b=$('[data-action="play"]')
  b.innerHTML=I(scene.paused?'Play':'Pause',15)
  b.setAttribute('aria-label',scene.paused?'播放演示':'暂停演示')
  tween(b.firstElementChild,{transform:['scale(.55) rotate(-25deg)','none']},.16)
  playback()
}
function switchDiagram(index,direction){
  const area=$('.plot-area')
  stopScene()
  const prev=area.lastElementChild
  scene.index=index
  $('.diagram-name').textContent=diagramNames[index]
  area.setAttribute('aria-label',diagramNames[index]+'演示进度')
  area.insertAdjacentHTML('beforeend',graphic(index))
  prev.classList.remove('plot')
  prev.classList.add('out-plot')
  prev.setAttribute('aria-hidden','true')
  if(reduced.matches)prev.remove()
  else tween(prev,{opacity:[1,0],transform:['none',`translateX(${-54*direction}px) scale(.9)`]},.17).then(()=>prev.remove())
  mountScene()
  tween(area.lastElementChild,{opacity:[0,1],transform:[`translateX(${60*direction}px) scale(.9)`,'none']},.33)
}
document.addEventListener('visibilitychange',playback)
reduced.addEventListener('change',()=>{
  if(reduced.matches)revealObserver.disconnect()
  if(reduced.matches&&!scene.paused){
    if(scene.draw)togglePlay()
    else scene.paused=true
  }
})

// Reuse the same diagram and controls while the chapter grid reorders.
function glide(node,from){
  if(!node||!from||reduced.matches)return
  const to=node.getBoundingClientRect()
  if(!to.width||!to.height)return
  const start=translation(from.left-to.left,from.top-to.top)+' scale('+from.width/to.width+','+from.height/to.height+')'
  tween(node,{transform:[start,'none']},.3)
}
const revealObserver=new IntersectionObserver(entries=>{
  let count=0
  for(const entry of entries){
    if(!entry.isIntersecting)continue
    const card=entry.target
    revealObserver.unobserve(card)
    card.style.setProperty('--wait',Math.min(count++,5)*24+'ms')
    card.classList.add('reveal')
  }
})
function watchCards(){
  revealObserver.disconnect()
  if(!reduced.matches)main.querySelectorAll('.card').forEach(el=>revealObserver.observe(el))
}
function changeFilter(index){
  if(tab===index)return
  const direction=index>tab?1:-1
  const last=$('.tabs .ink').getBoundingClientRect()
  tab=index
  if(route!=='home'){
    render(false)
    glide($('.tabs .ink'),last)
    return
  }
  const before=new Map([...main.querySelectorAll('.card')].map(card=>[card.hash,card.getBoundingClientRect()]))
  const old=$('.tabs .on'),current=$('[data-action="filter:'+index+'"]')
  old.classList.remove('on')
  current.classList.add('on')
  current.append(old.querySelector('.ink'))
  glide(current.querySelector('.ink'),last)
  const summary=homeSummary()
  $('.stats').innerHTML=summary.stats
  $('.done-stat').innerHTML=summary.progress
  $('[data-action="continue"]').innerHTML=summary.action
  $('.stats').querySelectorAll('b').forEach((num,i)=>tween(num,{opacity:[0,1],transform:[translation(0,10*direction),'none']},.14,i*.025))
  const graph=Math.max(0,index-1)
  if(graph!==scene.index)switchDiagram(graph,direction)
  const prev=$('.cards')
  prev.insertAdjacentHTML('afterend',catalogue())
  const next=prev.nextElementSibling
  prev.remove()
  revealObserver.disconnect()
  if(reduced.matches)return
  for(const card of next.children){
    const rect=before.get(card.hash)
    if(rect&&rect.top<innerHeight&&rect.bottom>0){
      const {top,left}=card.getBoundingClientRect()
      card.animate([{transform:translation(rect.left-left,rect.top-top)},{transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.75,.26,1)'})
    }else revealObserver.observe(card)
  }
  for(const card of [...prev.children]){
    const b=before.get(card.hash)
    if(b.top>=innerHeight||b.bottom<0||next.querySelector('[href="'+card.hash+'"]'))continue
    card.inert=true
    Object.assign(card.style,{position:'fixed',top:b.top+'px',left:b.left+'px',width:b.width+'px',height:b.height+'px',pointerEvents:'none',zIndex:2})
    document.body.append(card)
    tween(card,{opacity:[.8,0],transform:['none','translateY(-12px) scale(.92)']},.16).then(()=>card.remove())
  }
}
function sceneChange(){
  if(reduced.matches||!document.startViewTransition||document.hidden||modal.open){render();return}
  document.startViewTransition(()=>render())
}
function progressFrom(previous){
  const line=$('main .meter i')
  if(line&&previous)tween(line,{transform:[previous,line.style.transform]},.32)
}
function feedback(right){
  const panel=$('.result')
  tween(panel,{opacity:[0,1],transform:['translateY(20px) scale(.97)','none']},.27)
  const mark=panel.querySelector('svg')
  tween(mark,{transform:['scale(.3) rotate(-24deg)','scale(1.24)','scale(1)']},.19)
  const picked=$('.choice.bad')||$('#numeric')
  if(!right&&picked)tween(picked,{transform:['translateX(0)','translateX(-5px)','translateX(4px)','translateX(-2px)','translateX(0)']},.19)
  if(right)tween($('.choice.right b'),{transform:['scale(.72)','scale(1.22)','scale(1)']},.19)
}

