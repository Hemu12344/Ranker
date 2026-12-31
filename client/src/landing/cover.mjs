// The preview and PNG share one drawing. The export contains no executable markup.
const palettes={
  Ocean:['#ebf4fa','#0d3657','#86bae5','#fff'],Forest:['#edf2df','#164336','#aac8a3','#fffce9'],
  Plum:['#ffebdf','#72243d','#eda786','#fff8ed'],
}
export function drawCover(canvas,{name,line,tag,theme,layout,icon,button}){
  const c=canvas.getContext('2d')
  const [paper,ink,tint,light]=palettes[theme]
  function box(x,y,w,h,r,colour){
    c.fillStyle=colour;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  function circle(x,y,r,colour){
    c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function text(value,x,y,max,size,weight=650,colour=ink){
    c.fillStyle=colour;c.font=weight+' '+size+'px "DM Sans Variable",sans-serif'
    c.fillText(value,x,y,max)
  }
  const arch=layout==='Studio'||layout==='Restaurant'
  box(0,0,1200,720,0,paper)
  box(0,0,1200,98,0,light)
  for(let i=0;i<3;i++)box(62+i*15,46-i*6,12,24,5,ink)
  text(name,125,63,650,33)
  text('Growbhaya   /   Draft',834,61,320,25,550)
  box(696,149,444,510,arch?[222,222,24,24]:36,tint)
  circle(917,400,168,light)
  circle(1104,605,29,ink)
  circle(1070,585,15,paper)
  if(icon){
    c.save();c.translate(814,297);c.scale(8.6,8.6)
    c.strokeStyle=ink;c.lineWidth=1.3;c.lineCap='round';c.lineJoin='round'
    for(const stroke of icon.querySelectorAll('path,circle,rect,line,polyline')){
      const num=k=>Number(stroke.getAttribute(k))
      c.beginPath()
      if(stroke.tagName==='path')c.stroke(new Path2D(stroke.getAttribute('d')))
      if(stroke.tagName==='circle')c.arc(num('cx'),num('cy'),num('r'),0,2*Math.PI)
      if(stroke.tagName==='rect')c.roundRect(num('x'),num('y'),num('width'),num('height'),num('rx'))
      if(stroke.tagName==='line'){c.moveTo(num('x1'),num('y1'));c.lineTo(num('x2'),num('y2'))}
      if(stroke.tagName==='polyline')c.stroke(new Path2D('M'+stroke.getAttribute('points')))
      c.stroke()
    }
    c.restore()
  }
  text(tag,62,224,560,30)
  const words=name.split(' ')
  let split=1
  for(let i=2;i<words.length;i++){
    if(Math.abs(words.slice(0,i).join(' ').length-name.length/2)<Math.abs(words.slice(0,split).join(' ').length-name.length/2))split=i
  }
  text(words.slice(0,split).join(' '),58,words.length>1?327:377,588,83,700)
  text(words.slice(split).join(' '),58,423,588,83,700)
  text(line,62,503,576,36,500)
  box(62,563,330,77,38,ink)
  text(button+'  →',100,613,250,30,620,light)
}
