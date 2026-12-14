const gold='#ffe9ab',ink='#080e29',cyan='#68f6ff';
function rect(x,y,w,h,c){
  ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function line(points,c,width=3,closed=false){
  ctx.beginPath();ctx.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
  if(closed)ctx.closePath();
  ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke();
}
function poly(points,c){
  ctx.beginPath();ctx.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
  ctx.closePath();ctx.fillStyle=c;ctx.fill();
}
function circle(x,y,r,c,width=0){
  ctx.beginPath();ctx.arc(x,y,r,0,2*PI);
  if(width){ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke()}
  else{ctx.fillStyle=c;ctx.fill()}
}
function pill(x,y,w,h,fill,stroke,r=12){
  ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);
  else{
    const radius=Math.min(r,w/2,h/2);
    ctx.moveTo(x+radius,y);
    ctx.arcTo(x+w,y,x+w,y+h,radius);
    ctx.arcTo(x+w,y+h,x,y+h,radius);
    ctx.arcTo(x,y+h,x,y,radius);
    ctx.arcTo(x,y,x+w,y,radius);
    ctx.closePath();
  }
  ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}
}
function light(x,y,r,c,alpha=1){
  ctx.save();ctx.globalAlpha*=alpha;ctx.globalCompositeOperation='lighter';
  const g=ctx.createRadialGradient(x,y,1,x,y,r);
  g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
}
function words(value,x,y,size=24,c='white',align='center'){
  ctx.save();ctx.font='bold '+size+'px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.strokeStyle='#080e2a';ctx.lineWidth=Math.max(4,size*.16);
  ctx.strokeText(value,x,y);ctx.fillStyle=c;ctx.fillText(value,x,y);ctx.restore();
}
function star(x,y,r,c){
  poly([x,y-r,x+r*.22,y-r*.23,x+r*.76,y,x+r*.21,y+r*.17,x,y+r,x-r*.2,y+r*.19,x-r*.76,y,x-r*.21,y-r*.22],c);
}
function sprite(sheet,id,x,y,height,face=1,anchor=.5){
  const f=frames[sheet][id],w=height*f[2]/f[3];
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(face,1);
  ctx.drawImage(art[sheet],...f,-Math.round(w*anchor),-height,Math.round(w),height);
  ctx.restore();
}
