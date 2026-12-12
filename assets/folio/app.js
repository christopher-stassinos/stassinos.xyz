// Preserve links from the previous portfolio.
function resolveLegacyLink(){
  const target = {
    '#/home':'home', '#/bot':'experience', '#/memory':'about', '#/history':'about',
    '#/trajectory':'work', '#/metrics':'about', '#/console':'contact',
    '#/trajectory/siem-home-lab':'siem', '#/trajectory/network-traffic-analysis':'traffic',
    '#/trajectory/alpaca-gpu-trading-bot':'market', '#/trajectory/flux-decentralized-hosting':'flux'
  }[location.hash]
  if(target){
    history.replaceState(null,'','#'+target)
    document.getElementById(target)?.scrollIntoView({behavior:'instant'})
  }
}
resolveLegacyLink()
addEventListener('hashchange',resolveLegacyLink)

const $ = selector => document.querySelector(selector)
const sound = $('#sound')
const zone = new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZoneName:'short'})
function clock(){$('.location time').textContent=zone.format(new Date())}
clock();setInterval(clock,1000)
// A small generative score. Audio and the scheduler only run on request.
let ac,mix,on=false,scheduler,stopTimer
const phrases=[
  [45,52,60,64,71,76,72,64],
  [41,48,60,64,69,72,76,67],
  [48,55,59,62,67,71,76,79],
  [43,50,57,62,67,74,71,62]
]
let beat=0,nextBeat=0
function voice(hz,level,start,duration){
  const osc=ac.createOscillator(),vol=ac.createGain()
  osc.frequency.value=hz
  vol.gain.setValueAtTime(.00001,start)
  vol.gain.exponentialRampToValueAtTime(level,start+.14)
  vol.gain.exponentialRampToValueAtTime(.00001,start+duration)
  osc.connect(vol).connect(mix)
  osc.start(start);osc.stop(start+duration+.02)
}
function tick(){
  if(!on)return
  if(nextBeat<ac.currentTime-.1)nextBeat=ac.currentTime+.04
  while(nextBeat<ac.currentTime+.45){
    const phrase=phrases[Math.floor(beat/8)%phrases.length],step=beat%8
    const hz=440*2**((phrase[step]-69)/12)
    voice(hz,step<2?.095:.042,nextBeat,step<2?10:5)
    voice(hz*2.002,.009,nextBeat+.025,3.4)
    voice(hz,.014,nextBeat+.47,4)
    beat++
    nextBeat+=step===7?1.7:.85
  }
}
sound.onclick=async()=>{
  clearTimeout(stopTimer);clearInterval(scheduler)
  if(!ac){
    ac=new AudioContext()
    mix=ac.createGain();mix.gain.value=0;mix.connect(ac.destination)
  }
  on=!on
  sound.setAttribute('aria-pressed',on)
  sound.querySelector('span').textContent=on?'Sound on':'Sound off'
  if(on){
    await ac.resume()
    if(!on)return
    mix.gain.setTargetAtTime(.84,ac.currentTime,.1)
    tick();scheduler=setInterval(tick,170)
  }else{
    mix.gain.setTargetAtTime(0,ac.currentTime,.055)
    stopTimer=setTimeout(()=>ac.suspend(),420)
  }
}
/* Theme & navigation */
const root=document.documentElement
const styleSwitch=$('#style-switch')
function updateTint(){
  const pixel=root.dataset.style==='pixel',dark=root.dataset.theme==='dark'
  $('meta[name="theme-color"]').content=pixel?(dark?'#191628':'#fffdf4'):(dark?'#151514':'#f8f8f6')
}

function applyStyle(){
  const pixel=root.dataset.style==='pixel'
  const action=pixel?'Switch to Classic':'Switch to Pixel'
  styleSwitch.setAttribute('aria-label',action+' style')
  styleSwitch.querySelector('.hint').textContent=action
  for(const asset of document.querySelectorAll('[data-classic][data-pixel]')){
    const attr=asset.tagName==='LINK'?'href':'src'
    const next=asset.dataset[root.dataset.style]
    if(asset.getAttribute(attr)!==next)asset.setAttribute(attr,next)
  }
  updateTint()
  document.dispatchEvent(new Event('stylechange'))
}

