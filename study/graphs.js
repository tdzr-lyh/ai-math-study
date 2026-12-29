const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const points=(n,f)=>seq(n,i=>f(i).map(t=>+t.toFixed(2)).join(',')).join(' ')
// Three diagrams share a 640 × 300 coordinate plane. Only their transforms change during playback.
const meshAt=(u,v)=>{
  const h=106*Math.exp(-4.9*((u-.25)**2+(v+.16)**2))-62*Math.exp(-4.3*((u+.58)**2+(v-.12)**2))
    +74*Math.exp(-5*((u+.31)**2+(v-.99)**2))-33*Math.sin(3*u)*Math.sin(2.4*v)
  return [317+155*u-122*v,146+31*u+49*v-h]
}
const track=u=>meshAt(u,.12+.23*Math.sin(4*u-2.26))
const label=(x,y,s,size=19)=>`<text x="${x}" y="${y}" font-size="${size}" class="plot-label">${s}</text>`
const halo=`<circle r="15" fill="#265bff" opacity=".19" class="aura"/><circle r="7.4" fill="#0a40df" stroke="white" stroke-width="3"/>`
function surface(){
  const gridPoint=(u,v)=>[317+155*u-122*v,197+31*u+49*v]
  const line=(a,b,c,d)=>'M'+gridPoint(a,b)+'L'+gridPoint(c,d)
  const grid=seq(17,i=>line(-1,i/8-1,1,i/8-1)+line(i/8-1,-1,i/8-1,1)).join('')
  const N=46, row=j=>seq(N+1,i=>meshAt(i*2/N-1,j*2/N-1).map(v=>+v.toFixed(1)).join(','))
  let bands='',back=row(0)
  for(let j=1;j<=N;j++){
    const front=row(j)
    const legs=seq(N+1,i=>'M'+back[i]+'L'+front[i]).join('')
    bands+=`<path fill="url(#water)" d="M${back.join(' ')}L${front.slice().reverse().join(' ')}Z"/><path d="M${back.join(' ')}${legs}" fill="none"/>`
    back=front
  }
  const path=points(161,i=>track(i/80-1))
  return `<defs>
    <linearGradient id="water" gradientUnits="userSpaceOnUse" x1="275" y1="25" x2="375" y2="235">
      <stop stop-color="#fafefe"/><stop offset=".23" stop-color="#a0e7ff"/><stop offset=".51" stop-color="#579bff"/>
      <stop offset=".78" stop-color="#205aea"/><stop offset="1" stop-color="#142fc2"/>
    </linearGradient>
    <linearGradient id="net" gradientUnits="userSpaceOnUse" x2="0" y2="222">
      <stop stop-color="#1f64fb"/><stop offset=".49" stop-color="#1751eb"/><stop offset="1" stop-color="#a7eaff"/>
    </linearGradient>
    <marker id="arr" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0 1 7 4 0 7" fill="none" stroke="#4971be"/></marker>
  </defs>
  <g class="mesh-sway">
    <g fill="none"><path d="${grid}" stroke="#81a9ee" stroke-width=".85" opacity=".7"/>
    <path stroke="#4f76be" stroke-width="1.15" marker-end="url(#arr)" d="${line(-1.68,0,1.27,0)}"/>
    <path stroke="#4f76be" stroke-width="1.15" marker-end="url(#arr)" d="${line(0,1.51,0,-2.2)}"/>
    <path stroke="#4f76be" stroke-width="1.15" marker-end="url(#arr)" d="M317 206V14"/></g>
    ${label(523,235,'x')+label(588,89,'y')+label(299,20,'z')}
    <g stroke="url(#net)" stroke-width="1.03" stroke-linejoin="round">${bands}<polyline points="${back.join(' ')}" fill="none"/></g>
    <polyline points="${path}" fill="none" stroke="#1155f9" stroke-width="4.4"/>
    <polyline points="${path}" fill="none" stroke="white" stroke-width="2.5"/>
    <path class="projection" d="M0 0V1" stroke="#174fec" stroke-width="1.4" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
    <g class="trail">${seq(8,i=>`<circle r="${5-i*.43}" fill="#fff" opacity="${.95-.09*i}"/>`).join('')}</g>
    <g class="traveller">${halo}</g>
  </g>
  ${label(452,33,'z = f (x, y)',24)}`
}
function vectorSum(){
  const arrow=(name,c)=>`<g class="${name}"><path d="M0 0H1" stroke="${c}" stroke-width="3.6" vector-effect="non-scaling-stroke"/><path d="M0 0 -16 -6 -13 0 -16 6Z" fill="${c}"/></g>`
  return `<g transform="translate(102 229)">
    <path stroke="#91b4e9" fill="none" d="${seq(8,i=>'M0 '+(-28*i)+'H420').join('')+seq(16,i=>'M'+(28*i)+' 0V-196').join('')}" opacity=".45"/>
    <path d="M-30 0H473l-9-4m9 4-9 4M0 27V-216l-4 9m4-9 4 9" stroke="#5b79b9" stroke-width="1.5" fill="none"/>
    <path class="parallelogram" d="M0 0H1V1H0Z" fill="url(#satin)"/>
    <path class="opposite" d="M1 0V1H0" fill="none" stroke="#315ce7" stroke-width="1.7" stroke-dasharray="6 5" vector-effect="non-scaling-stroke"/>
    ${arrow('va','#193cba')+arrow('vb','#0f8fdf')+arrow('vc','#164bff')}
    <g class="trace-v">${halo}</g>
    <circle r="4" fill="#143579"/>
    ${label(-20,18,'O')+label(478,6,'x')+label(-20,-205,'y')+label(165,-7,'a',26)}
    <g class="label-b">${label(-20,-9,'b',26)}</g><g class="label-c">${label(7,-5,'a + b',25)}</g>
  </g>`
}
function gaussian(){
  const curve=points(181,i=>[(i-90)*2.2,-145*Math.exp(-.5*((i-90)/23)**2)])
  return `<g transform="translate(311 224)">
    <path d="${seq(19,i=>'M'+((i-9)*28)+' 0V-6').join('')}M-266 0H273l-8-4m8 4-8 4" stroke="#5984c6" stroke-width="1.6" fill="none"/>
    <g class="bell">
      <path d="M${curve}V0H-198Z" fill="url(#satin)"/>
      <polyline points="${curve}" fill="none" stroke="#1955fc" stroke-width="3.5" vector-effect="non-scaling-stroke"/>
      <g stroke="#174fec" stroke-width="1.25" stroke-dasharray="4 4"><path d="M0 0V-145M-50.6 0V-88M50.6 0V-88"/></g>
    </g>
    <g class="sigma-left">${label(-25,25,'μ − σ')}</g><g class="sigma-right">${label(-7,25,'μ + σ')}</g>
    ${label(-6,25,'μ')+label(280,6,'x')}
    <g class="summit">${halo}</g>
    ${label(121,-176,'N (μ, σ²)',24)}
  </g>`
}
const diagrams=[surface(),vectorSum(),gaussian()]
const diagramNames=['二元函数曲面','向量加法','正态分布']
function graphic(i){
  return `<svg role="img" aria-label="${diagramNames[i]}" class="plot" viewBox="0 0 640 300">
    <defs><linearGradient id="satin" x1="0" x2=".2" y1="0" y2="1"><stop stop-color="#2555f9" stop-opacity=".8"/><stop offset="1" stop-color="#46bcff" stop-opacity=".17"/></linearGradient></defs>
    ${diagrams[i]}</svg>`
}
function illustration(n){
  const axis=(x,y)=>`<path d="M9 ${y}H145m-4-3 4 3-4 3M${x} 94V6m-3 4 3-4 3 4" stroke="#adc1e4" stroke-width="1.15"/>`
  const curve=(d,color='#2d67fa',sw=2.5)=>`<path d="${d}" stroke="${color}" stroke-width="${sw}"/>`
  const point=(x,y,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#2765ff" stroke="white" stroke-width="1.6"/>`
  const dash=d=>`<path d="${d}" stroke="#7b9def" stroke-width="1.3" stroke-dasharray="3 4"/>`
  const fill=d=>`<path d="${d}" fill="url(#wash${n})"/>`
  const text=(x,y,str)=>`<text x="${x}" y="${y}" font-size="15" fill="#3667cd" font-style="italic" font-family="Georgia,serif">${str}</text>`
  let art
  switch(n){
    case 1:
      art=axis(34,77)+fill("M35 77 Q58 75 72 47 T134 17 V77Z")+dash('M34 16H141M78 77V38H34')+curve("M12 87 C28 67 48 88 72 47 S112 18 137 16")+point(78,38)+text(14,18,'L')
      break
    case 2: art=axis(41,76)+fill('M24 76Q84 109 125 12V76Z')+curve('M13 68 Q76 118 127 10')+curve('M54 88L138 15','#80a6ff',1.8)+dash('M96 76V51H41')+point(96,51)+text(102,17,'k');break
    case 3: art=axis(34,78)+dash('M49 78V21 M102 79V62')+curve('M14 84 C23 53 31 21 49 21 C70 21 81 62 102 62 Q122 62 139 12')+point(49,21)+point(102,62);break
    case 4: case 5:{
      const mesh=(i,j)=>{let a=i/6-1,b=j/6-1;return [77+36*a-29*b,64+12*a+12*b-(n===4?23*a*a-15*b*b+10:19*(a*a+b*b))]}
      art=axis(77,65)+seq(13,i=>curve('M'+points(13,j=>mesh(i,j))+' M'+points(13,j=>mesh(j,i)),'#4c80ff',1.05)).join('')
      if(n===5)art+=curve('M73 15L72 37 70 54 77 64','#123ddc',2)+point(73,15)+point(72,37)+point(70,54)+point(77,64)
      break}
    case 6:art=axis(34,79)+fill('M34 79L73 20 138 9 99 68Z')+dash('M73 20L138 9 99 68')+curve('M34 79L73 20l-8 4m8-4 0 9M34 79L99 68l-7-3m7 3-5 6M34 79L138 9l-9 1m9-1-4 9')+text(50,30,'a')+text(92,86,'b');break
    case 7:case 8: {
      const mat=[[1,2,0],[0,1,3],[2,0,1]]
      art=curve(n===7?'M37 13H28V87H37M119 13H128V87H119':'M28 13V87M128 13V87')+
      mat.map((a,i)=>a.map((v,j)=>`<text x="${47+j*26}" y="${34+i*22}" font-size="19" fill="#3060bc" font-family="Georgia,serif">${v}</text>`).join('')).join('')
      if(n===8)art+=dash('M36 15L116 85M116 15L36 85')
      break}
    case 9:art=axis(37,76)+curve('M12 10L138 75','#8cb0fd')+curve('M15 92L125 6')+point(77,43)+dash('M37 43H77V76');break
    case 10:art=axis(50,76)+dash('M50 76L115 12M19 86L140 48')+curve('M50 76L115 12l-9 2m9-2-2 9M50 76L99 61l-8-3m8 3-5 6')+text(118,29,'λv')+text(99,74,'v');break
    case 14:art='<circle cx="57" cy="51" r="34" fill="#dceaff" stroke="#7da7ff" stroke-width="1.8"/><circle cx="98" cy="51" r="34" fill="#6c9bff" fill-opacity=".36" stroke="#336ffc" stroke-width="1.8"/>'+text(38,56,'A')+text(106,56,'B');break
    case 15:art=axis(22,82)+fill('M29 82C62 82 52 17 81 17S101 82 134 82Z')+curve('M14 82C62 82 52 17 81 17S101 82 141 82')+dash('M81 82V17');break
    case 16:art=axis(20,82)+[16,28,55,67,40,23,9].map((v,i)=>`<rect x="${27+i*16}" width="11" y="${82-v}" height="${v}" rx="2" fill="${i===3?'#376df8':'#b5ceff'}"/>`).join('')+dash('M80 10V88');break
  }
  return `<svg class="art" aria-hidden="true" viewBox="0 0 154 100" fill="none" stroke-linejoin="round" stroke-linecap="round"><defs><linearGradient id="wash${n}" x2="0" y2="1"><stop stop-color="#aac8ff" stop-opacity=".68"/><stop offset="1" stop-color="#deeaff" stop-opacity=".14"/></linearGradient></defs>${art}</svg>`
}
