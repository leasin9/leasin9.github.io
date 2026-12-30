const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d')
const worlds=[
 ['Vesper','暮星 · 在光与暗的交界，听见星尘的回声。',26,-.37],
 ['Caelum','天穹 · 冰蓝的潮汐，漫过无声的极夜。',198,.46],
 ['Lyra','天琴 · 一束紫色的光，穿过漫长的梦。',272,-.93]
]
let index=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
let viewing=false,x=0,y=0,dx=0,dy=0,t=0,w,h,r,layer,stars=[]
const {sin,cos,sqrt,random,PI}=Math
function paint(){
 const [name,description,hue,angle]=worlds[index]
 const color=(l,a=1)=>'hsla('+hue+',95%,'+l+'%,'+a+')'
 document.body.style.setProperty('--tone',color(77))
 $('h1').textContent=name
 $('p').textContent=description
 $('b').textContent='0'+(index+1)
 $('em').style.width=(index+1)*100/3+'%'
 const scale=Math.min(devicePixelRatio,2,2300/Math.max(innerWidth,innerHeight))
 w=canvas.width=innerWidth*scale
 h=canvas.height=innerHeight*scale
 r=Math.round(Math.min(w*.226,h*.348))
 if(w/h<=.8)r=Math.round(Math.min(w*.31,h*.178))
 layer=document.createElement('canvas')
 layer.width=layer.height=6*r
 const c=layer.getContext('2d')
 c.translate(3*r,3*r)
 c.rotate(angle)
 function glow(u,v,size,pairs){
  const g=c.createRadialGradient(u,v,0,u,v,size)
  for(const [s,l,a] of pairs)g.addColorStop(s,color(l,a))
  c.fillStyle=g;c.fillRect(u-size,v-size,size*2,size*2)
 }
 glow(0,0,2.7*r,[[0,60,.75],[.37,56,.42],[.52,48,.13],[1,40,0]])
 glow(-.4*r,-.45*r,1.45*r,[[0,95,1],[.28,70,.95],[.5,50,.2],[1,50,0]])
 let seed=125
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 function ring(front){
  const tilt=[.175,.26,.115][index]
  for(let j=0;j<680;j++){
   const d=1.17+j*.00225
   const density=(.6+.4*cos(j*.065))*(j>310&&j<345?.035:1)*Math.exp(-((j-200)**2)/92000)
   c.beginPath();c.ellipse(0,0,r*d,r*d*tilt,0,front?0:PI,front?PI:2*PI)
   c.lineWidth=r*.0018
   c.strokeStyle=color(60+rand()*39,density*rand()*.66);c.stroke()
   c.fillStyle=color(90,density*.9)
   for(let k=0;k<64;k++){
    const a=rand()*PI+(front?0:PI),s=rand()**5*r*.006+.35
    c.fillRect(cos(a)*d*r,(sin(a)*d*tilt+(rand()-.5)*.023)*r,s,s)
   }
  }
 }
 ring(false)
 // Shade a sphere in local coordinates with layered turbulent bands.
 const img=c.createImageData(2*r,2*r),pixels=img.data
 const grid=Float32Array.from({length:65536},rand)
 function noise(a,b){
  const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j
  const row=n=>grid[(i+n*256)&65535]*(1-u)+grid[(i+1+n*256)&65535]*u
  return row(j)*(1-v)+row(j+1)*v
 }
 for(let j=0;j<2*r;j++)for(let i=0;i<2*r;i++){
  const u=i/r-1,v=j/r-1,q=1-u*u-v*v
  if(q<0)continue
  const z=sqrt(q),light=-.58*u-.81*v
  const a=u+z*.35,b=v+.04*noise(a*5,v*8)+.012*noise(a*17,v*30)
  let texture=0
  for(let f=1;f<=64;f*=2)texture+=noise(a*f*4,b*f*26)/f**.32
  const rim=Math.exp(-z*12),day=Math.max(0,light-.94*z)
  const power=day**1.6*(.08+texture**3*.048)+rim*(.09+1.6*Math.max(0,light))
  const base=5+rand()*4+texture*2+light*3
  const rgb=[[255,128,61],[70,178,255],[177,98,255]][index]
  const k=4*(j*2*r+i)
  for(let m=0;m<3;m++)pixels[k+m]=base+m*1.6+power*rgb[m]+rim*day*160
  pixels[k+3]=255
 }
 const ball=document.createElement('canvas')
 ball.width=ball.height=2*r;ball.getContext('2d').putImageData(img,0,0)
 c.drawImage(ball,-r,-r)
 c.globalCompositeOperation='lighter'
 glow(-.6*r,-.8*r,.56*r,[[0,91,.85],[.08,70,.5],[.42,55,.12],[1,50,0]])
 ring(true)
 stars=Array.from({length:Math.floor(w*h/1050)},()=>[rand()*w,rand()*h,rand()**5*1.5+.45,rand()*6])
 draw()
}
function draw(){
 ctx.fillStyle='#06070b';ctx.fillRect(0,0,w,h)
 ctx.fillStyle='#fff'
 for(const [a,b,s,f] of stars){
  ctx.globalAlpha=.42+.34*sin(t+f)
  ctx.fillRect((a+t*s*1.4+w+x*s*12)%w,b+y*s*8,s,s)
 }
 ctx.globalAlpha=1
 const mobile=w/h<=.8
 ctx.save()
 ctx.translate(w*(viewing?.5:mobile?.56:.715)+x*r*.09,h*(viewing?.5:mobile?.32:.48)+y*r*.08)
 ctx.rotate(.03*sin(t*.22)+x*.04)
 ctx.drawImage(layer,-3*r,-3*r)
 ctx.restore()
}
let last=0
function tick(now){
 if(!paused&&now-last>30){
  t+=Math.min(.1,(now-last)/1000);last=now
  x+=(dx-x)*.08;y+=(dy-y)*.08;draw()
 }
 requestAnimationFrame(tick)
}
function change(n){index=(index+n+3)%3;paint()}
$('section button').onclick=()=>change(-1)
$('section button:last-of-type').onclick=()=>change(1)
function mode(on){viewing=on;document.body.classList.toggle('view',on);draw();$(on?'#back':'#focus').focus()}
$('#focus').onclick=()=>mode(true)
$('#back').onclick=()=>mode(false)
function label(){$('#pause').textContent=paused?'▷　播放':'Ⅱ　暂停'}
$('#pause').onclick=()=>{paused=!paused;label()}
onkeydown=e=>{
 if(e.key==='Escape')mode(false)
 if(e.key==='ArrowRight')change(1)
 if(e.key==='ArrowLeft')change(-1)
}
onpointermove=e=>{dx=e.clientX/innerWidth*2-1;dy=e.clientY/innerHeight*2-1}
let start
canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId)}
canvas.onpointerup=e=>{if(Math.abs(start-e.clientX)>50)change(start>e.clientX?1:-1)}
let audio,gain,playing=false
$('#sound').onclick=()=>{
 if(!audio){
  audio=new AudioContext();gain=audio.createGain();gain.gain.value=0;gain.connect(audio.destination)
  for(const hz of [110,110.24,164.81,220.3,329.63]){
   const osc=audio.createOscillator();osc.frequency.value=hz;osc.connect(gain);osc.start()
  }
 }
 audio.resume();playing=!playing
 gain.gain.setTargetAtTime(playing?.026:0,audio.currentTime,.23)
 $('#sound span').textContent=playing?'ON':'OFF'
 $('#sound').setAttribute('aria-pressed',playing)
}
let timer
onresize=()=>{clearTimeout(timer);timer=setTimeout(paint,100)}
paint();label();requestAnimationFrame(tick)