styleSwitch.onclick=()=>{
  root.dataset.style=root.dataset.style==='pixel'?'classic':'pixel'
  try{localStorage.csStyle=root.dataset.style}catch{}
  const url=new URL(location.href)
  if(url.searchParams.has('style')){
    url.searchParams.delete('style')
    try{history.replaceState(history.state,'',url)}catch{}
  }
  applyStyle()
  scrollState()
}
applyStyle()

function updateTheme(){
  const dark=root.dataset.theme==='dark'
  $('#theme use').setAttribute('href',dark?'#sun':'#moon')
  $('#theme').setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme')
  updateTint()
  document.dispatchEvent(new Event('themechange'))
}
$('#theme').onclick=()=>{
  root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
  try{localStorage.csTheme=root.dataset.theme}catch{}
  updateTheme()
}
updateTheme()
const toggle=$('#toggle'),nav=$('nav')
function setNav(open){
  nav.classList.toggle('open',open)
  toggle.setAttribute('aria-expanded',open)
  toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation')
  $('#toggle use').setAttribute('href',open?'#close':'#menu')
}
toggle.onclick=()=>{setNav(!nav.classList.contains('open'));if(nav.classList.contains('open'))nav.firstElementChild.focus()}
document.addEventListener('click',e=>{if(!toggle.contains(e.target))setNav(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){setNav(false);toggle.focus()}})
document.addEventListener('focusin',e=>{if(!nav.contains(e.target)&&!toggle.contains(e.target))setNav(false)})
const sections=[...document.querySelectorAll('main>section')]
function scrollState(){
  const nearBottom=scrollY+innerHeight>=document.documentElement.scrollHeight-5
  const section=nearBottom?sections.at(-1):sections.filter(s=>s.getBoundingClientRect().top<innerHeight*.34).at(-1)||sections[0]
  for(const link of nav.children){
    if(link.hash.slice(1)===section.id)link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  }
}
addEventListener('scroll',scrollState,{passive:true})
addEventListener('resize',scrollState)
scrollState()

const projects=[...document.querySelectorAll('.projects a')]
const filters=[...document.querySelectorAll('.filters button')]
filters.forEach(button=>button.onclick=()=>{
  filters.forEach(f=>f.setAttribute('aria-pressed',f===button))
  projects.forEach(p=>p.hidden=button.dataset.filter!=='all'&&button.dataset.filter!==p.dataset.category)
  $('.projects').classList.toggle('filtered',button.dataset.filter!=='all')
  scrollState()
})

