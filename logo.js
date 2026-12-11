(function(){
  const c=document.createElement('canvas');c.width=c.height=180;
  const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,180);
  g.addColorStop(0,'#0b2a4a');g.addColorStop(1,'#1d5fa8');
  x.fillStyle=g;x.fillRect(0,0,180,180);
  x.fillStyle='#f59e0b';x.beginPath();x.arc(135,46,19,0,Math.PI*2);x.fill();
  x.strokeStyle='#f59e0b';x.lineWidth=5;x.lineCap='round';
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    x.beginPath();
    x.moveTo(135+28*Math.cos(a),46+28*Math.sin(a));
    x.lineTo(135+38*Math.cos(a),46+38*Math.sin(a));
    x.stroke();
  }
  const bl=[20,162],br=[160,162],tl=[44,92],tr=[136,92];
  const L=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  x.fillStyle='#0f3a6b';
  x.beginPath();x.moveTo(...bl);x.lineTo(...br);x.lineTo(...tr);x.lineTo(...tl);x.closePath();x.fill();
  x.strokeStyle='#ffffff';x.lineWidth=3;x.lineJoin='round';x.stroke();
  x.lineWidth=2;
  for(let i=1;i<3;i++){
    const t=i/3,l=L(bl,tl,t),r=L(br,tr,t);
    x.beginPath();x.moveTo(...l);x.lineTo(...r);x.stroke();
  }
  for(let i=1;i<4;i++){
    const s=i/4,b=L(bl,br,s),t=L(tl,tr,s);
    x.beginPath();x.moveTo(...b);x.lineTo(...t);x.stroke();
  }
  const u=c.toDataURL('image/png');
  ['apple-touch-icon','icon'].forEach(r=>{
    const l=document.createElement('link');l.rel=r;l.href=u;document.head.appendChild(l);
  });
  [['apple-mobile-web-app-capable','yes'],['apple-mobile-web-app-title','Solar'],['apple-mobile-web-app-status-bar-style','black-translucent']].forEach(m=>{
    const e=document.createElement('meta');e.name=m[0];e.content=m[1];document.head.appendChild(e);
  });
  const h=document.querySelector('#menu h3');
  if(h)h.insertAdjacentHTML('afterbegin','<img src="'+u+'" width="40" height="40" style="border-radius:10px;vertical-align:middle;margin-right:8px">');
})();
