const T1='pk.eyJ1IjoibGVvbml0a3Jhc25pcWk3NzIiLCJhIjoiY214aTlsZHFjMDk0',T2='ejJ4cXI2YjM4eGEyeCJ9.p8INttu-wI2u43oHj6fFig',TOKEN=T1+T2;
const SB_URL='',SB_KEY='';
const $=id=>document.getElementById(id);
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
const H=()=>sheet.offsetHeight;
const pos=s=>[H()-100,H()*0.45,0][s];
function snap(s){state=s;sheet.style.transition='transform .25s';sheet.style.transform='translateY('+pos(s)+'px)'}
handle.addEventListener('touchstart',e=>{startY=lastY=e.touches[0].clientY;y0=pos(state);moved=false;sheet.style.transition='none'},{passive:true});
handle.addEventListener('touchmove',e=>{
  lastY=e.touches[0].clientY;
  if(Math.abs(lastY-startY)>6)moved=true;
  const y=Math.max(0,Math.min(H()-100,y0+lastY-startY));
  sheet.style.transform='translateY('+y+'px)';
  e.preventDefault();
},{passive:false});
handle.addEventListener('touchend',()=>{
  if(!moved){snap(state===0?1:0);return}
  const y=y0+lastY-startY;
  let best=0,d=1e9;
  for(let s=0;s<3;s++){const x=Math.abs(pos(s)-y);if(x<d){d=x;best=s}}
  snap(best);
});
window.addEventListener('resize',()=>snap(state));
snap(0);

/* Vizatimi */
let drawing=false,pts=[],poly=null,marks=[],areaPlan=0;
function toggleDraw(){
  drawing=!drawing;
  $('dbtn').classList.toggle('on',drawing);
  $('hint').style.display=drawing?'block':'none';
  snap(drawing?0:1);
}
map.on('click',e=>{if(drawing)addPt(e.latlng)});
function addPt(ll){
  pts.push([ll.lat,ll.lng]);
  const m=L.marker(ll,{draggable:true,icon:L.divIcon({className:'pt',iconSize:[18,18]})}).addTo(map);
  m.on('drag',e=>{pts[marks.indexOf(m)]=[e.latlng.lat,e.latlng.lng];draw()});
  marks.push(m);draw();
}
function draw(){
  if(poly)map.removeLayer(poly);
  poly=pts.length>1?L.polygon(pts,{color:'#f59e0b',fillOpacity:.25}).addTo(map):null;
  areaPlan=polyArea(pts);calc();
}
function undo(){if(!pts.length)return;pts.pop();map.removeLayer(marks.pop());draw()}
function clearPoly(){while(pts.length)undo()}
function polyArea(p){
  if(p.length<3)return 0;
  const kx=111320*Math.cos(p[0][0]*Math.PI/180),ky=110540;
  const q=p.map(a=>[a[1]*kx,a[0]*ky]);let s=0;
  for(let i=0;i<q.length;i++){const j=(i+1)%q.length;s+=q[i][0]*q[j][1]-q[j][0]*q[i][1]}
  return Math.abs(s)/2;
}
async function search(){
  const q=$('q').value;if(!q)return;
  try{
    const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent(q));
    const d=await r.json();
    if(d[0])map.setView([+d[0].lat,+d[0].lon],19);else alert('Nuk u gjet');
  }catch(e){alert('Gabim në kërkim')}
}
function locate(){map.locate({setView:true,maxZoom:19})}

/* Llogaritja */
let realY=null;
const v=id=>+$(id).value||0;
const set=(id,t)=>$(id).textContent=t;
const eur=n=>Math.round(n).toLocaleString('de-DE')+' €';
function calc(){
  const area=areaPlan/Math.cos(v('tilt')*Math.PI/180);
  set('area',area.toFixed(0));
  const annual=(v('sum')+v('win'))*6,pw=v('pw')||450;
  const base=($('t_u').checked&&realY)?realY:1250,y=base*v('ori');
  let kw=annual/y,panels=Math.ceil(kw*1000/pw),warn='';
  const maxP=Math.floor(area*0.7/2);
  if(areaPlan>0&&panels>maxP){warn='⚠️ Çatia nuk mjafton. Maksimumi: '+maxP+' panele.';panels=maxP}
  kw=panels*pw/1000;
  const prod=kw*y,cost=kw*v('price')+v('bat')*350;
  const sav=Math.min(prod,annual)*v('tar');
  set('np',panels);set('kw',kw.toFixed(1));
  set('prod',Math.round(prod));set('need',Math.round(annual));
  set('sav',eur(sav)+'/vit');
  set('pay',sav>0?(cost/sav).toFixed(1)+' vjet':'-');
  set('cost',eur(cost));
  set('co2','🌱 CO₂ e shmangur: ~'+(prod*0.9/1000).toFixed(1)+' ton në vit');
  set('warn',warn);
}
calc();

