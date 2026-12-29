const $=s=>document.querySelector(s)
const main=$('#main'), modal=$('#dialog')
const I=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${icons[name]}</svg>`
const tex=(str,displayMode=false)=>katex.renderToString(str,{displayMode,strict:'ignore',throwOnError:true})
const rich=str=>str.split('$').map((s,i)=>i%2?tex(s):s).join('')
const formulas=item=>`<div class="formula">${item.math.split('~').map(line=>'<div class="eq">'+line.split(/\\q?quad */).map(s=>tex(s,true)).join('')+'</div>').join('')}</div>`
const btn=(action,label,cls='ghost',aria='')=>`<button type="button" class="${cls}" data-action="${action}" ${aria?'aria-label="'+aria+'"':''}>${label}</button>`
const link=(href,label,cls='')=>`<a href="#${href}" class="${cls}">${label}</a>`
const pad=n=>String(n).padStart(2,'0')
const chapters=['全部章节','微积分','线性代数','概率统计']
const byId=Object.fromEntries(course.flatMap(ch=>ch.items.map(s=>[s.id,{...s,ch}])))
const allQs=Object.values(byId).flatMap(s=>s.questions.map(q=>({...q,s})))
const nav=[['home','BookOpen','章节复习'],['practice','NotebookPen','题库练习'],['formulas','Sigma','公式速查'],['wrong','BookMarked','错题本']]
const logo=`<svg viewBox="0 0 42 40" width="39" height="38" aria-hidden="true"><path fill="#164ddd" d="M3 10l17 5 1 21-18-6z"/><path fill="#387aff" d="M39 10l-17 5-1 21 18-6z"/><path fill="#669cff" stroke="white" stroke-width="1.5" d="M7 4l14 6v23L7 25z"/><path fill="#245cfb" stroke="white" stroke-width="1.5" d="M35 4l-14 6v23l14-8z"/><path d="M21 33L31 8" stroke="#fff" stroke-width="1.3"/></svg>`
const key='math.9787302632368.v1'
let state={done:[],answers:{},last:null,scope:[5,6]}
let backed=true
try{
  const raw=hosted?null:localStorage.getItem(key)
  if(raw)state=JSON.parse(raw)
}catch(e){backed=false}
function save(answerId){
  if(hosted&&!guest){queueChanges(answerId);return}
  try{localStorage.setItem(guest?guestKey:key,JSON.stringify(state))}
  catch(e){backed=false;notify('浏览器未允许存储，进度仅保留到关闭网页前')}
}
let active,items,questions,wrong,route,sub,tab=0,quiz=null,timer
function refresh(){
  active=course.filter(ch=>!isQuick(ch)||state.scope.includes(ch.n))
  items=active.flatMap(ch=>ch.items.map(s=>byId[s.id]))
  questions=allQs.filter(q=>items.includes(q.s))
  wrong=questions.filter(q=>state.answers[q.id]===false)
}
const isQuick=ch=>ch.n===5||ch.n===6
const reviewed=s=>state.done.includes(s.id)||state.done.includes('quick:'+s.id.split('.')[0])
const completed=arr=>arr.filter(reviewed).length
const chapterPath=ch=>'lesson/'+ch.items[0].id+(isQuick(ch)?'/quick':'')
const nextChapter=ch=>active[active.indexOf(ch)+1]
const picked=()=>tab?active.filter(c=>c.group===chapters[tab]):active
function notify(str){
  const t=$('#toast')
  t.textContent=str;t.classList.add('visible')
  clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('visible'),2200)
}
function head(){
  const from=$('nav .ink')?.getBoundingClientRect()
  const current=route==='lesson'?'home':route==='quiz'?'practice':route
  $('#header').innerHTML=`<div class="shell head">
  ${link('home',logo+'数学自习室','brand')}
  <nav aria-label="主要导航">${nav.map(([id,icon,label])=>link(id,(current===id?'<i class="ink"></i>':'')+I(icon)+label+(id==='wrong'&&wrong.length?'<b>'+wrong.length+'</b>':''),current===id?'active':'')).join('')}</nav>
  <div class="headtools">${syncControl()}${btn('search',I('Search',17)+'<span>搜索考点</span><kbd>Ctrl K</kbd>','search','搜索考点')}
  ${btn('source',I('CircleHelp',21),'icon','教材与复习范围')}</div></div>`
  glide($('nav .ink'),from)
}
const tabs=()=>`<div class="tabs" aria-label="篇目筛选">${chapters.map((g,i)=>btn('filter:'+i,g+(i===tab?'<i class="ink"></i>':''),i===tab?'on':'')).join('')}</div>`
const meter=(n,total)=>`<div class="meter"><div><i style="transform:scaleX(${n/total})"></i></div><span>${Math.round(n/total*100)}%</span></div>`
function catalogue(){
  return `<div class="cards">${picked().map(ch=>{
    const count=completed(ch.items),full=count===ch.items.length
    return link(chapterPath(ch),`<div class="card-body"><div class="chapterNo">${full?I('CircleCheck',16):''}第 ${pad(ch.n)} 章${isQuick(ch)?'<span class="quick-label">速览</span>':''}</div>
    <h3 class="${ch.title.length>=9&&ch.n!==5?'long':''}">${ch.n===5?'梯度下降法':ch.title}</h3>
    <div class="note">${isQuick(ch)?'核心公式<span>·</span>1 道例题':`${ch.items.length} 个考点<span>·</span>${ch.items.length*2} 道练习`}</div>
    ${illustration(ch.n)}</div>${meter(count,ch.items.length)}`,'card')
  }).join('')}</div>`
}
const selectedItems=()=>tab?items.filter(s=>s.ch.group===chapters[tab]):items
function homeSummary(){
  const list=selectedItems(),done=completed(list),count=list.length
  return {
    stats:`<b>${picked().length}</b> 个章节<i></i><b>${count}</b> 个考点<i></i><b>${count*2}</b> 道练习`,
    progress:`<i class="small-ring" style="--done:${done/count}turn"></i>已复习 <b>${done}</b> / ${count}`,
    action:(list.some(s=>s.id===state.last)?'继续复习':'开始复习')+I('ArrowRight')
  }
}
function home(){
  const summary=homeSummary()
  return `<section class="hero">
    <div class="heroText">
      <div class="eyebrow">${I('GraduationCap',20)}期末复习<span></span>清华大学出版社</div>
      <h1>人工智能<span>数学基础</span></h1>
      <div class="stats" aria-live="polite">${summary.stats}</div>
      <div class="actions">${btn('continue',summary.action,'primary') }
      ${btn('random',I('Shuffle',17)+'随机练习','secondary')}</div>
    </div>${sceneMarkup()}
  </section>
  <div class="catalogbar">${tabs()}<div class="tools">
    <span class="done-stat">${summary.progress}</span>
    ${btn('scope',I('Settings2',17)+'复习范围','flat')}</div></div>
  ${catalogue()}`
}
function pagehead(icon,title,desc,extra=''){
  return `<div class="pagehead"><div><h1>${I(icon,28)}${title}</h1><p>${desc}</p></div>${extra}</div>`
}
const excerpts={
  '7.1':[[88,'例 7-1　产品与月份'],[91,'定义 7-1　矩阵'],[92,'特殊矩阵']],
  '7.2':[[102,'定义 7-4　矩阵乘法'],[103,'例 7-17　行列相乘'],[105,'例 7-20　乘积转置'],[106,'例 7-21　哈达马积']],
  '7.3':[[111,'数字图像的矩阵表示'],[112,'例 7-24　图像叠加'],[113,'例 7-25　底片与分离'],[114,'例 7-26　改变亮度'],[115,'例 7-27　图像转置']],
  '7.4':[[116,'定义 7-8　初等变换']]
}
function detailList(s){
  if(!s.topics.length)return ''
  const selected=location.hash.split('/')[2]
  const rows=s.topics.map(t=>`<div class="point${selected===t.id?' highlight':''}">
    <div class="meta"><strong>${t.id}　${t.title}</strong><span>第 ${t.page} 页</span></div>
    <p>${rich(t.note)}</p></div>`).join('')
  return `<details class="points" ${selected?'open':''}>
    <summary>${I('ListChecks',19)}按教材目录细看<span>${s.topics.length} 项</span>${I('ChevronDown',17)}</summary>
    ${rows}</details>`
}
function lessonPager(at,ch){
  const prev=items[at-1],next=items[at+1]
  const quick=s=>s.ch!==ch&&isQuick(s.ch)
  const path=s=>quick(s)?chapterPath(s.ch):'lesson/'+s.id
  return `<div class="pager">${prev?link(path(prev),I('ChevronLeft',16)+(quick(prev)?'上一章速览':'上一节')):'<span></span>'}
    ${next?link(path(next),(quick(next)?'下一章速览':'下一节 '+next.title)+I('ChevronRight',16)):link('home','回到章节复习'+I('ArrowRight'))}</div>`
}
function quickLesson(ch){
  const gradient=ch.n===5
  const s=byId[gradient?'5.2':'6.2'],next=nextChapter(ch)
  const complete=completed(ch.items)===ch.items.length
  const intro=gradient
    ?'把各坐标方向的偏导数排成向量，就得到梯度。可微函数在梯度非零时，沿负梯度方向走足够小的一步，函数值就会下降。学习率 $\\eta$ 控制步长。'
    :'内积是对应分量相乘再相加，二范数是向量的长度。看两个点相隔多远用欧氏距离，看两个非零向量的方向有多接近用余弦相似度。'
  const math=gradient?String.raw`\nabla f=(f_x,f_y)^{\mathsf T}~\boldsymbol x_{k+1}=\boldsymbol x_k-\eta\nabla f(\boldsymbol x_k)`:s.math
  const tip=gradient?'两个坐标要用同一个旧点的梯度更新。学习率过大，函数值反而可能升高。':'两个非零向量成比例时线性相关。K-means 每轮先按最近的中心分组，再用每组的均值更新中心。'
  return `<div class="meta"><strong>本章速览　·　教材第 ${ch.items[0].page} 页起</strong>${btn('source',I('Info',15)+'依教材目录整理','muted')}</div>
    <h1>${gradient?'一步梯度下降':'向量的长度、距离与方向'}</h1>
    <p>${rich(intro)}</p>${formulas({math})}
    <h2>${I('PencilLine',20)}看一道例题</h2><p>${rich(s.example)}</p>
    <ol>${s.steps.map((step,i)=>`<li><b>${i+1}</b><div>${rich(step)}</div></li>`).join('')}</ol>
    <div class="tip">${I('Lightbulb',19)}<div><strong>顺手记住</strong> ${tip}</div></div>
    <div class="lesson-actions">${btn('optional:'+s.id,'选做 1 题','secondary')}
    ${btn('read:'+ch.n,(complete?'':'看完，')+'去第 '+next.n+' 章'+I('ArrowRight',17),'primary')}</div>`
}
function lesson(id){
  const s=byId[id],ch=s.ch,at=items.indexOf(s),learned=state.done.includes(id)
  const brief=isQuick(ch)&&location.hash.split('/')[2]==='quick'
  const quickLink=isQuick(ch)?link(chapterPath(ch),I('BookOpen',16)+'本章速览',brief?'current':''):''
  const list=quickLink+ch.items.map(t=>link('lesson/'+t.id,`<em>${t.id}</em><span>${t.title}</span>${state.done.includes(t.id)?I('CircleCheck',16):''}`,!brief&&id===t.id?'current':'')).join('')
  const source=excerpts[id]?btn('sample:'+s.page,I('FileText',16)+(id==='7.4'?'样章核对至定义 7-8':'对照 PDF 样章')+I('ArrowUpRight',14),'textbtn'):btn('source',I('Info',15)+'依教材目录整理','muted')
  return `<div class="crumb">${link('home',I('ChevronLeft',17)+'章节复习')}<i>/</i>${ch.group}篇<i>/</i>第 ${ch.n} 章</div>
  <div class="reader"><aside class="paper">
    <div class="aside-title">${illustration(ch.n)}<small>第 ${pad(ch.n)} 章</small><h2>${ch.title}</h2>${meter(completed(ch.items),ch.items.length)}</div>
    <div class="sublist">${list}</div>
    <div class="aside-foot">${btn('chapter:'+ch.n,I('NotebookPen',17)+'本章练习 · '+ch.items.length*2+' 题','secondary')}<small>教材习题见第 ${ch.ex} 页</small></div>
  </aside>
  <article class="paper lesson">${brief?quickLesson(ch):`
    <div class="meta"><span>${s.id} 节　·　教材第 ${s.page} 页起</span>${source}</div>
    <h1>${s.title}</h1>
    <p>${rich(s.text)}</p>${formulas(s)}${detailList(s)}
    <h2>${I('PencilLine',20)}手算例题</h2><p>${rich(s.example)}</p>
    <ol>${s.steps.map((step,i)=>`<li><b>${i+1}</b><div>${rich(step)}</div></li>`).join('')}</ol>
    <div class="tip">${I('Lightbulb',19)}<div><strong>易错提醒</strong> ${rich(s.warning)}</div></div>
    ${excerpts[id]?`<section class="refs"><h2>${I('BookOpen',18)}教材对照</h2><p>点击页码查看原书，复习时跳过编程段落。</p>${excerpts[id].map(([p,name])=>btn('sample:'+p,'<span>'+name+'</span><span>第 '+p+' 页 '+I('ArrowUpRight',14)+'</span>','ref')).join('')}</section>`:''}
    <div class="lesson-actions">${btn('master:'+id,I(learned?'CheckCheck':'Check')+(learned?'已掌握':'标记掌握'),learned?'selected':'secondary')}
    ${btn('section:'+id,'随堂练习 · 2 题'+I('ArrowRight',17),'primary')}</div>
    ${lessonPager(at,ch)}`}

  </article></div>`
}
function formulaPage(){
  return pagehead('Sigma','公式速查','按篇查找公式，点击小节名回看推导和例题。',btn('search',I('Search',17)+'搜索考点','secondary'))+tabs()+
    picked().map(ch=>`<section class="paper formula-list"><h2>第 ${ch.n} 章　${ch.title}</h2>
    ${ch.items.map(s=>`<div>${link('lesson/'+s.id,s.id+'　'+s.title+I('ArrowUpRight',15))}${formulas(s)}</div>`).join('')}</section>`).join('')
}
function practice(){
  const answered=questions.filter(q=>q.id in state.answers).length
  return pagehead('NotebookPen','题库练习',`已答 ${answered} / ${questions.length} 道 · 每题附解析${picked().some(isQuick)?'。随机 10 题中，第 5、6 章合计最多 1 题。':''}`,btn('random',I('Shuffle',18)+'随机练习 10 题','primary'))+
    tabs()+`<div class="paper drills">${picked().map(ch=>{
      const q=questions.filter(q=>q.s.ch===ch),correct=q.filter(i=>state.answers[i.id]).length
      return `<div><small>第 ${pad(ch.n)} 章</small><strong>${ch.title}</strong><span>答对 ${correct} / ${q.length}</span>${btn('chapter:'+ch.n,(isQuick(ch)?'选做练习':'开始练习')+I('ChevronRight',16),'textbtn')}</div>`
    }).join('')}</div>`
}
function mistakes(){
  return pagehead('BookMarked','错题本',`还有 ${wrong.length} 道待订正。重新答对后，题目会自动移出。`,wrong.length?btn('retry',I('RotateCcw',17)+'全部重练','primary'):'')+
  (wrong.length?wrong.map(q=>`<section class="paper error-card"><div class="meta">${link('lesson/'+q.s.id,q.s.id+' '+q.s.title+I('ArrowUpRight',15))}${btn('single:'+q.id,'重新作答'+I('ArrowRight',16),'textbtn')}</div><p>${rich(q.ask)}</p></section>`).join(''):
  `<div class="paper empty">${I('CheckCheck',36)}<h2>暂无错题</h2><p>答错的题目会保存在这里，随时可以重练。</p>${link('practice','去做练习'+I('ArrowRight'),'primary')}</div>`)
}
function shuffle(list){
  const a=list.slice()
  for(let j=a.length-1;j>0;j--){
    const k=Math.floor(Math.random()*(j+1));[a[j],a[k]]=[a[k],a[j]]
  }
  return a
}
function randomSet(pool){
  const basics=shuffle(pool.filter(q=>isQuick(q.s.ch)&&q.options.length===4&&['5.1','5.2','6.1','6.2'].includes(q.s.id)))
  const main=pool.filter(q=>!isQuick(q.s.ch))
  return shuffle([...main,...basics.slice(0,1)]).slice(0,10)
}
function start(pool,label,back){
  quiz={pool:pool.map(q=>({...q,choices:shuffle(q.options)})),label,back,pos:0,replies:[]}
  go('quiz')
}
function parseNumber(raw){
  const s=raw.normalize('NFKC').replace(/−/g,'-').trim()
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\s*\/\s*[+-]?\d+(?:\.\d*)?|%)?$/.test(s))return NaN
  if(s.endsWith('%'))return Number(s.slice(0,-1))/100
  if(!s.includes('/'))return Number(s)
  const [a,b]=s.split('/').map(Number)
  return a/b
}
function answer(value){
  const q=quiz.pool[quiz.pos]
  if(quiz.replies[quiz.pos])return
  const multi=q.options.length>1
  if(value!==null&&!multi&&!Number.isFinite(parseNumber(value))){
    $('#inputerror').textContent='请输入有效数字、分数或百分数，分母不能为零。'
    $('#numeric').focus();return
  }
  const right=value!==null&&(multi?value===q.options[0]:Math.abs(parseNumber(value)-parseNumber(q.options[0]))<0.000501)
  quiz.replies.push({right,value})
  state.answers[q.id]=right
  const previous=$('.quiz .meter i').style.transform
  save(q.id);refresh();head();main.innerHTML=exercise()
  progressFrom(previous)
  feedback(right)
  const panel=$('.result')
  if(panel.getBoundingClientRect().bottom>innerHeight)panel.scrollIntoView({block:'nearest'})
  $('#nextBtn').focus({preventScroll:true})
}
function exercise(){
  const {pool,label,pos,replies,back}=quiz
  const total=pool.length
  const bar=`<div class="crumb">${link(back,I('ChevronLeft',16)+'返回')}<i>/</i>${label}</div>`
  if(pos===total){
    const fail=pool.filter((q,i)=>!replies[i].right)
    return bar+`<div class="paper empty"><div class="score" style="--done:${1-fail.length/total}turn"><span>${total-fail.length}<small> / ${total}</small></span></div><h2>${fail.length?'还有 '+fail.length+' 题需要巩固':'全部答对'}</h2><p>${fail.length?'错题已加入错题本，可立即重练。':'本组练习已完成，可以继续复习下一节。'}</p>
    <div class="actions">${link(back,'返回复习','secondary')}${fail.length?btn('retryset',I('RotateCcw')+'重练错题','primary'):btn('random',I('Shuffle')+'再练 10 题','primary')}</div></div>`
  }
  const q=pool[pos],reply=replies[pos],choice=q.options.length>1
  const type=choice?'单选题':'计算填空'
  const showAnswer=choice?rich(q.options[0]):tex(q.options[0].includes('/')?'\\frac{'+q.options[0].replace('/','}{')+'}':q.options[0])
  const options=q.choices.map((v,k)=>{
    const cls=reply?(v===q.options[0]?'right':v===reply.value?'bad':''):''
    return `<button class="choice ${cls}" data-action="choose:${k}" ${reply?'disabled':''}><b>${'ABCD'[k]}</b><span>${rich(v)}</span>${cls?I(cls==='right'?'CircleCheck':'CircleX',19):''}</button>`
  }).join('')
  return bar+`<article class="paper quiz">
    <div class="meta"><strong>${type} · 原创</strong><span>${pos+1} / ${total}</span></div>
    ${meter(replies.length,total)}
    <div class="note">${q.s.id}　${q.s.title}　·　教材第 ${q.s.page} 页起</div>
    <h2>${rich(q.ask)}</h2>
    ${choice?'<div class="choices">'+options+'</div>':`<form id="calc"><label for="numeric">可填分数或小数，非整除结果至少保留三位小数</label>
    <div class="actions"><input id="numeric" name="answer" autocomplete="off" placeholder="输入你的答案" ${reply?'disabled':''}>${reply?'':'<button type="submit" class="primary">提交答案</button>'}</div><div id="inputerror" role="alert"></div></form>`}
    ${!reply?btn('skip','暂时不会，查看解析','muted skip'):''}
    ${reply?`<div role="status" class="result ${reply.right?'right':'bad'}"><h3>${I(reply.right?'CircleCheck':'CircleX',20)}${reply.right?'回答正确':reply.value===null?'已加入错题本':'回答有误'}</h3>
    <p>正确答案　${showAnswer}</p><p>${rich(q.why)}</p></div>
    <div class="lesson-actions">${link('lesson/'+q.s.id,'回看考点'+I('ArrowUpRight',16),'textbtn')}<button class="primary" id="nextBtn" data-action="next">${pos+1===total?'查看结果':'下一题'}${I('ArrowRight',17)}</button></div>`:''}
  </article>`
}
function results(query){
  const terms=query.trim().toLowerCase().split(/\s+/)
  const match=(...fields)=>terms.every(t=>fields.join(' ').toLowerCase().includes(t))
  const matches=items.flatMap(s=>{
    const top=match(s.id,s.ch.title,s.title,s.text,s.warning,s.example,s.math)?[{...s,path:s.id}]:[]
    const deep=query.trim()?s.topics.filter(t=>match(t.id,t.title,t.note)).map(t=>({...t,path:s.id+'/'+t.id})):[]
    return [...top,...deep]
  })
  $('#results').innerHTML=matches.length?matches.map(s=>link('lesson/'+s.path,`<em>${s.id}</em><span>${s.title}</span><small>第 ${s.page} 页</small>${I('ChevronRight',16)}`)).join(''):'<p>当前范围内没有匹配项。试试“极限”或“矩阵”。</p>'
}
function popup(kind){
  if(kind==='sync'){
    modal.innerHTML=syncDialog()
    if(owner)$('#accountSuffix').textContent=owner.slice(-8)
    modal.showModal()
    playback()
    return
  }
  const searching=kind==='search'
  const info=`<p>依据陆伟峰、谷瑞主编的《人工智能数学基础》目录照片整理，节号与页码已核对<a href="https://www.tup.tsinghua.edu.cn/bookscenter/bookcatalog?id=08893001" target="_blank" rel="noopener" class="catalogref">清华大学出版社目录</a>。ISBN 9787302632368。</p>
    <p>第 7 章第 88–116 页已对照出版社样章，覆盖 7.1 至 7.3 和 7.4 开头。其他内容依据节名与数学原理编写，未核对全书正文。例题为整理或改编，练习均为原创。</p>
    ${btn('sample:88',I('FileText',16)+'查看官方样章（29 页）'+I('ArrowUpRight',14),'textbtn')}`
  const scope=`<p>按目录勾叉保留第 1–10、14–16 章中的数学内容，跳过编程操作与打叉的章节。第 5、6 章各看一页速览即可。每组 10 道随机练习中，这两章合计最多出现 1 道基础选择题。</p>
    ${course.filter(isQuick).map(c=>`<label class="scope"><input type="checkbox" value="${c.n}" ${state.scope.includes(c.n)?'checked':''}>第 ${c.n} 章　${c.title}</label>`).join('')}
    <p class="hint">关闭章节后，复习目录、题库、错题和公式会同步调整，已保存的学习记录仍会保留。</p>
    ${btn('apply','应用范围','primary wide')}`
  modal.innerHTML=`<div class="meta"><h2 id="dialogTitle">${{search:'搜索考点',scope:'复习范围',source:'教材与内容说明'}[kind]}</h2>${btn('close',I('X',20),'icon','关闭')}</div>
    ${searching?'<input type="search" id="find" autocomplete="off" aria-label="搜索" placeholder="输入节号、考点或关键词"><div id="results"></div>':kind==='scope'?scope:info}`
  modal.showModal()
  playback()
  if(searching){results('');$('#find').focus()}
}
let sampleURL
function sample(page){
  if(hosted){window.open((github?'./sample.pdf#page=':'/sample.pdf#page=')+(page-87),'_blank','noopener');return}
  if(!sampleURL){
    const binary=atob($('#sample').textContent)
    const arr=new Uint8Array(binary.length)
    for(let i=0;i<arr.length;i++)arr[i]=binary.charCodeAt(i)
    sampleURL=URL.createObjectURL(new Blob([arr],{type:'application/pdf'}))
  }
  window.open(sampleURL+'#page='+(page-87),'_blank','noopener')
}
modal.addEventListener('close',playback)
function render(reset=true,fromSync=false){
  if(hosted&&!owner&&!guest)return
  const previous=$('main .meter i')?.style.transform
  const lastSection=sub
  const pointOpen=$('.points')?.open
  stopScene()
  refresh()
  if(modal.open)modal.close()
  const lastRoute=route
  ;[route,sub]=location.hash.slice(1).split('/')
  if(!route||route==='quiz'&&!quiz||route==='lesson'&&!items.includes(byId[sub]))route='home'
  if(route!==lastRoute)tab=0
  if(route==='lesson'&&!fromSync&&reset){
    state.last=sub;save()
  }
  head()
  const view={home,lesson,formulas:formulaPage,practice,quiz:exercise,wrong:mistakes}
  if(!Object.hasOwn(view,route)){route='home';head()}
  main.className='shell '+route
  main.innerHTML=view[route](sub)+`<footer><span>${I('BookOpen',15)}人工智能数学基础 · 目录复习版</span>${btn('source','教材与内容说明'+I('Info',14),'muted')}${backed?'':'<span>存储不可用，进度仅在本次保留</span>'}</footer>`
  if(route==='home'){
    mountScene()
    watchCards()
  }
  if(!reset&&route==='lesson'&&pointOpen&&$('.points'))$('.points').open=true
  if((!reset&&route==='lesson')||(route==='quiz'&&lastRoute==='quiz'))progressFrom(previous)
  if(route==='lesson'&&lastRoute==='lesson'&&lastSection!==sub)main.classList.add('switch-section')
  if(reset&&route!==lastRoute)main.classList.add('enter-page')
  if(route==='quiz'&&$('#numeric')&&quiz.replies[quiz.pos]?.value)$('#numeric').value=quiz.replies[quiz.pos].value
  if(route==='lesson'&&matchMedia('(max-width:800px)').matches){
    const focus=$('.sublist .current')
    $('.sublist').scrollLeft=focus.offsetLeft-24
  }
  if(reset){
    const selected=$('.point.highlight')
    if(selected)selected.scrollIntoView({block:'center'})
    else window.scrollTo(0,0)
  }
  document.title=(route==='lesson'?byId[sub].title:route==='quiz'?quiz.label:route==='home'?'人工智能数学基础':nav.find(a=>a[0]===route)[2])+' · 数学自习室'
}
function go(path){
  if(location.hash==='#'+path)render()
  else location.hash=path
}
document.addEventListener('click',e=>{
  if(e.target===modal){
    const r=modal.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
  }
  const anchor=e.target.closest('a[href^="#"]')
  if(anchor){
    if(modal.open)modal.close()
    if(anchor.hash===location.hash){tab=0;render()}
    return
  }
  const b=e.target.closest('[data-action]')
  if(!b)return
  const [act,val]=b.dataset.action.split(':')
  const back=route==='quiz'?quiz.back:location.hash.slice(1)||'home'
  switch(act){
    case 'search':case 'source':case 'scope':case 'sync':popup(act);break
    case 'export':exportProgress();break
    case 'import':$('#progress-file').click();break
    case 'connect-device':connectDevice();break
    case 'disconnect-device':disconnectDevice();break
    case 'merge-guest':mergeGuest();break
    case 'sync-now':setStatus('同步中');syncNow();break
    case 'close':modal.close();break
    case 'apply':
      state.scope=[...modal.querySelectorAll('input:checked')].map(c=>Number(c.value))
      refresh()
      if(!items.includes(byId[state.last]))state.last=null
      quiz=null;save();render(false);notify('已更新复习范围');break
    case 'continue':{
      const list=selectedItems(),last=list.find(s=>s.id===state.last)
      const next=list.find(s=>!reviewed(s))
      const target=last&&!reviewed(last)?last:next||list[0]
      go(isQuick(target.ch)?chapterPath(target.ch):'lesson/'+target.id);break
    }
    case 'filter':changeFilter(+val);break
    case 'diagram':switchDiagram((scene.index+Number(val)+3)%3,Number(val));break
    case 'play':togglePlay();break
    case 'sample':sample(+val);break
    case 'master':
      state.done=state.done.includes(val)?state.done.filter(i=>i!==val):[...state.done,val]
      save();render(false)
      notify(state.done.includes(val)?'已记录掌握进度':'已取消掌握标记');break
    case 'read':{
      const ch=byId[sub].ch
      if(completed(ch.items)<ch.items.length)state.done.push('quick:'+val)
      save();go(chapterPath(nextChapter(ch)));break
    }
    case 'optional':start(questions.filter(q=>q.s.id===val&&q.options.length===4),'速览自测',back);break
    case 'chapter':start(questions.filter(q=>q.s.ch.n===+val),'第 '+val+' 章练习',back);break
    case 'section':start(questions.filter(q=>q.s.id===val),val+' 随堂练习',back);break
    case 'random':{
      const qs=(route==='home'||route==='practice')&&tab?questions.filter(q=>q.s.ch.group===chapters[tab]):questions
      start(randomSet(qs),'随机练习',back);break
    }
    case 'retry':start(wrong,'错题重练','wrong');break
    case 'single':start(wrong.filter(q=>q.id===val),'错题重练','wrong');break
    case 'retryset':start(quiz.pool.filter((q,i)=>!quiz.replies[i].right),'错题重练',back);break
    case 'skip':answer(null);break
    case 'choose':answer(quiz.pool[quiz.pos].choices[+val]);break
    case 'next':quiz.pos++;sceneChange();break
  }
})
document.addEventListener('submit',e=>{
  if(e.target.id==='calc'){
    e.preventDefault()
    const val=$('#numeric').value
    answer(val);$('#numeric').value=val
  }
})
document.addEventListener('input',e=>{
  if(e.target.id==='find')results(e.target.value)
  if(e.target.id==='numeric')$('#inputerror').textContent=''
})
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault()
    if(!modal.open)popup('search')
  }
})
document.addEventListener('change',e=>{
  if(e.target.id==='progress-file'&&e.target.files[0])importProgress(e.target.files[0])
})
window.addEventListener('hashchange',sceneChange)
