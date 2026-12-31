/* global blue, box, canvas, clip, ctx, dot, ease, enter, green, ink, panel, pointer, sparkle, sub, type, white */
// Offline scene compositor. The clock comes from render.py, so the exported
// clips are identical at any playback speed and require no animation library.
const scenes = {}
function line(points,color,width=4) {
  ctx.beginPath()
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
  ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round'
  ctx.strokeStyle=color;ctx.stroke()
}
function oval(x,y,w,h,color) {
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2)
  ctx.fillStyle=color;ctx.fill()
}
function crop(x,y,w,h,r,draw) {
  ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.clip()
  draw();ctx.restore()
}
window.scene = function scene(id,t,poster=false) {
  const [color,accent,draw]=scenes[id]
  const bg=ctx.createLinearGradient(0,600,960,0)
  bg.addColorStop(0,color);bg.addColorStop(.76,accent);bg.addColorStop(1,color)
  ctx.fillStyle=bg;ctx.fillRect(0,0,960,720)
  for(let n=0;n<9;n++){
    ctx.beginPath();ctx.arc(820,88,150+n*82,0,2*Math.PI)
    ctx.lineWidth=2;ctx.strokeStyle='#ffffff26';ctx.stroke()
  }
  ctx.save()
  ctx.translate(0,16*(1-ease(t/.5)))
  draw(t)
  ctx.restore()
  return poster?canvas.toDataURL('image/webp',.94):canvas.toDataURL()
}
function check(x,y,color=green) {
  dot(x,y,22,color);line([[x-10,y],[x-3,y+7],[x+11,y-8]],white,5)
}
function status(t,delay,heading,detail,color=green) {
  enter(t,delay,()=>{
    panel(103,535,754,121,28,ink)
    check(162,595,color)
    type(heading,212,588,32,700,white)
    type(detail,212,626,26,530,'#cedfff')
  })
}
function browserCard(brand,accent) {
  panel(64,60,832,542,34)
  for(let i=0;i<3;i++)dot(112+i*22,113,7,i===0?accent:'#d6dfef')
  type(brand,480,125,30,750,ink,'center')
  box(93,157,774,2,1,'#e3e9f3')
}
function cake(x,y,s) {
  ctx.save();ctx.translate(x,y);ctx.scale(s,s)
  oval(0,99,159,28,'#b67b7b33')
  oval(0,88,164,28,'#b87468');oval(0,82,165,28,'#fffaf1')
  for(let i=0;i<5;i++){
    const c=['#a84537','#ffc4b0','#ae4c3a','#ffe3cb','#cf6857'][i],cy=61-i*23
    box(-131,cy-25,262,26,0,c);oval(0,cy,131,26,c)
  }
  box(-132,-67,264,33,0,'#ecaaac')
  oval(0,-34,132,27,'#ecaaac');oval(0,-66,132,30,'#ffe7d6')
  for(let i=-4;i<=4;i++){
    const h=20+12*Math.cos(i*2),cy=-58+16*Math.sqrt(1-(i/5)**2)
    box(29*i-10,cy,20,h,10,'#ffe7d6')
  }
  for(const [ix,iy] of [[-71,-75],[0,-89],[65,-78],[1,-62]]){
    dot(ix,iy,21,'#ca344e');dot(ix-6,iy-6,6,'#ff9a95')
    line([[ix,iy-20],[ix+8,iy-31]],green,5)
    oval(ix+15,iy-29,13,6,'#438253')
  }
  ctx.restore()
}
scenes['local-shop']=['#632353','#fe9a79',t=>{
  const plum='#892f4c'
  browserCard('Asha Bakery',plum)
  box(99,187,344,325,25,'#ffebe0')
  dot(270,347,136,'#ffd2bb')
  cake(270,356+5*Math.sin(t*2),.94)
  sparkle(144,253,23,white);sparkle(387,426,15,white)
  enter(t,.2,()=>{type('Cherry cake',485,259,49,770,plum);type('500 g   /   Eggless',487,308,29,540,sub)})
  enter(t,.75,()=>{
    type('Rs 650',485,375,43,770)
    box(485,411,343,78,22,t<3.55?plum:green)
    type(t<3.55?'Add to cart':'In cart   (1)',656,462,32,680,white,'center')
  })
  if(t<4.2)enter(t,2.1,()=>{
    const f=ease((t-2.3)/1.23)
    pointer(825-91*f,575-121*f)
  })
  status(t,3.78,'Pickup at the bakery','1 cake   /   Total Rs 650   /   Sample cart')
}]
scenes['local-book']=['#253884','#a38af7',t=>{
  browserCard('Noor Salon',blue)
  type('Choose a time',107,233,40,730)
  type('Haircut   /   45 min',847,230,28,560,sub,'right')
  const selected=t>=2.4,confirmed=t>=4.55
  ;['Mon','Tue','Wed','Thu','Fri'].forEach((day,i)=>enter(t,.07+i*.13,()=>{
    const x=104+153*i,on=selected&&i===2
    box(x,264,136,123,19,on?blue:'#edf1ff')
    type(day,x+68,309,26,650,on?white:sub,'center')
    type(String(i+8),x+68,362,42,740,on?white:ink,'center')
  }))
  ;['10 AM','11 AM','2 PM'].forEach((hour,i)=>enter(t,2.45+i*.15,()=>{
    const x=105+255*i,on=confirmed&&i===1
    box(x,414,233,77,19,on?'#c3f6dd':'#f1f5fb')
    type(hour,x+117,464,32,700,on?green:ink,'center')
  }))
  if(t<5)enter(t,1.15,()=>{
    const f=ease((t-1.25)/1.16),g=ease((t-3.44)/1.11)
    pointer(763-249*f+16*g,520-172*f+113*g)
  })
  status(t,4.7,'Wednesday at 11 AM','The salon checks availability first')
}]
function city(x,y,w,h) {
  crop(x,y,w,h,20,()=>{
    box(x,y,w,h,0,'#e6edf4')
    box(x-10,y+82,255,111,24,'#bae8ce')
    box(x+535,y+210,280,160,22,'#bce6cf')
    line([[x+390,y-60],[x+455,y+126],[x+405,y+283],[x+485,y+h+60]],'#a4d6ff',41)
    for(let k=0;k<8;k++)line([[x+k*117,y-35],[x+k*117-120,y+h+24]],white,11)
    for(let k=0;k<5;k++)line([[x-50,y+k*89],[x+w,y+k*89+56]],white,12)
    line([[x,y+285],[x+310,y+250],[x+w,y-48]],white,25)
  })
}
function travel(t,points) {
  const pos=clip(t)*(points.length-1),i=Math.min(points.length-2,Math.floor(pos))
  return points[i].map((v,k)=>v+(pos-i)*(points[i+1][k]-v))
}
scenes['local-route']=['#093a61','#22afa8',t=>{
  browserCard('Order #1042',green)
  city(93,186,774,344)
  const path=[[188,438],[325,396],[330,301],[555,307],[642,244],[748,254]]
  line(path,white,20);line(path,blue,10)
  for(const [x,y] of [path[0],path.at(-1)]){dot(x,y,19,white);dot(x,y,12,blue)}
  type('Shop',152,492,28,740);type('Home',704,320,28,740)
  const [x,y]=travel((t-.45)/6.25,path)
  dot(x,y,44+4*Math.sin(t*4),'#2057e82b');dot(x,y,33,ink)
  box(x-22,y-12,26,19,3,white);box(x+6,y-6,14,13,2,'#67dfce')
  for(let dx of [-13,13])dot(x+dx,y+10,5,white)
  enter(t,.3,()=>{
    panel(111,536,738,113,28,ink)
    type(t<6.7?'Out for delivery':'At the door',155,606,36,730,white)
    type(t<6.7?'ETA   4:30 PM':'4:30 PM',797,605,32,660,'#80f2ce','right')
  })
}]
function writeText(t,value,x,y,color,width=34) {
  const part=value.slice(0,Math.floor(clip(t)*value.length))
  type(part,x,y,width,700,color)
  if(t<1)box(x+ctx.measureText(part).width+5,y-width*.8,4,width,2,color)
}
scenes['web-title']=['#1542a7','#50b9da',t=>{
  panel(65,71,830,500,33)
  box(104,112,752,90,45,'#edf3fd')
  ctx.beginPath();ctx.arc(152,152,14,0,Math.PI*2);ctx.strokeStyle=sub;ctx.lineWidth=5;ctx.stroke()
  line([[163,164],[177,179]],sub,5)
  writeText((t-.1)/1.6,'eggless cakes in Agra',197,169,ink)
  enter(t,1.3,()=>{
    dot(148,282,35,'#853451');type('A',148,295,36,700,white,'center')
    type('Asha Bakery',203,278,31,730)
    type('asha.example / cakes',203,312,25,550,sub)
  })
  enter(t,1.81,()=>{
    if(t<3.32){
      type('Welcome | Home',114,385,43,710,sub)
      box(111,368,345*ease((t-2.52)/.42),5,2,'#e56d5a')
    }else writeText((t-3.32)/1.28,'Eggless cakes in Agra | Asha',114,385,blue,43)
  })
  enter(t,4.42,()=>{
    type('Browse flavours and sizes. Order online',115,444,32,530)
    type('and pick up your cake at the bakery.',115,486,32,530)
  })
  status(t,5.02,'New search preview','Owner checks the title before publishing')
}]
scenes['web-sources']=['#173670','#01aba4',t=>{
  panel(66,63,828,503,32)
  sparkle(136,133,35,green)
  type('Which sources does AI cite?',200,145,40,760)
  box(105,194,752,116,18,'#eef8f5')
  enter(t,.12,()=>writeText((t-.23)/1.8,'Asha Bakery offers shop pickup.',136,265,ink,33))
  enter(t,1.79,()=>{
    dot(724,249,22,green);type('1',724,258,25,700,white,'center')
    dot(778,249,22,blue);type('2',778,258,25,700,white,'center')
  })
  for(let i=0;i<2;i++){
    const color=i?blue:green,x=i?492:104,delay=2.1+i*.7
    enter(t,delay,()=>{
      const f=ease((t-delay)/.6)
      const right=i?778:724
      line([[right,285],[right,316+i*13],[right+(x+77-right)*f,316+i*13],[right+(x+77-right)*f,366]],color,4)
    })
    enter(t,delay+.35,()=>{
      box(x,354,360,138,19,i?'#eaf2ff':'#d9f6eb')
      type(i?'02  /  Directory':'01  /  Website',x+26,408,30,700,color)
      type(i?'Hours missing':'Pickup at 4 PM',x+26,458,30,670)
    })
  }
  status(t,4.65,'Verify the opening hours','Compare both sources with the owner')
}]
function graph(t,x,y,w,h,series,color) {
  const points=series.map((v,i)=>[x+i*w/(series.length-1),y+h-v*h])
  for(let i=0;i<4;i++)line([[x,y+i*h/3],[x+w,y+i*h/3]],'#e5ebfa',2)
  const f=clip(t),n=Math.floor(f*(points.length-1))
  if(!f)return
  const last=travel(f,points),visible=[...points.slice(0,n+1),last]
  const grad=ctx.createLinearGradient(x,y,x,y+h)
  grad.addColorStop(0,color+'55');grad.addColorStop(1,color+'00')
  line(visible,color,7)
  ctx.lineTo(last[0],y+h);ctx.lineTo(x,y+h);ctx.closePath();ctx.fillStyle=grad;ctx.fill()
  dot(...last,16,color+'44');dot(...last,10,color);dot(...last,4,white)
}
scenes['web-leads']=['#103c71','#23b99c',t=>{
  panel(70,61,820,531,32)
  type('Website enquiries',114,142,43,750)
  type('7 days',839,139,28,640,sub,'right')
  const series=[.12,.26,.22,.51,.39,.58,.85]
  graph((t-.2)/3.85,124,193,703,192,series,blue)
  enter(t,.5,()=>{
    type('Mon',124,434,26,580,sub);type('Sun',826,434,26,580,sub,'right')
    type(Math.round(24*clip((t-.2)/3.85))+' leads',139,264,44,790,blue)
  })
  const counts=[12,8,4],colors=[blue,'#168a7d','#8e5cce']
  let x=125
  counts.forEach((count,i)=>{
    const width=count/24*704
    box(x,469,(width-6)*ease((t-3.8-i*.23)/.65),26,10,colors[i])
    x+=width
  })
  enter(t,4.8,()=>{
    panel(99,532,762,120,26,ink)
    ;['Search','AI referrals','Direct'].forEach((title,i)=>{
      const x=139+i*253
      dot(x,573,8,colors[i]);type(title,x+23,583,27,620,'#e5efff')
      type(String(counts[i]),x+22,630,36,770,white)
    })
  })
}]
scenes['team-branches']=['#2b177f','#8d62f4',t=>{
  browserCard('Noor Salon   /   Locations','#845be5')
  city(94,183,772,352)
  ;[[206,318,'Vaishali',16],[487,444,'Malviya',21],[700,292,'Raja Park',11]].forEach(([x,y,label,count],i)=>{
    const delay=.2+i*.8
    enter(t,delay,()=>{
      const f=ease((t-delay)/.85)
      dot(x,y,48*f,'#734ac437');dot(x,y,28,'#693cce')
      type(String(Math.round(count*f)),x,y+10,27,750,white,'center')
      panel(x-94,y-95,188,52,21)
      type(label,x,y-60,27,720,ink,'center')
    })
  })
  enter(t,3.05,()=>{
    panel(108,534,744,123,26,ink)
    type('Jaipur   /   3 branches',150,584,30,650,white)
    type('Enquiries this week',150,622,26,550,'#cbddff')
    type(String(Math.round(ease((t-3.05)/1.44)*48)),797,620,65,800,'#c1a8ff','right')
  })
}]
scenes['team-access']=['#221d6f','#3d8ae6',t=>{
  browserCard('Meera Ceramics   /   Access','#6444c0')
  ;[['Aanya','Owner','All locations',blue],['Kabir','Editor','Jaipur only','#7a43bc'],['Isha','Viewer','Jaipur only',green]].forEach(([name,role,scope,color],i)=>{
    enter(t,.13+i*.58,()=>{
      const y=235+104*i
      box(102,y-44,756,90,20,i===1&&t>3?'#eeeaff':'#f3f6fc')
      dot(156,y,30,color);type(name[0],156,y+10,29,720,white,'center')
      type(name,210,y+10,32,740)
      type(role,402,y+10,28,680,color)
      if(i===1&&t<3.1) type('Set scope',596,y+10,28,580,sub)
      else type(scope,596,y+10,28,630)
    })
  })
  if(t<3.8)enter(t,1.7,()=>{
    const f=ease((t-1.7)/1.4)
    pointer(796-94*f,552-191*f)
  })
  status(t,3.85,'Owner reviews access','Kabir can edit the Jaipur location only')
}]
scenes['team-report']=['#492286','#c87dea',t=>{
  panel(63,66,659,515,27)
  type('April report',113,154,48,790)
  type('Meera Ceramics   /   Jaipur',117,202,28,580,sub)
  graph((t-.2)/2.85,123,260,402,174,[.16,.29,.14,.56,.49,.83,.68],'#7447d9')
  enter(t,1.5,()=>{
    panel(552,187,340,280,30,ink)
    const f=ease((t-1.85)/1.86)
    for(const [fraction,color] of [[1,'#36446b'],[.6*f,'#72e7c5']]){
      ctx.beginPath();ctx.arc(721,305,74,-Math.PI/2,2*Math.PI*fraction-Math.PI/2)
      ctx.strokeStyle=color;ctx.lineWidth=16;ctx.stroke()
    }
    type(Math.round(60*f)+'%',721,320,43,750,white,'center')
    type('AI mentions',721,429,30,670,white,'center')
  })
  enter(t,3.4,()=>type('12 mentions in 20 answers',122,497,30,640,sub))
  status(t,4.3,'Ready for review','Team lead checks the recipient first')
}]
