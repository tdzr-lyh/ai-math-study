const fs = require('node:fs')
const vendor = './node_modules'
const katex = require(vendor+'/katex')
const lucide = require(vendor+'/lucide')
const read = f=>fs.readFileSync(f,'utf8').replaceAll('\r','')
const data=[], ids=new Set()
const svg = Object.fromEntries('BookOpen NotebookPen NotebookTabs Sigma Search ArrowRight ArrowLeft ArrowUpRight Shuffle Check CheckCheck ChevronDown ChevronLeft ChevronRight ChevronsRight ListFilter FileText Lightbulb ListChecks CircleHelp RotateCcw X AlertCircle Menu BookMarked Layers PencilLine Play Pause Target CircleCheck Circle ClipboardList GraduationCap Settings2 LibraryBig ScanText Calculator Eye PanelLeft ListRestart CircleX ArrowDown NotebookText Info Cloud Upload Download Smartphone RefreshCw Sparkles SquarePen'.split(' ').map(k=>{
  const [tag,attrs,children]=lucide[k]
  return [k,children.map(([t,a])=>'<'+t+' '+Object.entries(a).map(([key,val])=>key+'="'+val+'"').join(' ')+'/>').join('')]
}))
const validateTex=tex=>katex.renderToString(tex,{throwOnError:true,strict:'ignore'})
for(const group of ['微积分','线性代数','概率统计']){
  const lines=read(group+'.txt').trim().split('\n').filter(Boolean)
  let ch
  while(lines.length){
    const [id,page,title]=lines.shift().split('|')
    if(id.startsWith('#')){
      ch={n:Number(id.slice(1)),title:page,ex:+title,group,items:[]}
      data.push(ch)
      continue
    }
    if(!id.startsWith(ch.n+'.')||ids.has(id)||!+page||!title)throw Error(id)
    ids.add(id)
    const [text,math,example,steps,warning,one,two]=lines.splice(0,7)
    const questions=[one,two].map((line,k)=>{
      const parts=line.split('|'),ask=parts.shift(),why=parts.pop()
      if(parts.length!==[4,1][k]||new Set(parts).size!==parts.length)throw Error(line)
      return {id:id+'-'+k,ask,options:parts,why}
    })
    math.split('~').forEach(validateTex)
    for(const line of [text,example,steps,warning,one,two]){
      if(line.split('$').length%2!==1) throw Error(line)
      for(const match of line.matchAll(/\$([^$]+)\$/g))validateTex(match[1])
    }
    ch.items.push({id,page:+page,title,text,math,example,steps:steps.split('~'),warning,questions,topics:[]})
  }
}
const sections=new Map(data.flatMap(ch=>ch.items.map(s=>[s.id,s])))
for(const line of read('目录细目.txt').trim().split('\n')){
  const [id,page,title,...rest]=line.split('|')
  const note=rest.join('|'), section=sections.get(id.slice(0,id.lastIndexOf('.')))
  if(!section||!title||!note||!+page||+page<section.page||ids.has(id)||note.split('$').length%2!==1)throw Error(line)
  for(const match of note.matchAll(/\$([^$]+)\$/g))validateTex(match[1])
  ids.add(id)
  section.topics.push({id,title,page:+page,note})
}
const kd=vendor+'/katex/dist/'
const fontcss=read(kd+'katex.min.css').replace(/url\(fonts\/([\w-]+\.woff2)\)[^}]+/g,(_,f)=>'url(data:font/woff2;base64,'+fs.readFileSync(kd+'fonts/'+f).toString('base64')+') format("woff2")')
const pdf=fs.readFileSync('../public/sample.pdf').toString('base64')
const motionRoot=__dirname
const motion=require(vendor+'/esbuild').buildSync({
  stdin:{contents:'export {animate} from "motion/mini"',resolveDir:motionRoot},
  format:'iife',globalName:'Motion',bundle:true,minify:true,write:false
}).outputFiles[0].text
const license=['katex','lucide'].map(lib=>read(vendor+'/'+lib+'/LICENSE')).join('\n')+'\n'+['motion/LICENSE.md','framer-motion/LICENSE.md','tslib/LICENSE.txt'].map(p=>read(motionRoot+'/node_modules/'+p)).join('\n')
const js=['graphs.js','motion.js','app.js','sync.js'].map(read).join('\n')
new Function(js)
const syncQR='data:image/png;base64,'+fs.readFileSync('同步版二维码.png').toString('base64')
const pagesQR='data:image/png;base64,'+fs.readFileSync('GitHub二维码.png').toString('base64')
const page=(hosted,github=false)=>`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>人工智能数学基础 · 数学自习室</title>
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%232960fa' rx='8'/%3E%3Cpath d='M7 8h18M7 24h18M7 8l10 8L7 24' fill='none' stroke='white' stroke-width='3'/%3E%3C/svg%3E">
<style>${fontcss}\n${read('style.css')}</style>
</head><body>
<header id="header"></header><main id="main"></main>
<dialog aria-labelledby="dialogTitle" id="dialog"></dialog>
<div id="toast" role="status" aria-live="polite"></div>
<script type="application/octet-stream" id="sample">${hosted?'':pdf}</script>
<!-- ${license} -->
<script>${read(kd+'katex.min.js')}</script>
<script>${motion}</script>
<script>const hosted=${hosted},github=${github},syncQR=${JSON.stringify(github?pagesQR:syncQR)};
${github?read('pages.js'):''}
const course=${JSON.stringify(data)},icons=${JSON.stringify(svg)};
${js}
</script></body></html>`
const file=page(false)
fs.writeFileSync('index.html',file)
if(process.argv.includes('--sync')){
  const dir='..'
  fs.mkdirSync('../docs',{recursive:true})
  fs.writeFileSync('../docs/.nojekyll','')
  fs.writeFileSync('../docs/index.html',page(true,true))
  fs.copyFileSync('../public/sample.pdf','../docs/sample.pdf')
  fs.writeFileSync(dir+'/public/study.html',page(true))
  fs.writeFileSync(dir+'/db/sections.json',JSON.stringify([...sections.keys()]))
}
console.log(data.length+' chapters, '+sections.size+' sections, '+(ids.size-sections.size)+' topics, '+sections.size*2+' questions, '+Math.round(Buffer.byteLength(file)/1024)+' KiB')