/* Analiza në qendër të hartës (Open-Meteo) */
let tmr=0;
async function jget(u){const r=await fetch(u);if(!r.ok)throw 0;return r.json()}
function upd(){
  if(!($('t_w').checked||$('t_a').checked||$('t_s').checked)){$('info').style.display='none';return}
  clearTimeout(tmr);tmr=setTimeout(loadInfo,500);
}
map.on('moveend',()=>{if($('info').style.display==='block')upd()});
async function loadInfo(){
  const c=map.getCenter(),la=c.lat.toFixed(4),lo=c.lng.toFixed(4),box=$('info');
  box.style.display='block';box.textContent='Duke ngarkuar...';
  let h='';
  try{
    if($('t_w').checked){
      const d=(await jget('https://api.open-meteo.com/v1/forecast?latitude='+la+'&longitude='+lo+'&current=temperature_2m,wind_speed_10m,cloud_cover&wind_speed_unit=kmh')).current;
      h+='🌤 '+d.temperature_2m+'°C · era '+d.wind_speed_10m+' km/h · retë '+d.cloud_cover+'%<br>';
    }
    if($('t_a').checked){
      const d=(await jget('https://air-quality-api.open-meteo.com/v1/air-quality?latitude='+la+'&longitude='+lo+'&current=european_aqi,pm2_5')).current;
      h+='🌫 AQI '+d.european_aqi+' · PM2.5 '+d.pm2_5+'<br>';
    }
    if($('t_s').checked){
      const d=(await jget('https://archive-api.open-meteo.com/v1/archive?latitude='+la+'&longitude='+lo+'&start_date=2025-01-01&end_date=2025-12-31&daily=shortwave_radiation_sum')).daily.shortwave_radiation_sum;
      const kwh=d.reduce((s,x)=>s+(x||0),0)/3.6;
      realY=Math.round(kwh*0.9);
      h+='☀️ Rrezatimi '+Math.round(kwh)+' kWh/m² në vit<br>≈ '+realY+' kWh/kW prodhim<br>';
      calc();
    }
  }catch(e){h+='⚠️ Nuk u ngarkuan të dhënat.'}
  box.innerHTML=h;
}

/* Qasja 15 min (Mapbox Isochrone) */
let isoL=null;
async function iso(m){
  hide('menu');
  const c=map.getCenter();
  try{
    const g=await jget('https://api.mapbox.com/isochrone/v1/mapbox/'+m+'/'+c.lng+','+c.lat+'?contours_minutes=15&polygons=true&access_token='+TOKEN);
    clearIso();
    isoL=L.geoJSON(g,{style:{color:'#0b2a4a',weight:2,fillColor:'#f59e0b',fillOpacity:.2}}).addTo(map);
    map.fitBounds(isoL.getBounds());
  }catch(e){alert('Nuk u ngarkua zona')}
}
function clearIso(){if(isoL){map.removeLayer(isoL);isoL=null}}

/* Hyrja / Regjistrimi (Supabase) */
let sb=null,user=null;
if(SB_URL&&SB_KEY&&window.supabase){
  sb=supabase.createClient(SB_URL,SB_KEY);
  sb.auth.getSession().then(r=>{user=(r.data.session&&r.data.session.user)||null;updUser()});
}
function updUser(){$('ubtn').textContent=user?'✅':'👤';$('outb').style.display=user?'block':'none'}
function openAuth(){
  show('auth');
  $('amsg').textContent=sb?(user?'Je i futur si '+user.email:''):'Regjistrimi nuk është lidhur ende.';
}
async function signUp(){
  if(!sb)return;
  const r=await sb.auth.signUp({email:$('em').value,password:$('ps').value});
  $('amsg').textContent=r.error?r.error.message:'Kontrollo email-in për ta konfirmuar llogarinë.';
}
async function signIn(){
  if(!sb)return;
  const r=await sb.auth.signInWithPassword({email:$('em').value,password:$('ps').value});
  if(r.error){$('amsg').textContent=r.error.message;return}
  user=r.data.user;updUser();hide('auth');
}
async function signOut(){if(!sb)return;await sb.auth.signOut();user=null;updUser();hide('auth')}
