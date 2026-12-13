// Vice. A seeded pixel skyline, composed around the intro and viewer.
// Drawing at a fixed logical resolution keeps the silhouettes crisp on retina displays.
function drawVice(canvas,g){
  const {min,max,round,floor,ceil,sin,cos,abs,PI,sqrt}=Math
  const night=document.documentElement.dataset.theme==='dark'
  const mobile=canvas.clientWidth<=720
  const W=canvas.width=round(canvas.clientWidth/max(1.65,canvas.clientHeight/370))
  const H=canvas.height=round(canvas.clientHeight*W/canvas.clientWidth)
  const S=H/370
  const rel=el=>{
    const box=document.querySelector(el).getBoundingClientRect(),base=canvas.getBoundingClientRect()
    return {x:(box.left-base.left)*W/base.width,r:(box.right-base.left)*W/base.width,
      y:(box.top-base.top)*H/base.height,b:(box.bottom-base.top)*H/base.height}
  }
  const intro=rel('.intro'),viewer=rel('figure'),actions=rel('.actions .cv'),heading=rel('h1')
  let seed=62177
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const dice=n=>floor(random()*n)
  const pick=arr=>arr[dice(arr.length)]
  function rect(x,y,w,h,col){
    g.fillStyle=col;g.fillRect(round(x),round(y),round(w),round(h))
  }
  const dot=(x,y,col)=>rect(x,y,1,1,col)
  function line(x,y,u,v,color,weight=1){
    const steps=max(1,ceil(max(abs(u-x),abs(v-y))))
    for(let i=0;i<=steps;i++)rect(x+(u-x)*i/steps,y+(v-y)*i/steps,weight,weight,color)
  }
  const rgb=hex=>hex.match(/../g).map(n=>parseInt(n,16))
  const mix=(a,b,t)=>'rgb('+a.map((v,i)=>round(v+(b[i]-v)*t)).join(',')+')'
  const sky=(night?['100d35','1c1959','302573','44227b','802775','fc4d83','ff977b']
    :mobile?['59d7f6','adbfff','f4bff1','ffbad7','ffa4b8','ff8b93','ffcf78']
    :['56ceed','83e7f7','b6dafa','e3ccff','feb2d7','ff969e','ffcf78']).map(rgb)
  for(let y=0;y<H;y++){
    const f=min(5.999,y/H*7.03),i=floor(f),step=floor((f-i)*16)/16
    rect(0,y,W,1,mix(sky[i],sky[i+1],step))
    if(f-i-step<.014&&step>0)for(let x=y%2;x<W;x+=2)dot(x,y,mix(sky[i],sky[i+1],step-1/16))
  }
  // Four-point glints and small stars. Keep the copy area clear.
  for(let i=0;i<W*(night?.88:.24);i++){
    const x=dice(W),y=dice(.615*H),size=random()
    if(x>intro.x-4&&x<intro.r+2&&y>intro.y-6&&y<intro.b+4)continue
    const color=pick(night?['#ffe3f0','#bbdefc','#fbb9ec']:['#fff','#e3fcff','#fffad6'])
    g.globalAlpha=random()*.56+.44
    dot(x,y,color)
    if(size>.947){
      rect(x-1,y,3,1,color);rect(x,y-2,1,5,color)
      if(size>.991){rect(x-2,y,5,1,color);rect(x,y-3,1,7,color)}
    }
  }
  g.globalAlpha=1
  const X=round(mobile?heading.r-.102*(heading.r-heading.x):max(.473*W,(viewer.x+actions.r)*.5))
  const Y=round(mobile?heading.y+(heading.b-heading.y)*.775:.746*H)
  const R=round(mobile?min(.083*W,(heading.b-heading.y)*.254):min(.137*H,.081*W,(viewer.x-actions.r)*.398))
  function solarDisc(){
    const top=rgb(night?'ffda9c':'fffde6'),low=rgb(night?'ff247a':mobile?'ffae43':'ffcf4e')
    if(mobile){
      for(let i=16;i>=2;i--){
        const r=R*i*.26
        g.globalAlpha=night?.015:.049
        for(let y=-floor(r);y<=r;y++){
          const dx=round(sqrt(r*r-y*y))
          rect(X-dx,Y+y,dx*2+1,1,night?'#ff4790':'#ff9ab9')
        }
      }
    }
    for(let i=19;i>4;i--){
      const r=i*R/5
      g.globalAlpha=.007+(.028*(19-i)/14)
      for(let y=-floor(r);y<=r;y++){
        const dx=round(sqrt(r*r-y*y));rect(X-dx,Y+y,2*dx+1,1,night?'#fe4088':'#ffe85b')
      }
    }
    g.globalAlpha=1
    for(let y=-R;y<=R;y++){
      const v=y/R,rx=round(sqrt(R*R-y*y))
      if(v>.83||[[-.122,-.084],[.07,.118],[.257,.331],[.438,.532],[.642,.758]].some(([a,b])=>v>a&&v<b))continue
      rect(X-rx,Y+y,2*rx+1,1,mix(top,low,Math.pow((v+1)*.5,1.65)))
    }
  }
  solarDisc()
  // Stacked sunlit thunderheads with long wind-sheared tails.
  function cloud(cx,base,r,opacity=1){
    const p=night?['#bb5799','#71358c','#4a287a','#432570']:['#fff8d2','#ffe0ce','#ffadc4','#ec92c0']
    const lobes=[]
    for(let k=0;k<20;k++){
      const x=(random()*2-1)*r,h=(.07+.18*random())*r*(1-.67*abs(x/r))
      lobes.push([x,h,h*random()*.74])
    }
    g.globalAlpha=opacity
    for(let i=-round(r);i<=r;i++){
      let top=1
      for(const [x,h,offset] of lobes)if(abs(x-i)<h)top=max(top,sqrt(h*h-(i-x)**2)+offset)
      top=round(top)
      rect(cx+i,base-top,1,top,p[2])
      rect(cx+i,base-top,1,max(1,round(.15*top)),p[0])
      if(top>2)rect(cx+i,base-top+max(1,round(.15*top)),1,top*.36,p[1])
      if(top>6)rect(cx+i,base-2,1,1,p[3])
    }
    for(let j=0;j<12;j++)rect(cx+(random()*2-1.16)*r,base+dice(7)-2,max(1,r*(random()*.52)),1,pick(p))
    g.globalAlpha=1
  }
  seed=701
  if(!mobile){
    cloud(.251*W,H*.053,min(22*S,W*.046),.74)
    if(intro.y>H*.195){
      cloud(.745*W,H*.13,W*.09,.88)
      cloud(.647*W,H*.15,W*.034,.76)
      cloud(.022*W,H*.175,W*.074,.82)
    }
    cloud(viewer.x-.03*W,H*.38,min(41*S,W*.05),.82)
    cloud(viewer.x-.063*W,H*.408,min(13*S,W*.021),.7)
    cloud(W*.988,H*.476,54*S,.95)
    cloud(W*.933,H*.514,19*S,.73)
    cloud(-W*.019,H*.317,W*.046,.75)
    cloud(W*.99,H*.644,40*S,.9)
    cloud(.245*W,H*.779,min(53*S,W*.085),.85)
    cloud(X+R*1.45,Y-.47*R,R*.58,.9)
    cloud(X-1.27*R,Y+.14*R,R*.44,.67)
  }else{
    cloud(W*.29,H*.024,12,.8)
    cloud(W*.99,Y+R*.66,R*.61,.85)
    cloud(W*1.055,H*.088,W*.104,.88)
    cloud(W*.015,viewer.y-9,W*.149,.76)
    cloud(W*.96,viewer.y-4,W*.155,.7)
    cloud(W*.04,H*.688,W*.26,.86)
    cloud(W*.966,H*.728,W*.23,.71)
  }
  for(let i=0;i<W*.125;i++){
    const x=dice(W),y=H*(mobile?.68:.708)+dice(.132*H)
    if(abs(x-X)<R*1.48)continue
    g.globalAlpha=.15+random()*.4
    rect(x,y,dice(36)+3,1,night?'#ff7b95':'#ffedc2')
  }
  g.globalAlpha=1
  if(!mobile){
    const bird=(x,y,s)=>{
      const p=night?'#d88baa':'#85487f'
      rect(x-s,y-1,s,1,p);rect(x,y,2,1,p);rect(x+2,y-1,s,1,p)
      if(s>=3){rect(x-s-1,y-2,2,1,p);rect(x+s+1,y-2,2,1,p)}
    }
    if(R<29){
      bird(X-2,Y-R-13,2);bird(X+7,Y-R-18,2);bird(X-9,Y-R-22,1)
    }else{
      bird(X-7,Y-R-13,3);bird(X+6,Y-R-20,2);bird(X-19,Y-R-25,2)
    }
  }
  // Three distances of towers. The middle layer catches the last direct light.
  const ink=night?'#0d0a27':'#211139',purple=night?'#1a1245':'#39205b'
  const lights=night?['#ff5397','#ffd4b4','#58f2f1','#b4a4fe','#7facff']:['#ff89af','#ffd493','#7ae4e5','#e899cb','#b389eb']
  function tower(x,y,w,layer,style){
    x=round(x);y=round(y);w=round(w)
    const [wall,shade,rim,glass]=layer===0?(night?['#813279','#762975','#b33e83','#ba4a86']:['#e3839e','#d476a3','#fca894','#ffbeb3']):
      layer===1?(night?['#432063','#351d5f','#cd499d','#663177']:['#aa56a4','#884b99','#fa8398','#d77db5']):
      layer===2?(night?['#261956','#1b1047','#f555a4','#4d3786']:['#654091','#462b7b','#ff7d91','#a664a3']):
      [purple,ink,night?'#3788bd':'#b85fa9',night?'#30316b':'#593376']
    const right=x<X,side=right?x+w-1:x
    const darkW=round(w*.34)
    rect(x,y,w,H-y,wall)
    rect(right?x:x+w-darkW,y,darkW,H-y,shade)
    rect(side,y,1,H-y,rim)
    rect(x,y,w,1,rim)
    if(layer===0){
      if(random()<.6)rect(x+1,y-dice(6),w*.54,6,wall)
      return
    }
    if(style===1||style===3){
      rect(x+2,y-3,w-4,3,shade)
      rect(x+3,y-5,w-7,2,wall)
      rect(x+3,y-5,w-7,1,rim)
      if(style===3){
        const tip=y-9-dice(7)
        rect(x+4,tip,1,y-tip,shade);rect(x+6,tip+5,1,y-tip-5,shade)
        dot(x+4,tip,'#fff6ad')
      }
    }else if(style===0)rect(x+2,y-2,max(2,w*.36),2,shade)
    if(layer===1){
      for(let i=y+3;i<H;i+=4)
        for(let j=x+1;j<x+w-1;j+=3)if(random()<.6)rect(j,i,1,1,random()<.06?lights[0]:glass)
      return
    }
    const tint=pick(lights)
    for(let i=y+3;i<H;i+=style===2?5:4){
      if(style===2){
        rect(x-1,i,w+2,1,shade)
        rect(x+1,i-1,w-2,1,glass)
        if(random()<.5)rect(side-(right?3:0),i-1,3,1,tint)
      }else{
        for(let j=x+2;j<x+w-2;j+=4){
          if(random()<.86)rect(j,i,2,2,random()<(night?.44:.27)?(random()<.54?tint:pick(lights)):glass)
        }
      }
    }
    if(style===1||style===3){
      rect(x+w-4,y+1,1,H-y,shade)
      rect(x+2,y+1,1,H-y,shade)
      rect(side+(right?-1:1),y-2,1,H-y-3,layer===2?rim:tint)
    }
  }
  seed=1723
  const base=mobile?viewer.b+5:H*.824
  for(let k=0;k<4;k++){
    let x=-10
    while(x<W){
      const w=(k===0?4:k===1?7:k===2?11:15)+dice(7+k*4)
      const valley=max(0,1-abs(x+w*.5-X)/(.143*W))
      let y=base+(H-base)*(.04+.215*k-(.22+.11*k)*random()**1.5+.11*valley)
      if(mobile)y=max(viewer.b+4,y)
      tower(x,y,w,k,dice(4))
      x+=w+dice(3)-1
    }
    if(!mobile&&k===2){
      const edge=max(actions.r+10,X-R*1.48)
      if(edge<X-R*.91)tower(edge-7,Y-3,14,2,3)
      tower(X+R*.93,Y+1,12,2,2)
      tower(X+R*1.21,Y-.31*R,18,2,1)
      tower(X+R*1.65,Y-.12*R,11,2,3)
      tower(W*.148,H*.812,18,2,2)
      tower(W*.176,H*.831,13,2,0)
      tower(W*.033,H*.682,15,2,1)
      tower(W*.005,H*.73,14,2,3)
      tower(W*.938,H*.699,19,2,2)
    }
  }
  // Step-backed Art Deco buildings with neon brows, casement windows and vertical signs.
  function deco(cx,y,wide,sign){
    cx=round(cx);y=round(y)
    const pink=night?'#ff4798':'#ff6099',teal=night?'#3df4ed':'#60f5e0',wall=night?'#302056':'#6c3b88'
    rect(cx-wide,y,wide*2,H-y,wall)
    rect(cx-wide,y-3,wide*2,3,ink)
    rect(cx-wide,y-2,wide*2,1,teal)
    rect(cx-wide,y+1,wide*2,2,pink)
    rect(cx-wide,y+4,wide*2,1,ink)
    for(let j=y+8;j<H;j+=10){
      rect(cx-wide,j,wide*2,6,ink)
      for(let i=cx-wide+1;i<cx+wide-2;i+=4){
        const col=random()<.4?pick(lights):purple
        rect(i,j+1,3,4,col);rect(i,j+4,3,1,wall)
      }
      rect(cx-wide,j+7,wide*2,1,pink)
    }
    rect(cx-9,y-7,18,H-y+7,purple)
    rect(cx-7,y-11,14,H-y+11,wall)
    rect(cx-5,y-14,10,H-y+14,ink)
    for(let d of [-1,1]){
      rect(cx+d*7,y-9,1,H-y+9,teal)
      rect(cx+d*5,y-13,1,H-y+13,pink)
    }
    if(sign){
      rect(cx-4,y-12,8,28,'#641659')
      const letters=['101101101101010','111010010010111','111100100100111','111100110100111']
      for(let k=0;k<letters.length;k++)
        for(let i=0;i<15;i++)if(letters[k][i]==='1'){
          const x=cx-1+i%3,v=y-10+floor(i/3)+k*6
          dot(x+1,v,pink);dot(x,v,'#fff6d7')
        }
    }else for(let d of [-2,0,2])rect(cx+d,y-10,1,H-y+10,teal)
  }
  if(!mobile){
    deco(W*.081,H*.89,round(.063*W),false)
    deco(W*.939,H*.822,round(.096*W),true)
    deco(W*.777,H*.932,round(.056*W),false)
  }else{
    deco(W*.153,viewer.b+23,26,true)
    deco(W*.861,viewer.b+25,24,false)
  }
  // Each palm has a tapered, curved trunk and compound leaves with drooping tips.
  function palm(cx,cy,r,bend,color=ink,edge){
    const size=max(1,r*.064),lean=bend/(H-cy)
    for(let i=0;i<=H-cy;i++){
      const t=i/(H-cy)
      const x=cx+i*lean*(.25+.75*t)
      const w=max(1,round(size*(.92+t*.83)+((i%7===0&&size>2)?.85:0)))
      rect(x-w/2,cy+i,w,1,color)
      if(edge&&i%8!==0)dot(x+(cx<W/2?w*.5:-w*.5),cy+i,edge)
    }
    const twist=(random()-.5)*.24
    for(let d of [-1,1]){
      for(const [reach,peak,drop] of [[.3,-.57,-.62],[.76,-.83,-.34],[1,-.48,.11],[.84,-.18,.47],[.56,.06,.71],[.29,.26,.57]]){
        const dx=d*r*reach*(.82+.29*random()),dy=r*(drop+twist*d+random()*.19-.08),apex=r*(peak+.19*random()-.09)
        const thick=r*(.121+random()*.057)
        const count=ceil(r*1.22)
        let lx=cx,ly=cy
        for(let i=1;i<=count;i++){
          const t=i/count,u=1-t
          const x=cx+dx*(1-u**1.41),y=cy+2*u*t*apex+t*t*dy
          line(lx,ly,x,y,color,r>35?2:1)
          const len=thick*(.6+.55*random())*sin(PI*t)**.58
          if(i%3!==0&&len>1){
            const tipX=x+d*len*(.8-t*1.4)
            line(x,y,tipX,y+len*1.52,color)
            line(x,y,tipX+d,y+len*.86,color)
            if(i%5!==1)line(x,y,x-d*len*.28,y-len*.22,color)
          }
          lx=x;ly=y
        }
      }
    }
    rect(cx-size*1.5,cy-size,size*3,size*2.8,color)
  }
  seed=16471
  for(let x=0;x<W;x+=4+dice(13)){
    const h=dice(12)+3
    rect(x,H-h,dice(22)+6,h,ink)
    if(random()<.52)rect(x+1,H-h-2,5,2,ink)
  }
  if(!mobile){
    for(const [x,y,r] of [[.028,.768,23],[.115,.836,18],[.182,.88,15],[.21,.845,20],[.286,.923,11],[.313,.879,15],[.35,.833,20],[.447,.902,11],[.534,.845,13],[.566,.852,24],[.684,.878,16],[.822,.848,19],[.866,.825,13],[.894,.76,22],[.983,.731,39]]){
      palm(x*W,y*H,min(S*r,W*r/560),W*(random()-.5)*.038)
    }
    const left=round(intro.x*.26)
    palm(left,H*.54,min(H*.158,intro.x*.515),-intro.x*.245,ink,'#bd5588')
    palm(W*.013,H*.71,min(H*.091,intro.x*.5),W*.015)
    const gap=W-viewer.r
    palm(W-gap*.29,H*.315,min(H*.21,gap*.84),gap*.28,ink,night?'#7244ab':'#6d387a')
    palm(W-gap*.63,H*.558,min(H*.095,gap*.48),gap*.31)
    // A closer canopy reaches in from the upper-right corner.
    palm(W+7,-5,min(H*.34,(W-viewer.r)*1.72),30,ink)
  }else{
    palm(W+6,H*.016,min(W*.275,52),28)
    palm(-3,viewer.y+17,.14*W,-16)
    palm(W+3,viewer.y+12,.132*W,21)
    palm(3,viewer.b-15,19,1)
    palm(W-5,viewer.b-24,23,8)
    for(const [x,r] of [[.28,8],[.355,11],[.71,12],[.776,9]])palm(x*W,H-r*1.44,r,random()*7-3)
  }
}

;(()=>{
  const canvas=document.querySelector('#landscape')
  function redraw(){
    if(document.documentElement.dataset.style==='vice' && canvas.clientHeight){
      drawVice(canvas,canvas.getContext('2d'))
    }
  }
  new ResizeObserver(redraw).observe(canvas)
  document.addEventListener('themechange',redraw)
  document.fonts.ready.then(redraw)
})()
