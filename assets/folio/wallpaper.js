// Pixel landscape. Rebuild on a fixed-resolution grid to keep sharp, square
// silhouettes at every screen size, including portrait displays.
;(()=>{
 const c=document.querySelector('#landscape'),g=c.getContext('2d')
 const {floor,round,sin,cos,abs,min,max,pow}=Math
 let W,H,seed
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function rect(x,y,w,h,col){
   g.fillStyle=col;g.fillRect(round(x),round(y),round(w),round(h))
 }
 const dot=(x,y,col)=>rect(x,y,1,1,col)
 const colors=[
  ['#b1a8f9','#c7b4fe','#e7c2f1','#ffc5ba','#ffdfa3','#fff4b5','#fffae3','#ffebcb','#ffd1c2','#ecacde','#c692e8','#ad85dc','#956fd4','#7754b6','#543994','#392575','#211747','#120f2a'],
  ['#438bdb','#75c8fa','#a4e1ff','#ceedff','#ffedcf','#fffaa9','#ffffff','#fffbec','#d6eaff','#afd5fb','#abc4f7','#839bdc','#7098ce','#406cb4','#3455a1','#203e71','#1a2d55','#101b32'],
  ['#151732','#282458','#3c3273','#61468d','#d77a94','#fff3df','#fffafd','#d0bce1','#9584cd','#786dc2','#6f5db1','#6752a8','#534793','#443883','#362572','#271f55','#1b1542','#100d2c']
 ]
 function rgb(hex){return hex.slice(1).match(/../g).map(n=>parseInt(n,16))}
 function mix(a,b,u){return 'rgb('+a.map((v,i)=>round(v+(b[i]-v)*u)).join(',')+')'}
 function landscape(){
  if(!c.clientHeight)return
  const p=colors[document.documentElement.dataset.theme==='dark'?2:0]
  seed=798521
  H=c.height=round(min(c.clientHeight/1.8,340))
  W=c.width=round(c.clientWidth*H/c.clientHeight)
  const night=p===colors[2],S=H/340
  const mobile=c.clientWidth<=720
  const sky=p.slice(0,5).map(rgb)
  for(let y=0;y<H*.9;y++){
    let f=min(3.9999,y/H*4.80),k=floor(f)
    const q=floor((f-k)*12)/12
    rect(0,y,W,1,mix(sky[k],sky[k+1],q))
    if((f-k)-q<.013&&q>0)for(let x=0;x<W;x+=2)dot(x+y%2,y,mix(sky[k],sky[k+1],q-1/12))
  }
  // Concentric rings around a setting sun.
  const X=round(W*.943),Y=round(H*.728),R=round(H*.055)
  for(let y=-R*3;y<=3*R;y++)for(let x=-R*3;x<=3*R;x++){
    const r=Math.hypot(x,y)/R
    if(r<1){
     if(!night||Math.hypot(x+R*.38,y+R*.35)>R*.96)dot(X+x,Y+y,p[5])
    }else if(r<3&&!night){
     g.globalAlpha=.34*pow((3-floor(r*4)/4)/2,1.45)
     dot(X+x,Y+y,p[5]);g.globalAlpha=1
    }
  }
  for(let n=0;n<W*(night?.92:.31);n++){
    const x=floor(rnd()*W),y=floor(rnd()*H*.49)
    const s=rnd();if(mobile ? (x/W>.04&&x/W<.945&&y/H>.047) : (x/W>.045&&x/W<.50&&y/H>.09))continue
    g.globalAlpha=.35+.64*rnd()
    dot(x,y,p[6])
    if(s>.926){
      g.globalAlpha=.9
      rect(x-1,y,3,1,p[6]);rect(x,y-2,1,5,p[6])
      if(s>.974){rect(x-2,y,5,1,p[6]);rect(x,y-3,1,7,p[6]);g.globalAlpha=.5;rect(x-1,y-1,3,3,p[6])}
    }
    g.globalAlpha=1
  }
  function cloud(cx,base,size){
    const r=round(size*S),lobes=[]
    for(let j=0;j<16;j++){
      let x=r*(rnd()*2-1),rr=r*(.06+rnd()*.27)*(1-.55*abs(x)/r)
      lobes.push([x,rr,.28*r*max(0,1-abs(x)/r)*rnd()])
    }
    for(let x=-r;x<=r;x++){
      let top=0
      for(const [dx,rad,y] of lobes){
        const d=x-dx
        if(abs(d)<rad)top=max(top,Math.sqrt(rad*rad-d*d)+y)
      }
      top=max(top,2.5*max(0,1-(x/r)**2))
      const y=base-round(top)
      const l=max(1,top*.14)
      if(top>0){
        rect(cx+x,y,1,top,p[8])
        rect(cx+x,y,1,l,p[6])
        rect(cx+x,y+l,1,top*.32,p[7])
        if(top>4)rect(cx+x,y+top*.82,1,top*.18,p[9])
      }
    }
    for(let k=0;k<15;k++){
      const x=cx+(rnd()-.56)*2.4*r,y=base+floor(rnd()*8-4)
      rect(x,y,r*(.04+rnd()*.55),1+rnd(),p[k%3+7])
    }
  }
  for(const [x,y,r] of mobile?[[.98,.062,14],[-.04,.49,27],[.93,.56,18],[.025,.71,27],[.94,.71,29]]:[[-.062,.34,31],[.10,.75,43],[.36,.70,28],[.527,.42,34],[.495,.46,14],[.67,.182,27],[.994,.36,57],[.929,.40,17],[1.008,.62,41],[.585,.72,51],[.236,.078,13]])cloud(x*W,y*H,r)
  for(let n=0;n<80;n++){
    let y=(.68+rnd()*.12)*H
    g.globalAlpha=rnd()*.6
    rect(rnd()*W,y,rnd()*W*.118,1+floor(rnd()*2),p[6+floor(rnd()*3)])
  }
  g.globalAlpha=1
  // Silhouettes broken by ridges and sunlit faces.
  function ridge(level,amp,span,k){
    let heights=[],slope=0,walk=0
    for(let x=0;x<W;x++){
      const v=x/(S*span)
      const y=(.46+.54*level)*H+amp*S*.85*(sin(v+2*k)+.43*cos(v*2.5+k)+.18*sin(8*v+k)+.09*cos(13*v))
      slope=.69*slope+.76*(rnd()-.5);walk=walk*.82+slope
      heights.push(round(y+walk))
    }
    for(let x=0;x<W;x++){
      const y=heights[x]
      rect(x,y,1,H-y,p[k])
      const lit=heights[min(x+6,W-1)]-y
      if(lit>0&&k<14){
        rect(x,y,1,max(1,lit*1.55+rnd()*2),p[k-1])
        for(let j=0;j<lit*2;j++)dot(x,y+lit+rnd()*lit*3,p[k-1])
      }
      if(k>=13&&rnd()<.5)tree(x,y+1,(2+rnd()*(k===13?6:16))*S,p[k])
    }
  }
  function tree(x,y,height,col){
    height=round(height)
    const thick=max(1,floor(height/22))
    rect(x-thick*.5,y-height,thick,height+2,col)
    for(let j=3;j<height*.94;j++){
      const d=j/height
      let left=j*(.105+.12*rnd())*(1+.29*sin(j*.6)),right=left*(.68+.52*rnd())
      if(rnd()<.14)left*=.42
      rect(x-left,y-height+j,left+right,1,col)
      if(height>20){
        rect(x-left-1,y-height+j+1,round(left*.85),1,col)
        rect(x+right*.4,y-height+j+1,right*.75,1,col)
      }
    }
  }
  ridge(.583,10,31,10);ridge(.616,14,47,11);ridge(.664,13,22,12)
  ridge(.735,12,49,13);ridge(.79,19,41,14)
  for(const k of [15,16,17]){
   for(let x=0;x<W;x++){
    const y=(.924+.05*(k-15))*H-abs(x/W-.52)**2*H*.25+sin(x/(S*42)+k)*9*S
    rect(x,y,1,H-y,p[k])
    if(rnd()<.21)tree(x,y+2,(5+rnd()**2*15)*S,p[k])
   }
  }
  for(const [x,h] of [[.004,88],[.048,74],[.104,45],[.134,55],[.22,24],[.723,35],[.817,50],[.904,77],[.947,64],[.989,114]])tree(x*W,H,h*S*.60,p[17])
 }
 new ResizeObserver(landscape).observe(c)
 document.addEventListener('themechange',landscape)
 landscape()
})()
