const T1='pk.eyJ1IjoibGVvbml0a3Jhc25pcWk3NzIiLCJhIjoiY214aTlsZHFjMDk0',T2='ejJ4cXI2YjM4eGEyeCJ9.p8INttu-wI2u43oHj6fFig',TOKEN=T1+T2;
const SB_URL='https://skgrqvavvyufkmanpqan.supabase.co',SB_KEY='sb_publishable_tfZxG1UFOF2GRQIj5XI_Og_880hUwwV';
const $=id=>document.getElementById(id),v=id=>+$(id).value||0,set=(id,t)=>$(id).textContent=t;
const eur=n=>Math.round(n).toLocaleString('de-DE')+' €';
const map=L.map('map',{zoomControl:false,attributionControl:false}).setView([42.6629,21.1655],8);
const mb=s=>L.tileLayer('https://api.mapbox.com/styles/v1/mapbox/'+s+'/tiles/512/{z}/{x}/{y}@2x?access_token='+TOKEN,{tileSize:512,zoomOffset:-1,maxZoom:22});
const layers={sat:mb('satellite-streets-v12'),str:mb('streets-v12'),esri:L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:18,maxZoom:22})};
let cur='sat';layers.sat.addTo(map);
function setLayer(k){map.removeLayer(layers[cur]);cur=k;layers[k].addTo(map);hide('menu')}
function show(id){$(id).style.display='flex'}
function hide(id){$(id).style.display='none'}

/* Paneli me swipe */
const sheet=$('sheet'),handle=$('handle');
let state=0,startY=0,y0=0,lastY=0,moved=false;
const H=()=>sheet.offsetHeight,pos=s=>[H()-100,H()*0.45,0][s];
function snap(s){state=s;sheet.style.transition='transform .25s';sheet.style.transform='translateY('+pos(s)+'px)'}
handle.addEventListener('touchstart',e=>{startY=lastY=e.touches[0].clientY;y0=pos(state);moved=false;sheet.style.transition='none'},{passive:true});
handle.addEventListener('touchmove',e=>{lastY=e.touches[0].clientY;if(Math.abs(lastY-startY)>6)moved=true;sheet.style.transform='translateY('+Math.max(0,Math.min(H()-100,y0+lastY-startY))+'px)';e.preventDefault()},{passive:false});
handle.addEventListener('touchend',()=>{
  if(!moved){snap(state===0?1:0);return}
  const y=y0+lastY-startY;let b=0,d=1e9;
  for(let s=0;s<3;s++){const x=Math.abs(pos(s)-y);if(x<d){d=x;b=s}}
  snap(b);
});
window.addEventListener('resize',()=>snap(state));snap(0);

/* Vizatimi */
let drawing=false,pts=[],poly=null,marks=[],areaPlan=0,cells=[],R={};
const pl=L.layerGroup().addTo(map);
function toggleDraw(){drawing=!drawing;$('dbtn').classList.toggle('on',drawing);$('hint').style.display=drawing?'block':'none';snap(drawing?0:1)}
map.on('click',e=>{if(drawing)addPt(e.latlng)});
function addPt(ll){
  pts.push([ll.lat,ll.lng]);
  const m=L.marker(ll,{draggable:true,icon:L.divIcon({className:'pt',iconSize:[18,18]})}).addTo(map);
  m.on('drag',e=>{pts[marks.indexOf(m)]=[e.latlng.lat,e.latlng.lng];draw()});
  marks.push(m);draw();
}
function draw(){
  if(poly)map.removeLayer(poly);
  poly=pts.length>1?L.polygon(pts,{color:'#f59e0b',fillOpacity:.1}).addTo(map):null;
  areaPlan=polyArea(pts);calc();
}
function undo(){if(!pts.length)return;pts.pop();map.removeLayer(marks.pop());draw()}
function clearPoly(){while(pts.length)undo()}
function polyArea(p){
  if(p.length<3)return 0;
  const kx=111320*Math.cos(p[0][0]*Math.PI/180),ky=110540,q=p.map(a=>[a[1]*kx,a[0]*ky]);let s=0;
  for(let i=0;i<q.length;i++){const j=(i+1)%q.length;s+=q[i][0]*q[j][1]-q[j][0]*q[i][1]}
  return Math.abs(s)/2;
}
async function search(){
  const q=$('q').value;if(!q)return;
  try{const d=await(await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent(q))).json();
  if(d[0])map.setView([+d[0].lat,+d[0].lon],19);else alert('Nuk u gjet')}catch(e){alert('Gabim në kërkim')}
}
function locate(){map.locate({setView:true,maxZoom:19})}

