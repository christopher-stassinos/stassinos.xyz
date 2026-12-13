// The forms use swept curves and analytic solids. Rasterize their visible surfaces into a depth
// buffer, then light each cell and stamp a single glyph from the type atlas.
(() => {
  const canvas = document.querySelector('#object'), ctx = canvas.getContext('2d')
  const motion = document.querySelector('#motion'), change = document.querySelector('#change')
  const {sin,cos,sqrt,max,min,round,PI,abs} = Math
  const tau = PI * 2
  const shapes = [
    {name:'Trefoil knot', count:540, point(u) {
      return [sin(u)+2*sin(2*u),cos(u)-2*cos(2*u),1.18*sin(3*u),.73]
    }},
    {name:'Three rings',count:600,point(u,i) {
      const n=Math.floor(i/200),v=u*3,r=2.14
      let x=cos(v)*r,y=sin(v)*r
      return [[x+.54,y,0,.49],[0,x+.54,y,.49],[y,0,x+.54,.49]][n]
    }},
    {name:'Orbital weave',count:1024,point(u) {
      const r = 2.3+.88*cos(11*u)
      return [r*cos(2*u),r*sin(2*u),.98*sin(11*u),.465]
    }},
    {name:'Smiley',kind:'smile'},
    {name:'RAM sticks',kind:'ram'},
    {name:'French pit bull',kind:'dog'}
  ]
  const viceMode=()=>document.documentElement.dataset.style==='vice'
  const lastModel={classic:0,vice:3}
  // Lens materials occupy the extra columns of the ASCII glyph atlas.
  const lenses=['#26153e','#422066','#653490','#ad3b9e','#f45299','#ff9eb2','#ffdd9a','#56eafa','#c6ffff']
  function glasses(x,y,z,shade){
    const a=abs(x),v=y+.494+(a-.5)*.042
    if(v<0||v>.513)return shade
    if(v<.104)return 1
    const inset=v>.435?.105:v>.37?.048:0
    const left=.058+.14*v+inset,right=.883-.21*v-inset
    if(a<left||a>right||z<.25)return shade
    if(v<.139||v>.449||a<left+.052||a>right-.048)return 1
    // Two slashes of cyan light in each mirrored lens.
    const ray=(x<0?x+.83:x-.08)+v*.78
    if((ray>.46&&ray<.516)||(ray>.557&&ray<.59))return v<.22?72:71
    if(v>.397)return 65
    return 64+Math.floor((v-.138)*22)
  }
  let W,H,cw,ch,cols,rows,ratio,depth,lum,atlas,points,model=viceMode()?3:0,tilt=0,turn=0,phase=0,drag=null
  let playing=!matchMedia('(prefers-reduced-motion:reduce)').matches,visible=false,last=0,frameID
  function mesh(){
    let shape=shapes[model]
    points=shape.kind?solidParts(shape.kind):Array.from({length:shape.count},(_,i)=>shape.point(tau*i/shape.count,i))
  }
  // Fixed-size solids share the curves' depth buffer. Each component is
  // intersected in local space so its surface stays smooth at any angle.
  function rotation(a,b,c){
    const A=cos(a),B=sin(a),C=cos(b),D=sin(b),E=cos(c),F=sin(c)
    return [E*C-F*B*D,-F*A,E*D+F*B*C,
            F*C+E*B*D,E*A,F*D-E*B*C,
            -A*D,B,A*C]
  }
  function multiply(m,n){
    return m.map((_,i)=>{
      const j=i-i%3,k=i%3
      return m[j]*n[k]+m[j+1]*n[k+3]+m[j+2]*n[k+6]
    })
  }
  function solidParts(kind){
    const parts=[]
    function add(type,x,y,z,w,h,d,base,shade,roll=0,pitch=0,yaw=0,detail=''){
      parts.push({type,x,y,z,w,h,d,base,shade,axes:rotation(pitch,yaw,roll),detail})
    }
    const oval=(...args)=>add('oval',...args)
    const block=(...args)=>add('block',...args)
    if(kind==='smile'){
      oval(0,0,0,1,1,1,.115,.58,0,0,0,'face')
    }
    if(kind==='ram'){
      for(const sign of [-1,1]){
        const y=sign*.35,z=sign*.085
        // Fiberglass substrate, edge connector with key notch and metal pads.
        block(0,y,z,1.03,.215,.024,.36,.48)
        for(const side of [-1,1]){
          block(side*1.012,y-.059,z,.025,.028,.026,.9,.08)
          block(side*1.012,y+.105,z,.025,.024,.026,.9,.08)
        }
        for(let x=-.946;x<=.95;x+=.043){
          if(abs(x-.06)<.027)continue
          block(x,y+.254,z,.015,.052,.021,.36,.49)
        }
        for(const face of [-1,1]){
          for(let n=0;n<8;n++){
            const x=(n-3.5)*.233
            block(x,y-.02,z+face*.042,.091,.125,.024,.805,.3)
            block(x,y-.144,z+face*.065,.09,.008,.003,.24,.28)
            block(x-.05,y+.069,z+face*.068,.012,.012,.002,.39,.28)
            for(const k of [-1,0,1]){
              block(x+k*.053,y+.152,z+face*.027,.009,.043,.004,.19,.26)
            }
          }
          for(const x of [-.863,-.58,-.53,-.26,.18,.24,.29,.72,.78])
            block(x,y-.181,z+face*.029,.017,.012,.012,.13,.44)
          block(.01,y+.132,z+face*.048,.054,.041,.018,.78,.21)
        }
      }
    }
    if(kind==='dog'){
      // Broad skull, short muzzle, upright bat ears and a white blaze.
      oval(0,.18,-.06,.795,.69,.67,.26,.53,0,0,0,'coat')
      oval(0,.655,.306,.5,.26,.41,.27,.53)
      for(const s of [-1,1]){
        oval(s*.583,-.475,-.133,.249,.525,.16,.26,.51,s*.356)
        oval(s*.599,-.494,-.057,.181,.415,.113,.63,.36,s*.356)
        oval(s*.61,-.542,.018,.116,.31,.05,.405,.36,s*.356)
        oval(s*.61,-.296,.077,.105,.207,.07,.24,.5,-s*.47)
        // Temples and pronounced jawline
        oval(s*.47,.338,.13,.34,.391,.412,.3,.52,-s*.14)
        oval(s*.396,.194,.416,.257,.202,.152,.56,.37,s*.17)
        oval(s*.341,.037,.467,.284,.123,.122,.235,.51,s*.22)
        oval(s*.367,.207,.547,.152,.142,.11,.145,.62)
        oval(s*.354,.204,.603,.119,.122,.09,.84,.15)
        oval(s*.347-.037,.16,.686,.034,.034,.019,.02,.05)
        // Fold below each eye
        oval(s*.442,.386,.476,.202,.054,.096,.215,.5,-s*.28)
      }
      oval(0,.615,.616,.399,.185,.15,.849,.13)
      oval(0,.75,.728,.144,.154,.078,.39,.41)
      oval(0,.713,.803,.009,.083,.007,.666,.14)
      for(const s of [-1,1]){
        oval(s*.207,.522,.652,.267,.227,.23,.112,.48,s*.26)
        for(const [x,y] of [[.193,.524],[.277,.557],[.205,.598]]){
          const z=.652+.23*sqrt(1-((x-.207)/.267)**2-((y-.522)/.227)**2)
          oval(s*x,y,z,.017,.015,.015,.74,.16)
        }
      }
      oval(0,.292,.626,.235,.125,.146,.18,.49)
      oval(0,.381,.819,.206,.12,.116,.735,.26)
      oval(0,.414,.84,.151,.11,.1,.771,.21)
      for(const s of [-1,1])oval(s*.112,.387,.906,.056,.038,.032,.966,.02,-s*.47)
      oval(0,.333,.931,.065,.012,.012,.255,.15)
    }
    return parts
  }

  function solids(kind){
    const shades=kind==='smile'&&viceMode()
    const view=kind==='ram'
      ? rotation(tilt-.32+.16*sin(phase*.82),turn+.42+.47*sin(phase),-.47+.07*sin(phase*.51))
      : rotation(tilt+.06*sin(phase*1.3),turn-.08+.33*sin(phase),.064*sin(phase*.75))
    let left=10,right=-10,top=10,bottom=-10
    for(const p of points){
      const m=p.mat=multiply(view,p.axes)
      p.cx=view[0]*p.x+view[1]*p.y+view[2]*p.z
      p.cy=view[3]*p.x+view[4]*p.y+view[5]*p.z
      p.cz=view[6]*p.x+view[7]*p.y+view[8]*p.z
      function extent(j){
        const x=m[j]*p.w,y=m[j+1]*p.h,z=m[j+2]*p.d
        return p.type==='oval'?sqrt(x*x+y*y+z*z):abs(x)+abs(y)+abs(z)
      }
      const w=p.rx=extent(0),h=p.ry=extent(3)
      left=min(left,p.cx-w);right=max(right,p.cx+w);top=min(top,p.cy-h);bottom=max(bottom,p.cy+h)
    }
    const scale=min(cols/(right-left),rows*ratio/(bottom-top))*(kind==='ram'?.98:.91)*(viceMode()?.86:1)
    const centerX=(cols-1)*.5-(left+right)*.5*scale
    const centerY=(rows-1)*.5-(top+bottom)*.5*scale/ratio
    depth.fill(-10000);lum.fill(0)
    for(const p of points){
      const m=p.mat,X=centerX+p.cx*scale,Y=centerY+p.cy*scale/ratio
      const dx=m[6]/p.w,dy=m[7]/p.h,dz=m[8]/p.d,l=dx*dx+dy*dy+dz*dz
      for(let j=max(0,Math.ceil(Y-p.ry*scale/ratio));j<=min(rows-1,Y+p.ry*scale/ratio);j++){
        const v=(j-Y)*ratio/scale
        for(let i=max(0,Math.ceil(X-p.rx*scale));i<=min(cols-1,X+p.rx*scale);i++){
          const u=(i-X)/scale,idx=j*cols+i
          const px=(u*m[0]+v*m[3])/p.w,py=(u*m[1]+v*m[4])/p.h,pz=(u*m[2]+v*m[5])/p.d
          let t,x,y,z
          if(p.type==='oval'){
            const b=px*dx+py*dy+pz*dz,disc=b*b-l*(px*px+py*py+pz*pz-1)
            if(disc<0)continue
            t=(sqrt(disc)-b)/l
            x=px+t*dx;y=py+t*dy;z=pz+t*dz
          }else{
            const a=(1-px)/(dx||1e-12),b=(-1-px)/(dx||1e-12)
            const c=(1-py)/(dy||1e-12),d=(-1-py)/(dy||1e-12)
            const e=(1-pz)/(dz||1e-12),f=(-1-pz)/(dz||1e-12)
            t=min(max(a,b),max(c,d),max(e,f))
            if(t<max(min(a,b),min(c,d),min(e,f)))continue
            x=t===a?1:t===b?-1:0;y=t===c?1:t===d?-1:0;z=t===e?1:t===f?-1:0
          }
          const near=(p.cz+t)*scale
          if(near<=depth[idx])continue
          depth[idx]=near
          const kx=x/p.w,ky=y/p.h,kz=z/p.d,inv=1/sqrt(kx*kx+ky*ky+kz*kz)
          const nx=(kx*m[0]+ky*m[1]+kz*m[2])*inv
          const ny=(kx*m[3]+ky*m[4]+kz*m[5])*inv
          const nz=(kx*m[6]+ky*m[7]+kz*m[8])*inv
          let shade=p.base+p.shade*(.82-.77*(-nx*.47-ny*.65+nz*.595))
          if(p.type==='oval')shade+=.17*Math.pow(1-nz,4)-.13*Math.pow(max(0,-nx*.25-ny*.36+nz*.898),20)
          if(p.detail==='coat' && abs(x)<.147+.12*y+.04*sin(7*y) && z>0)shade-=.23
          if(p.detail==='face'&&z>0){
            const pupil=((abs(x)-.297)/.093)**2+((y+.245)/.223)**2
            const smile=abs(Math.hypot(x,y+.102)-.673)
            if((!shades&&pupil<1)||(smile<.053 && y>.128)||Math.hypot(abs(x)-.632,y-.13)<.064)shade=.99
            if(shades)shade=glasses(x,y,z,shade)
          }
          lum[idx]=shade
        }
      }
    }
  }

  function glyphs(){
    atlas=document.createElement('canvas')
    atlas.width=cw*(64+lenses.length);atlas.height=ch*4
    const g=atlas.getContext('2d'), styles=getComputedStyle(document.documentElement)
    const mirrored=viceMode()&&shapes[model].kind==='smile'
    const ink=mirrored?'#171326':styles.getPropertyValue('--ink')
    const symbols=['..::--+=oxznO#%8@W','..:-~=+*ruxwO#Z%MN','..:/=++iXZYXH$%&BW','..:-~=+xozxON#%8@W']
    g.textAlign='center';g.textBaseline='middle'
    for(let k=0;k<4;k++)for(let n=0;n<64;n++){
      const v=n/63
      g.save()
      g.translate(n*cw,k*ch);g.beginPath();g.rect(0,0,cw,ch);g.clip()
      if(mirrored){
        g.fillStyle=v<.15?'#fff7af':v<.34?'#ffdc50':v<.51?'#ffab36':v<.64?'#ff7436':'#fc3984'
        g.fillRect(0,0,cw,ch)
      }
      g.fillStyle=ink;g.globalAlpha=max(0,(v-.6)*2.32);g.fillRect(0,0,cw,ch)
      g.globalAlpha=mirrored?min(1,.34+v*1.28):min(1,.59+v*1.8)
      g.fillStyle=ink
      g.font=(v<.44?'500 ':'760 ')+Math.ceil(cw*1.72)+'px Mono,monospace'
      const letter=symbols[k][min(symbols[k].length-1,round(v*20))]
      g.fillText(letter,cw/2,ch*.515)
      g.restore()
    }
    if(mirrored)lenses.forEach((color,i)=>{
      g.fillStyle=color
      g.fillRect((64+i)*cw,0,cw,atlas.height)
      g.fillStyle='#17112d33'
      for(let k=0;k<4;k++)g.fillRect((64+i)*cw,(k+1)*ch-1,cw,1)
    })
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h) return
    const pitch=shapes[model].kind?max(2.1,min(4,min(w,h)/160)):max(3.3,min(5.25,min(w,h)/115))
    const dpr=max(2,min(devicePixelRatio,3))
    cw=round(pitch*dpr);ch=round(cw*1.4)
    cols=round(w*dpr/cw);rows=round(h*dpr/ch)
    ratio=ch/cw;W=canvas.width=cols*cw;H=canvas.height=rows*ch
    depth=new Float32Array(rows*cols);lum=new Float32Array(rows*cols)
    glyphs();render()
  }
  function curves(){
    const a=tilt+(model===1?-.68:.07)+.23*sin(phase*.71)
    const b=turn+(model===1?.74:-.19)+.38*sin(phase*.88)
    const c=(model===1?.05:-.24)+phase*(model===1?.04:.32)
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),cc=cos(c),sc=sin(c)
    let x0=10,x1=-10,y0=10,y1=-10
    for(const p of points){
      let x=p[0]*cb+p[2]*sb,z=p[2]*cb-p[0]*sb,y=p[1]*ca-z*sa
      p[4]=x*cc-y*sc;p[5]=x*sc+y*cc;p[6]=p[1]*sa+z*ca
      x0=min(x0,p[4]-p[3]);x1=max(x1,p[4]+p[3])
      y0=min(y0,p[5]-p[3]);y1=max(y1,p[5]+p[3])
    }
    const scale=(viceMode()?.82:.95)*min(cols/(x1-x0),rows*ratio/(y1-y0))
    depth.fill(-10000);lum.fill(0)
    for(const p of points){
      const x=(p[4]-(x0+x1)*.5)*scale+cols*.5-.5
      const y=(p[5]-(y0+y1)*.5)*scale/ratio+rows*.5-.5
      const z=p[6]*scale,r=p[3]*scale
      for(let j=Math.ceil(y-r/ratio);j<=y+r/ratio;j++){
        const dy=(j-y)*ratio,rx=sqrt(r*r-dy*dy)
        for(let i=Math.ceil(x-rx);i<=x+rx;i++){
          const dx=i-x,dz=sqrt(max(0,rx*rx-dx*dx)),idx=j*cols+i
          if(z+dz<=depth[idx])continue
          depth[idx]=z+dz
          let light=(-.46*dx-.76*dy+.46*dz)/r
          lum[idx]=.88-.61*max(0,light)-.14*Math.pow(max(0,(-.36*dx-.53*dy+.76*dz)/r),12)
                   +.06*sin(light*6)-.26*Math.pow(1-dz/r,3)-.038*p[6]
        }
      }
    }
  }
  function render(){
    if(!depth)return
    const kind=shapes[model].kind,outline=viceMode()&&kind==='smile'
    if(kind)solids(kind)
    else curves()
    ctx.clearRect(0,0,W,H)
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const idx=j*cols+i,z=depth[idx]
      if(z<-1000)continue
      const occ=kind?0:max(0,(depth[idx-cols*3]||-100)-z-4,(depth[idx-4]||-100)-z-5,(depth[idx+cols*2]||-100)-z-4)
      let darkness=lum[idx]+min(.27,occ*.027)
      if(outline&&(depth[idx-cols]<-1000||depth[idx+cols]<-1000||depth[idx-1]<-1000||depth[idx+1]<-1000))darkness=1
      const band=darkness>=64?darkness:round(min(1,max(.092,darkness))*63)
      ctx.drawImage(atlas,band*cw,((idx*1973^j*1427^i*6731)>>4&3)*ch,cw,ch,i*cw,j*ch,cw,ch)
    }
  }
  function loop(t){
    if(t-last>=40){phase+=min(t-last,65)*.00041;last=t;render()}
    frameID=requestAnimationFrame(loop)
  }
  function update(){
    cancelAnimationFrame(frameID)
    if(playing && visible && !drag && !document.hidden)frameID=requestAnimationFrame(loop)
    motion.querySelector('use').setAttribute('href',playing?'#pause':'#play')
    motion.title=playing?'Pause rotation':'Play rotation'
    motion.setAttribute('aria-label',motion.title)
  }
  motion.onclick=()=>{playing=!playing;update()}
  function selectModel(index){
    model=index
    lastModel[document.documentElement.dataset.style]=model
    phase=tilt=turn=0;mesh();resize()
    const name=viceMode()&&shapes[model].kind==='smile'?'Smiley with sunglasses':shapes[model].name
    document.querySelector('#shape-name').textContent=name
    canvas.setAttribute('aria-label','ASCII '+name+'. Drag or use the arrow keys to rotate.')
  }
  canvas.onpointerdown=e=>{
    if(drag||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};update()
  }
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    tilt-=(e.clientY-drag.y)*.009;turn+=(e.clientX-drag.x)*.009
    drag.x=e.clientX;drag.y=e.clientY;render()
  }
  canvas.onlostpointercapture=()=>{drag=null;update()}
  canvas.onkeydown=e=>{
    if(!['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key))return
    e.preventDefault()
    turn+=e.key==='ArrowRight'?.14:e.key==='ArrowLeft'?-.14:0
    tilt+=e.key==='ArrowUp'?.14:e.key==='ArrowDown'?-.14:0
    render()
  }
  document.addEventListener('visibilitychange',update)
  document.addEventListener('themechange',()=>{glyphs();render()})
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(canvas)
  change.onclick=()=>selectModel((model+1)%shapes.length)
  document.addEventListener("stylechange",()=>selectModel(lastModel[document.documentElement.dataset.style]))
  selectModel(model);update()
  new ResizeObserver(resize).observe(canvas)
  document.fonts.ready.then(resize)
})()