const studies={
  ai:{
    field:'AI infrastructure',
    lead:'I set up a dedicated VLAN for a Mac mini, a NucBox and two NVIDIA DGX Spark systems.',
    diagram:true,alt:'Mac mini and NucBox clients share a VLAN with two NVIDIA DGX Spark compute nodes.',
    steps:[
      ['Job routing','I submit jobs from either client. The Sparks run the AI workloads and return the results over the lab network.']
    ]
  },
  firebox:{
    field:'Network security',
    lead:'I configured and installed a WatchGuard Firebox firewall to control network traffic.',
    diagram:true
  },
  sql:{
    field:'Database infrastructure',
    lead:'I migrated SQL services to a new database environment.',
    diagram:true
  },
  sckit:{
    field:'Incident response',
    lead:'My team and I handled SCKit cleanup across our entire client base.',
    steps:[
      ['Why the scope mattered','SCKit targeted managed service providers through ScreenConnect. The worm could spread between client devices and technician workstations, putting other managed environments at risk.']
    ],
    sources:[
      ['Microsoft Security','https://www.microsoft.com/en-us/security/blog/2026/11/13/sckit-abuses-screenconnect-deploy-remote-access-target-technician-sessions/'],
      ['Huntress','https://www.huntress.com/blog/sckit-worm-rogue-screenconnect']
    ]
  },
  siem:{
    field:'Detection and recovery',
    lead:'I built an Active Directory lab to detect suspicious account activity and test recovery.',
    steps:[
      ['Detection','I wrote Splunk searches to flag repeated sign-in failures, account lockouts and privilege escalation.'],
      ['Recovery','After a rollback, I confirmed the workstation still trusted the domain and sent new Sysmon events to Wazuh. I also restored the full log archive.']
    ]
  },
  traffic:{
    field:'Network investigation',
    lead:'I used Wireshark and tcpdump to reconstruct network sessions from live traffic and saved captures.',
    steps:[
      ['Credential exposure','I found readable usernames and passwords in HTTP and FTP traffic.'],
      ['Possible ARP spoofing','I flagged conflicting IP-to-MAC mappings and repeated unsolicited ARP replies for review.']
    ]
  },
  antminer:{
    field:'Mining hardware',
    lead:'I set up a Bitmain Antminer to mine Bitcoin using Braiins OS firmware.',
    diagram:true,alt:'Illustration of an air-cooled Antminer.',
    steps:[
      ['Firmware','Braiins OS lets operators set a power limit and automatically tunes individual chips within that budget.']
    ]
  },
  flux:{
    field:'Distributed infrastructure',
    lead:'I deployed a WordPress site on FluxCloud and operated a FluxNode.',
    steps:[
      ['Hosting','My node contributed computing resources to applications on the Flux network.'],
      ['Mining','During Flux’s GPU mining era, I ran a separate six-GPU rig to support the blockchain.']
    ]
  },
  market:{
    field:'Research infrastructure',
    lead:'I separated market data collection from model training so experiments could run without interrupting the data feed.',
    steps:[
      ['Data collection','A Mac mini stores market data in SQLite and handles paper trading through the Alpaca API.'],
      ['Model training','A separate GPU rig trains models on fixed database snapshots so I can repeat experiments with the same data.'],
      ['Monitoring','A Flask dashboard tracks paper positions, database health and GPU usage.']
    ]
  }
}
const dialog=$('dialog'),next=$('#next-project')
function showCase(){
  const current=projects.find(p=>p.hash===location.hash)
  if(!current){if(dialog.open)dialog.close();return}
  if(current.hidden)filters[0].click()
  const item=studies[current.hash.slice(1)]
  const visible=projects.filter(p=>!p.hidden)
  const following=visible[(visible.indexOf(current)+1)%visible.length]
  $('#discipline').textContent=item.field
  $('#project-title').textContent=current.querySelector('h3').textContent
  const diagram=item.diagram?'<img class="topology" src="'+current.querySelector('img').getAttribute('src')+'" alt="'+(item.alt||'')+'" width="780" height="406">':''
  $('#case-content').innerHTML='<p>'+item.lead+'</p>'+diagram+
    (item.steps||[]).map(([label,copy])=>'<h3>'+label+'</h3><p>'+copy+'</p>').join('')+
    (item.sources?'<h3>Incident reports</h3><div class="reports">'+item.sources.map(([label,url])=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+'</a>').join('')+'</div>':'')
  next.href=following.hash;next.textContent=following.querySelector('h3').textContent
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  $('#dismiss').focus({preventScroll:true})
}
projects.forEach(p=>p.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  history.pushState({fromWork:true},'',p.hash);showCase()
})
next.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  e.preventDefault();history.replaceState(history.state,'',next.hash);showCase()
}
function dismiss(){
  if(history.state?.fromWork){history.back()}
  else{history.replaceState(null,'','#work');dialog.close();$('#work').scrollIntoView()}
}
$('#dismiss').onclick=dismiss
dialog.oncancel=e=>{e.preventDefault();dismiss()}
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()
})
addEventListener('hashchange',showCase)
showCase()
let copyTimer
$('#copy-email').onclick=async()=>{
  const email=$('.address a')
  try{await navigator.clipboard.writeText(email.textContent);$('.feedback').textContent='Email copied'}
  catch{
    const range=document.createRange()
    range.selectNodeContents(email)
    getSelection().removeAllRanges();getSelection().addRange(range)
    const copied=document.execCommand('copy')
    $('.feedback').textContent=copied?'Email copied':'Address selected. Use Copy to save it.'
  }
  clearTimeout(copyTimer);copyTimer=setTimeout(()=>$('.feedback').textContent='',3200)
}