/* Vendosja automatike e paneleve */
function gridCells(tl){
  if(pts.length<3)return[];
  const la=pts[0][0],lo=pts[0][1],kx=111320*Math.cos(la*Math.PI/180),ky=110540;
  const q=pts.map(p=>[(p[1]-lo)*kx,(p[0]-la)*ky]);
  let th=0,mx=0;
  q.forEach((a,i)=>{const b=q[(i+1)%q.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d>mx){mx=d;th=Math.atan2(b[1]-a[1],b[0]-a[0])}});
  const c=Math.cos(th),s=Math.sin(th),r=q.map(p=>[p[0]*c+p[1]*s,-p[0]*s+p[1]*c]);
  const inside=(x,y)=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++){if((r[i][1]>y)!=(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])k=!k}return k};
  const xs=r.map(p=>p[0]),ys=r.map(p=>p[1]),w=1.13,h=1.76*Math.cos(tl),g=.05,m=.25,out=[];
  for(let y=Math.min(...ys);y+h<=Math.max(...ys)&&out.length<1500;y+=h+g)
    for(let x=Math.min(...xs);x+w<=Math.max(...xs);x+=w+g)
      if(inside(x-m,y-m)&&inside(x+w+m,y-m)&&inside(x+w+m,y+h+m)&&inside(x-m,y+h+m))
        out.push([[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>[la+(p[0]*s+p[1]*c)/ky,lo+(p[0]*c-p[1]*s)/kx]));
  return out;
}
function drawPanels(n){
  pl.clearLayers();
  cells.slice(0,n).forEach(c=>L.polygon(c,{color:'#0b2a4a',weight:1,fillColor:'#38bdf8',fillOpacity:.85}).addTo(pl));
}

/* Llogaritja */
let realY=null;
const MN=['Jan','Shk','Mar','Pri','Maj','Qer','Kor','Gus','Sht','Tet','Nën','Dhj'],MF=[3.5,5,8,10,12,13,14,12.5,9.5,6.5,3.5,2.5];
function calc(){
  const tl=v('tilt')*Math.PI/180,pw=v('pw')||450,annual=(v('sum')+v('win'))*6;
  const base=($('t_u').checked&&realY)?realY:1250,y=base*v('ori')*(1-v('shade')/100);
  cells=gridCells(tl);
  const need=Math.ceil(annual/y*1000/pw),cap=pts.length>2?cells.length:Infinity;
  const n=Math.min(need,cap);
  set('warn',cap<need?'⚠️ Çatia nuk mjafton: futen '+cap+' panele nga '+need+' të nevojshme.':'');
  drawPanels(n);
  const kw=n*pw/1000,inv=Math.ceil(kw/1.1*2)/2,prod=kw*y;
  const cp=n*v('pp'),ci=inv*v('pi'),cm=kw*v('pm'),cb=v('bat')*350,cost=cp+ci+cm+cb;
  const sav=Math.min(prod,annual)*v('tar'),area=areaPlan/Math.cos(tl);
  R={area,n,kw,inv,prod,annual,sav,cp,ci,cm,cb,cost,pay:sav>0?cost/sav:0};
  set('area',area.toFixed(0));set('np',n);set('kw',kw.toFixed(1));set('inv',inv.toFixed(1));
  set('prod',Math.round(prod));set('need',Math.round(annual));
  set('sav',eur(sav)+'/vit');set('pay',sav>0?(cost/sav).toFixed(1)+' vjet':'-');set('cost',eur(cost));
  const cons=MN.map((_,i)=>i>=3&&i<=8?v('sum'):v('win')),pr=MF.map(f=>prod*f/100),mx=Math.max(...cons,...pr,1);
  $('chart').innerHTML=pr.map((p,i)=>'<div><i style="height:'+p/mx*100+'%"></i><i style="height:'+cons[i]/mx*100+'%"></i></div>').join('');
  $('mn').innerHTML=MN.map(m=>'<span>'+m+'</span>').join('');
}
calc();

/* Oferta */
function offer(){
  const rows=[['Emri i klientit',$('cn').value||'-'],['Data',new Date().toLocaleDateString('sq')],['Sipërfaqja e çatisë',R.area.toFixed(0)+' m²'],['Numri i paneleve',R.n],['Fuqia totale',R.kw.toFixed(1)+' kW'],['Inverteri',R.inv.toFixed(1)+' kW'],['Prodhimi vjetor',Math.round(R.prod)+' kWh'],['Harxhimi vjetor',Math.round(R.annual)+' kWh'],['Kursimi vjetor',eur(R.sav)],['Panelet',eur(R.cp)],['Inverteri (çmimi)',eur(R.ci)],['Montimi',eur(R.cm)],['Bateria',eur(R.cb)],['Çmimi total',eur(R.cost)],['Kthimi i parave',R.pay?R.pay.toFixed(1)+' vjet':'-']];
  $('ob').innerHTML='<table>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>').join('')+'</table><p class="note">Vlerësim i përafërt, jo ofertë e detyrueshme. Çmimet janë vlerësime.</p>';
  $('offer').style.display='block';
}

/* Analiza në qendër të hartës (Open-Meteo) */
let tmr=0;
const jget=async u=>{const r=await fetch(u);if(!r.ok)throw 0;return r.json()};
function upd(){
  if(!($('t_w').checked||$('t_s').checked)){$('info').style.display='none';return}
  clearTimeout(tmr);tmr=setTimeout(loadInfo,500);
}
map.on('moveend',()=>{if($('info').style.display==='block')upd()});
async function loadInfo(){
  const c=map.getCenter(),la=c.lat.toFixed(4),lo=c.lng.toFixed(4),box=$('info');
  box.style.display='block';box.textContent='Duke ngarkuar...';let h='';
  try{
    if($('t_w').checked){const d=(await jget('https://api.open-meteo.com/v1/forecast?latitude='+la+'&longitude='+lo+'&current=temperature_2m,wind_speed_10m,cloud_cover&wind_speed_unit=kmh')).current;
      h+='🌤 '+d.temperature_2m+'°C · era '+d.wind_speed_10m+' km/h · retë '+d.cloud_cover+'%<br>'}
    if($('t_s').checked){const d=(await jget('https://archive-api.open-meteo.com/v1/archive?latitude='+la+'&longitude='+lo+'&start_date=2025-01-01&end_date=2025-12-31&daily=shortwave_radiation_sum')).daily.shortwave_radiation_sum;
      const k=d.reduce((s,x)=>s+(x||0),0)/3.6;realY=Math.round(k*0.9);
      h+='☀️ '+Math.round(k)+' kWh/m² në vit<br>≈ '+realY+' kWh/kW prodhim<br>';calc()}
  }catch(e){h+='⚠️ Nuk u ngarkuan të dhënat.'}
  box.innerHTML=h;
}

/* Hyrja me email (Supabase) */
let sb=null,user=null;
function wl(){
  set('wmsg',sb?(user?'Mirë se u ktheve, '+user.email:''):'Hyrja me email aktivizohet së shpejti. Vazhdo pa llogari.');
  $('ubtn').textContent=user?'✅':'👤';$('outb').style.display=user?'block':'none';
}
if(SB_URL&&SB_KEY&&window.supabase){sb=supabase.createClient(SB_URL,SB_KEY);sb.auth.getSession().then(r=>{user=(r.data.session&&r.data.session.user)||null;wl()})}
wl();
async function signUp(){if(!sb)return wl();const r=await sb.auth.signUp({email:$('em').value,password:$('ps').value});set('wmsg',r.error?r.error.message:'Kontrollo email-in për ta konfirmuar llogarinë.')}
async function signIn(){if(!sb)return wl();const r=await sb.auth.signInWithPassword({email:$('em').value,password:$('ps').value});if(r.error)return set('wmsg',r.error.message);user=r.data.user;wl();hide('welcome')}
async function signOut(){if(!sb)return;await sb.auth.signOut();user=null;wl()}
/* Hyrja me link në email */
(function(){
  const b=$('welcome').querySelectorAll('button');
  b[0].style.display='none';
  b[1].textContent='Dërgo linkun në email';
  $('ps').style.display='none';
})();
async function signUp(){
  if(!sb)return wl();
  const e=$('em').value.trim();
  if(!e)return set('wmsg','Shkruaj email-in.');
  set('wmsg','Duke dërguar...');
  const r=await sb.auth.signInWithOtp({email:e,options:{shouldCreateUser:true,emailRedirectTo:'https://leonitk33.github.io/Solar/'}});
  set('wmsg',r.error?r.error.message:'Linku u dërgua. Hap email-in (edhe Spam) dhe shtyp linkun.');
}
if(sb)sb.auth.onAuthStateChange((ev,s)=>{user=(s&&s.user)||null;wl();if(user)hide('welcome')});
/* Redirect te adresa aktuale */
async function signUp(){
  if(!sb)return wl();
  const e=$('em').value.trim();
  if(!e)return set('wmsg','Shkruaj email-in.');
  set('wmsg','Duke dërguar...');
  const r=await sb.auth.signInWithOtp({email:e,options:{shouldCreateUser:true,emailRedirectTo:location.origin+location.pathname}});
  set('wmsg',r.error?r.error.message:'Linku u dërgua. Hap email-in (edhe Spam) dhe shtyp linkun.');
}
